/*
 * Copyright (C) 2026 Yukthi Systems Private Limited
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3
 * as published by the Free Software Foundation.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * version 3 along with this program. If not, see
 * <https://www.gnu.org/licenses/>.
 */

import { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  ExternalLink,
  File as FileIcon,
  Maximize2,
  Minimize2,
  Shrink,
  Video,
  X,
  Loader2,
} from "lucide-react";
import type { FileItem, InternalSharePermissions } from "../../types/file";
import { isItemFailed, isItemProcessing } from "../../utils/format";
import { isTextEditable, isCollaboraSupported } from "../../utils/fileType";
import { ImageLightbox } from "./ImageLightbox";
import { MediaPlayer } from "./MediaPlayer";
import type { CollaboraViewerHandle } from "./CollaboraViewer";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useFileSignatureCheck } from "../../hooks/useFileSignatureCheck";

// Heavy viewers are loaded on demand.
const PdfViewer = lazy(() => import("./PdfViewer").then((m) => ({ default: m.PdfViewer })));
const SpreadsheetViewer = lazy(() => import("./SpreadsheetViewer").then((m) => ({ default: m.SpreadsheetViewer })));
const CodeEditor = lazy(() => import("./CodeEditor").then((m) => ({ default: m.CodeEditor })));
const DocViewer = lazy(() => import("./DocViewer").then((m) => ({ default: m.DocViewer })));
const CollaboraViewer = lazy(() =>
  import("./CollaboraViewer").then((m) => ({ default: m.CollaboraViewer }))
);

const WORD_EXTENSIONS = new Set(["doc", "docx"]);

// Grace period after asking Collabora to save before unmounting it (no confirmation is sent back).
const COLLABORA_EXIT_SAVE_GRACE_MS = 500;

const ViewerLoading = () => <div className="text-sm text-text-main text-center py-16">Loading viewer…</div>;

const SWIPE_MIN_PX = 60;
const mobileIconButton =
  "border-none bg-transparent p-2.5 rounded-full text-white active:bg-white/15 disabled:opacity-40 cursor-pointer flex items-center justify-center shrink-0";

export function ViewerModal({
  item,
  siblings,
  onClose,
  onNavigate,
  onDownload,
  onSaveContent,
  permissions = null,
  viewingVersion,
}: {
  item: FileItem;
  siblings: FileItem[];
  onClose: () => void;
  onNavigate: (item: FileItem) => void;
  onDownload: (item: FileItem) => void;
  onSaveContent: (id: string, blob: Blob) => void;
  // Share permissions for items inside "Shared with me"; null for own items.
  permissions?: InternalSharePermissions | null;
  // Set when opened from Version History: `item.version` is pinned to this, and the viewer is read-only.
  viewingVersion?: number;
}) {
  const canEdit = viewingVersion === undefined && (!permissions || permissions.can_update);
  const canDownload = !permissions || permissions.can_download;
  const title = viewingVersion === undefined ? item.name : `${item.name} · Version ${viewingVersion}`;
  const [isPiPActive, setIsPiPActive] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const collaboraRef = useRef<CollaboraViewerHandle>(null);
  const [collaboraReady, setCollaboraReady] = useState(false);
  const isMobile = useIsMobile();
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // A pinned version has no siblings to step through.
  const viewable = viewingVersion === undefined ? siblings.filter((f) => !f.isFolder) : [item];
  const index = viewable.findIndex((f) => f.id === item.id);
  const prevItem = index > 0 ? viewable[index - 1] : null;
  const nextItem = index >= 0 && index < viewable.length - 1 ? viewable[index + 1] : null;

  const isCollabora = isCollaboraSupported(item);

  // A viewer that trusts the extension (Collabora, or the local PDF/Office/spreadsheet viewers)
  // shouldn't be handed bytes that don't actually match it — Collabora in particular will import
  // a mismatched file as plain text and render binary data as garbled characters.
  const signatureStatus = useFileSignatureCheck(item, !item.isFolder);

  // True while renderContent is showing a blocking notice (failed/processing/signature check)
  // instead of the real viewer.
  const blockingNotice =
    isItemFailed(item) || isItemProcessing(item) || signatureStatus === "checking" || signatureStatus === "mismatch";
  // Whether Collabora is actually going to be mounted right now. Collabora's own layout has no
  // close button — it relies on Collabora's native one once the iframe is actually up — so a
  // blocking notice needs the normal modal chrome instead.
  const collaboraMounted = isCollabora && !blockingNotice;

  const isOfficeDoc =
    item.type === "pdf" ||
    item.type === "spreadsheet" ||
    (item.type === "document" && !!item.extension && WORD_EXTENSIONS.has(item.extension)) ||
    isCollabora;

  // Office/PDF/Collabora files already get a full-bleed frame once they're loaded (isFullView) —
  // a blocking notice for one of them should fill the same space edge-to-edge, not shrink into
  // the smaller centered card other file types use.
  const fullScreenNotice = !isMinimized && !collaboraMounted && blockingNotice && isOfficeDoc;

  useEffect(() => {
    setCollaboraReady(false);
  }, [item.id]);

  const canToggleExpand = !isOfficeDoc && item.type !== "video" && item.type !== "audio";
  const isFullView = isOfficeDoc || (canToggleExpand && isExpanded);

  // Ask Collabora to save, wait the grace period, then run `action`.
  const withCollaboraExitSave = (action: () => void) => {
    if (!collaboraMounted) {
      action();
      return;
    }
    collaboraRef.current?.requestExitSave();
    window.setTimeout(action, COLLABORA_EXIT_SAVE_GRACE_MS);
  };

  const handleClose = () => {
    if (isPiPActive && !isMinimized) {
      setIsMinimized(true);
      return;
    }
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => {});
    }
    setIsMinimized(false);
    withCollaboraExitSave(onClose);
  };

  const handleBackdropClick = () => {
    if (isMinimized) return;
    if (isPiPActive) {
      setIsMinimized(true);
    } else {
      // Via handleClose so a backdrop click also saves Collabora edits.
      handleClose();
    }
  };

  const navigateTo = (target: FileItem) => withCollaboraExitSave(() => onNavigate(target));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === "Escape") {
        if (isPiPActive && !isMinimized) {
          setIsMinimized(true);
        } else {
          handleClose();
        }
      } else if (!isMinimized && !collaboraMounted && e.key === "ArrowLeft" && prevItem) {
        navigateTo(prevItem);
      } else if (!isMinimized && !collaboraMounted && e.key === "ArrowRight" && nextItem) {
        navigateTo(nextItem);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, onNavigate, prevItem, nextItem, isPiPActive, isMinimized, collaboraMounted]);

  const renderContent = () => {
    if (isItemFailed(item)) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center text-text-main py-16">
          <div className="relative flex items-center justify-center">
            <FileIcon className="w-12 h-12 text-neutral-400" />
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-bg-main">
              <AlertCircle className="w-3.5 h-3.5 text-red-500" />
            </span>
          </div>
          <div className="text-sm font-semibold text-text-heading">File failed to process</div>
          <div className="text-xs text-text-main max-w-sm">This file never finished processing on the server.</div>
        </div>
      );
    }
    if (isItemProcessing(item)) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center text-text-main py-16">
          <div className="relative flex items-center justify-center">
            <FileIcon className="w-12 h-12 text-neutral-400" />
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-bg-main">
              <Loader2 className="w-3.5 h-3.5 text-amber-500 animate-spin" />
            </span>
          </div>
          <div className="text-sm font-semibold text-text-heading">File is currently processing</div>
          <div className="text-xs text-text-main max-w-sm">
            This file is being processed on the server. Preview will be available once processing completes.
          </div>
        </div>
      );
    }
    if (signatureStatus === "checking") {
      return <div className="text-sm text-text-main text-center py-16">Checking file…</div>;
    }
    if (signatureStatus === "mismatch") {
      return (
        <div className="flex flex-col items-center justify-center gap-3 text-center text-text-main py-16">
          <div className="relative flex items-center justify-center">
            <FileIcon className="w-12 h-12 text-neutral-400" />
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-bg-main">
              <AlertCircle className="w-3.5 h-3.5 text-red-500" />
            </span>
          </div>
          <div className="text-sm font-semibold text-text-heading">This file can't be previewed</div>
          <div className="text-xs text-text-main max-w-sm">
            {item.extension ? `${item.name}'s content doesn't match a valid .${item.extension} file` : "This file's content is unreadable"}
            {" "}— it may be corrupted or have the wrong extension. Download it to inspect.
          </div>
        </div>
      );
    }
    if (item.type === "image") return <ImageLightbox item={item} />;
    if (isCollabora) {
      return (
        <Suspense fallback={<ViewerLoading />}>
          <CollaboraViewer
            ref={collaboraRef}
            item={item}
            canEdit={canEdit}
            pinnedVersion={viewingVersion}
            onReadyChange={setCollaboraReady}
            onNativeClose={handleClose}
          />
        </Suspense>
      );
    }
    if (item.type === "pdf") {
      return (
        <Suspense fallback={<ViewerLoading />}>
          <PdfViewer item={item} />
        </Suspense>
      );
    }
    if (item.type === "spreadsheet") {
      return (
        <Suspense fallback={<ViewerLoading />}>
          <SpreadsheetViewer item={item} onSave={(blob) => onSaveContent(item.id, blob)} />
        </Suspense>
      );
    }
    if (item.type === "video" || item.type === "audio") {
      return (
        <MediaPlayer
          item={item}
          size="full"
          isMinimized={isMinimized}
          onPiPChange={setIsPiPActive}
          onRestoreModal={() => setIsMinimized(false)}
        />
      );
    }
    if (item.type === "document" && item.extension && WORD_EXTENSIONS.has(item.extension)) {
      return (
        <Suspense fallback={<ViewerLoading />}>
          <DocViewer item={item} />
        </Suspense>
      );
    }
    if (isTextEditable(item)) {
      return (
        <Suspense fallback={<ViewerLoading />}>
          <CodeEditor item={item} fill={isFullView} onSave={(blob) => onSaveContent(item.id, blob)} />
        </Suspense>
      );
    }
    return (
      <div className="flex flex-col items-center gap-2 text-center text-text-main py-16">
        <FileIcon className="w-12 h-12 text-neutral-400" />
        <div className="text-sm font-medium">No preview available for this file type.</div>
      </div>
    );
  };

  // Collabora shows its own title and ribbon, so it gets no header bar.
  const headerBar = (barClassName: string) => (
    <div
      className={`flex items-center justify-between text-white shrink-0 ${barClassName}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 truncate max-w-[65%]">
        {isMinimized && <Video className="w-4 h-4 text-rose-400 shrink-0" />}
        <span className="text-sm font-semibold truncate">{title}</span>
      </div>
      <div className="flex items-center gap-1.5">
        {isMinimized ? (
          <>
            <button
              onClick={() => {
                setIsMinimized(false);
                if (document.pictureInPictureElement) {
                  document.exitPictureInPicture().catch(() => {});
                }
              }}
              className="border-none bg-white/10 hover:bg-white/20 p-1.5 rounded-lg text-white cursor-pointer transition flex items-center justify-center"
              title="Expand to Fullscreen / Modal"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleClose}
              className="border-none bg-white/10 hover:bg-white/20 p-1.5 rounded-lg text-white cursor-pointer transition flex items-center justify-center"
              title="Close Video"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          <>
            {item.type === "video" && (
              <button
                onClick={() => setIsMinimized(true)}
                className="border-none bg-white/10 hover:bg-white/20 p-2 rounded-full text-white cursor-pointer flex items-center justify-center transition"
                title="Minimize to Floating Dock"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            )}
            {canToggleExpand && (
              <button
                onClick={() => setIsExpanded((v) => !v)}
                className="border-none bg-white/10 hover:bg-white/20 p-2 rounded-full text-white cursor-pointer flex items-center justify-center transition"
                title={isExpanded ? "Exit full view" : "Full view"}
              >
                {isExpanded ? <Shrink className="w-4 h-4" /> : <Expand className="w-4 h-4" />}
              </button>
            )}
            {!item.isFolder && canDownload && (
              <button
                onClick={() => onDownload(item)}
                disabled={isItemProcessing(item) || isItemFailed(item)}
                title={isItemFailed(item) ? "File failed to process" : isItemProcessing(item) ? "File is still processing" : "Download"}
                className="border-none bg-white/10 hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed p-2 rounded-full text-white cursor-pointer flex items-center justify-center transition"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleClose}
              className="border-none bg-white/10 hover:bg-white/20 p-2 rounded-full text-white cursor-pointer flex items-center justify-center transition"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );

  const collaboraLayout = !isMinimized && collaboraMounted;

  if (isMobile && !isMinimized && !collaboraMounted) {
    // Full-screen, edge-to-edge on phones: back arrow + title bar, swipe between files.
    const onDark = item.type === "image" || item.type === "video";
    const swipeable = onDark || item.type === "audio" || (!isOfficeDoc && !isTextEditable(item));
    const unavailable = isItemProcessing(item) || isItemFailed(item);
    return (
      <div className="fixed inset-0 z-[1500] flex flex-col bg-black text-white animate-fade-in">
        <div className="flex items-center gap-1 px-1 pb-1 pt-[max(0.25rem,env(safe-area-inset-top))] shrink-0 bg-black">
          <button onClick={handleClose} aria-label="Back" title="Back" className={mobileIconButton}>
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0 px-1">
            <div className="text-sm font-semibold truncate">{title}</div>
            {viewable.length > 1 && index >= 0 && (
              <div className="text-[11px] text-white/60">
                {index + 1} of {viewable.length}
              </div>
            )}
          </div>
          {canDownload && (
            <button
              onClick={() => onDownload(item)}
              disabled={unavailable}
              aria-label="Download"
              title="Download"
              className={mobileIconButton}
            >
              <Download className="w-5 h-5" />
            </button>
          )}
        </div>

        <div
          className={`flex-1 min-h-0 overflow-y-auto ${onDark ? "flex items-center justify-center" : "bg-bg-main text-text-main"}`}
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchStartRef.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
          }}
          onTouchEnd={(e) => {
            const start = touchStartRef.current;
            touchStartRef.current = null;
            if (!start || !swipeable) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - start.x;
            const dy = t.clientY - start.y;
            if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
            if (dx < 0 && nextItem) navigateTo(nextItem);
            else if (dx > 0 && prevItem) navigateTo(prevItem);
          }}
        >
          <div className={onDark ? "w-full h-full flex items-center justify-center" : "p-3 min-h-full"}>{renderContent()}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed z-[1500] transition-all duration-300 ${
        isMinimized
          ? "bottom-6 right-6 w-88 shadow-2xl rounded-2xl bg-neutral-900 border border-white/20 overflow-hidden flex flex-col"
          : "inset-0 bg-black/60 backdrop-blur-sm flex flex-col animate-fade-in"
      }`}
      onClick={handleBackdropClick}
    >
      {collaboraLayout ? (
        <>
          {/* No prev/next: switching files mid-edit should be deliberate. */}
          <div className="absolute inset-0 flex flex-col overflow-hidden bg-bg-main">
            {/* Collabora's ribbon is the only chrome; just an "Open in new tab" button. */}
            <div className="relative flex-1 min-h-0 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              {renderContent()}
              <button
                onClick={() => collaboraRef.current?.openInNewTab()}
                disabled={!collaboraReady}
                title={collaboraReady ? "Open in a new tab (use this if the editor stays blank)" : "Waiting for the editor session…"}
                className="absolute bottom-4 right-4 z-20 border-none bg-black/40 hover:bg-black/60 disabled:opacity-40 disabled:cursor-not-allowed backdrop-blur-sm p-2.5 rounded-full text-white cursor-pointer flex items-center justify-center transition shadow-lg"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      ) : fullScreenNotice ? (
        <div className="absolute inset-0 flex flex-col overflow-hidden bg-bg-main">
          {headerBar("px-6 py-4")}
          <div className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            {renderContent()}
          </div>
        </div>
      ) : (
        <>
          {headerBar(isMinimized ? "px-3.5 py-2.5 bg-neutral-950/90 border-b border-white/10" : "px-6 py-4")}

          <div
            className={`flex-1 flex items-center justify-center overflow-hidden transition-all ${
              isMinimized ? "p-0 h-48 max-h-48" : "gap-4 px-4 pb-6"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {!isMinimized && (
              <button
                onClick={() => prevItem && navigateTo(prevItem)}
                disabled={!prevItem}
                className="border-none bg-white/10 hover:bg-white/20 disabled:opacity-20 disabled:cursor-not-allowed p-2 rounded-full text-white cursor-pointer flex items-center justify-center transition shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <div
              className={`flex flex-col overflow-hidden transition-all ${
                isMinimized
                  ? "w-full h-full bg-black rounded-none shadow-none"
                  : `bg-bg-main rounded-2xl shadow-lg ${isFullView ? "w-[97%] h-[95%]" : "w-full max-w-3xl max-h-full"}`
              }`}
            >
              <div className={`flex-1 min-h-0 overflow-y-auto ${isMinimized ? "p-0" : "p-6"}`}>{renderContent()}</div>
            </div>

            {!isMinimized && (
              <button
                onClick={() => nextItem && navigateTo(nextItem)}
                disabled={!nextItem}
                className="border-none bg-white/10 hover:bg-white/20 disabled:opacity-20 disabled:cursor-not-allowed p-2 rounded-full text-white cursor-pointer flex items-center justify-center transition shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

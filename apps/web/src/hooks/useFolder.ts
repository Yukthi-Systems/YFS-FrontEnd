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

import { useQuery } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { listFolderChildren, listSharedFolderChildren } from "@yfs/service";
import { tokenAtom } from "../atoms/auth";
import type { FileItem } from "../types/file";
import { isServerId } from "../services/fileSystemStore";
import { withAuthRetry } from "../utils/authRetry";
import { useAuth } from "./useAuth";
import { useFileSystem } from "./useFileSystem";

const COUNT_LIMIT = 200;

// Direct contents of a folder, asked from the server because it may never have been opened here.
export const useFolderCounts = (item: FileItem) => {
  const token = useAtomValue(tokenAtom);
  const { refreshAccessToken } = useAuth();
  const { getSharedFolderId } = useFileSystem();
  const sharedFolderId = getSharedFolderId(item.id);

  return useQuery({
    queryKey: ["folderCounts", item.id, sharedFolderId],
    queryFn: async () => {
      const page = { limit: COUNT_LIMIT, offset: 0 };
      const rows = await withAuthRetry(token, refreshAccessToken, (tk) =>
        sharedFolderId
          ? listSharedFolderChildren(tk, sharedFolderId, item.id, page)
          : listFolderChildren(tk, item.id, page)
      );
      const folders = rows.filter((r) => r.is_resource_folder).length;
      return { folders, files: rows.length - folders, total: rows.length, hasMore: rows.length === COUNT_LIMIT };
    },
    enabled: !!token && item.isFolder && isServerId(item.id),
  });
};

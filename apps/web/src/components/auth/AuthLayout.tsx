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

import type { ReactNode } from "react";
import { BRAND_NAME } from "../../utils/brand";

function AuthArt() {
  return (
    <div className="auth-art" aria-hidden="true">
      {/* Folder */}
      <svg className="a1 accent" viewBox="0 0 24 24">
        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      </svg>
      {/* Cloud upload */}
      <svg className="a2 cool" viewBox="0 0 24 24">
        <path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9a4 4 0 0 1 0 9" />
        <path d="M12 12v8M9 15l3-3 3 3" />
      </svg>
      {/* Document */}
      <svg className="a3 cool" viewBox="0 0 24 24">
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
        <path d="M14 3v5h5M9 13h6M9 17h4" />
      </svg>
      {/* Image */}
      <svg className="a4 accent" viewBox="0 0 24 24">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="1.5" />
        <path d="m21 16-5-5-9 9" />
      </svg>
      {/* Link */}
      <svg className="a5 accent" viewBox="0 0 24 24">
        <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
        <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
      </svg>
      {/* Share */}
      <svg className="a6 cool" viewBox="0 0 24 24">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
      </svg>
    </div>
  );
}

// Full-screen card layout shared by sign-in, session restore and public share screens.
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col bg-ground px-4 overflow-hidden text-text-main">
      <AuthArt />
      <main className="relative flex-1 flex items-center justify-center py-12">
        <div className="w-full max-w-[380px] animate-auth-in">
          <div className="bg-bg-main border border-border-main rounded-xl shadow-soft px-8 pt-9 pb-8 max-[420px]:px-6">{children}</div>
        </div>
      </main>
      <footer className="relative pb-6 text-center text-xs text-text-main/70">
        © {new Date().getFullYear()} {BRAND_NAME}
      </footer>
    </div>
  );
}

export const authPrimaryButton =
  "flex items-center justify-center gap-2 w-full h-11 px-4 rounded-lg bg-accent text-white text-[0.9375rem] font-medium hover:opacity-90 disabled:opacity-100 disabled:cursor-default cursor-pointer border-none transition";
export const authSecondaryButton =
  "flex items-center justify-center gap-2 w-full h-11 px-4 rounded-lg bg-transparent border border-border-main text-text-heading text-[0.9375rem] font-medium hover:bg-code-bg cursor-pointer transition";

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

import { AlertCircle, Loader2 } from "lucide-react";
import { AuthLayout, authPrimaryButton } from "./AuthLayout";
import { APP_NAME, BRAND_NAME } from "../../utils/brand";

export function LoginScreen({
  errorMsg,
  ssoPending,
  isLogoutParam,
  onLogin,
}: {
  errorMsg: string | null;
  ssoPending: boolean;
  isLogoutParam: boolean;
  onLogin: () => void;
}) {
  return (
    <AuthLayout>
      <img src="/favicon.svg" alt="" className="w-12 h-12 rounded-xl" width={48} height={48} />

      <div className="mt-6 text-xs font-medium tracking-wide uppercase text-text-main">{BRAND_NAME}</div>
      <h1 className={`mt-1.5! text-2xl! leading-tight! font-semibold! tracking-tight! mb-0! text-text-heading`}>
        Sign in to {APP_NAME}
      </h1>
      <div className="mt-2 text-sm leading-relaxed text-text-main">Use your organisation account to continue.</div>

      {errorMsg && !ssoPending && (
        <div role="alert" className="mt-6 flex gap-2.5 rounded-lg border border-red-500/25 bg-red-500/[0.06] px-3.5 py-3 text-[0.8125rem] leading-snug">
          <AlertCircle className="w-4 h-4 mt-px shrink-0 text-red-500" aria-hidden="true" />
          <div>
            <p className="font-medium text-text-heading">Couldn't sign you in</p>
            <div className="mt-0.5 text-text-main">{errorMsg}</div>
          </div>
        </div>
      )}

      {isLogoutParam && !errorMsg && !ssoPending && (
        <div className="mt-6 rounded-lg border border-border-main bg-code-bg px-3.5 py-3 text-[0.8125rem] text-text-main">
          You've been signed out.
        </div>
      )}

      <button onClick={onLogin} disabled={ssoPending} className={`mt-7 ${authPrimaryButton}`}>
        {ssoPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            Waiting for sign-in…
          </>
        ) : (
          "Continue with SSO"
        )}
      </button>

      <div className="mt-4 text-center text-xs leading-relaxed text-text-main" aria-live="polite">
        {ssoPending ? "Finish signing in in the window that opened." : "A sign-in window will open. Allow pop-ups if needed."}
      </div>
    </AuthLayout>
  );
}

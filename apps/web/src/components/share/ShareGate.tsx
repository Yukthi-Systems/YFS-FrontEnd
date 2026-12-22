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
import { AuthLayout, authPrimaryButton, authSecondaryButton } from "../auth/AuthLayout";

// Card screen for the share route's non-browse states, styled like LoginScreen.
export function ShareGate({
  icon,
  tone = "accent",
  title,
  description,
  children,
}: {
  icon: ReactNode;
  tone?: "accent" | "danger";
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}) {
  const iconTile =
    tone === "danger" ? "bg-red-500/10 border-red-500/20 text-red-500" : "bg-accent-bg border-accent-border text-accent";
  return (
    <AuthLayout>
      <div className={`inline-flex items-center justify-center w-12 h-12 border rounded-xl ${iconTile}`}>{icon}</div>
      <h1 className="mt-6! text-2xl! leading-tight! font-semibold! tracking-tight! mb-0! text-text-heading">{title}</h1>
      {description && <div className="mt-2 text-sm leading-relaxed text-text-main">{description}</div>}
      {children && <div className="mt-7 flex flex-col gap-3">{children}</div>}
    </AuthLayout>
  );
}

export const gatePrimaryButton = authPrimaryButton;
export const gateSecondaryButton = authSecondaryButton;

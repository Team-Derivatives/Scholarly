"use client";

import type { ReactNode } from "react";

/**
 * Pass-through Google OAuth provider wrapper.
 * Replace with @react-oauth/google GoogleOAuthProvider when wiring SCH-19.
 */
export default function GoogleProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

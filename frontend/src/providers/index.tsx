"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "./authProvider";
import QueryProvider from "./queryProvider";
import { SocketProvider } from "./socketProvider";
import { ThemeProvider } from "./themeProvider";

const Providers = ({ children }: { children: ReactNode }) => {
  return (
    <ThemeProvider>
      <QueryProvider>
        <AuthProvider>
          <SocketProvider>{children}</SocketProvider>
        </AuthProvider>
      </QueryProvider>
    </ThemeProvider>
  );
};

export default Providers;

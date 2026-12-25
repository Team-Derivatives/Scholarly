"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "./authProvider";
import GoogleProvider from "./googleProvider";
import QueryProvider from "./queryProvider";
import { SocketProvider } from "./socketProvider";
import { ThemeProvider } from "./themeProvider";

const Providers = ({ children }: { children: ReactNode }) => {
  return (
    <ThemeProvider>
      <QueryProvider>
        <GoogleProvider>
          <AuthProvider>
            <SocketProvider>{children}</SocketProvider>
          </AuthProvider>
        </GoogleProvider>
      </QueryProvider>
    </ThemeProvider>
  );
};

export default Providers;

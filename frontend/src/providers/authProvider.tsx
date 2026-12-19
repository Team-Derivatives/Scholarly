"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode, useContext } from "react";
import { useGetME, useLogout } from "@/hooks/auth.hooks";
import { getDevBypassUser, isDevAuthBypassEnabled } from "@/lib/authUtils";
import type { User, UserRole } from "@/types/auth.types";

interface AuthContextType {
  user: User | undefined;
  role: UserRole | undefined;
  isAuthenticated: boolean;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  logout: () => void;
  logoutPending: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const devBypass = isDevAuthBypassEnabled();
  const { data, isLoading, isFetching, isError, refetch } = useGetME(!devBypass);
  const { mutate: logoutMutate, isPending: logoutPending } = useLogout();

  const user = devBypass
    ? (data?.data ?? getDevBypassUser(pathname))
    : data?.data;
  const role = user?.role;
  const isAuthenticated = Boolean(user);
  const isAuthLoading = devBypass ? false : isLoading || (isFetching && !user);

  const logout = () => {
    logoutMutate();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        isLoading: isAuthLoading,
        isError: devBypass ? false : isError,
        refetch,
        logout,
        logoutPending,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

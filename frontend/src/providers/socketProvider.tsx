"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import { tryRefreshAccessToken } from "@/lib/apiClient";
import { getClientAuthToken } from "@/lib/authUtils";
import { useAuth } from "@/providers/authProvider";
import type { ApiResponse } from "@/types/common.types";
import type {
  NotificationRecord,
  NotificationsListData,
} from "@/types/notification.types";

interface SocketContextType {
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({ isConnected: false });

const MAX_TOAST_IDS = 50;

function getSocketUrl(): string | null {
  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL?.trim();
  if (socketUrl && !socketUrl.startsWith("/")) {
    return socketUrl.replace(/\/+$/, "").replace(/\/api\/v1$/, "");
  }

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (apiBaseUrl && !apiBaseUrl.startsWith("/")) {
    const clean = apiBaseUrl.replace(/\/+$/, "").replace(/\/api\/v1$/, "");
    if (typeof window !== "undefined") {
      const isPageLocal =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";
      const isTargetLocal =
        clean.includes("localhost") || clean.includes("127.0.0.1");
      if (!isPageLocal && isTargetLocal) {
        return null;
      }
    }
    return clean;
  }

  if (typeof window !== "undefined") {
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (isLocalhost) {
      return "http://localhost:5000";
    }
  }

  // Next.js /api/v1 rewrites cannot proxy WebSockets; skip connecting until NEXT_PUBLIC_SOCKET_URL is set.
  return null;
}

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  const toastedIdsRef = useRef<Set<string>>(new Set());
  const refreshAttemptedRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      return;
    }

    const socketUrl = getSocketUrl();
    if (!socketUrl) {
      return;
    }

    refreshAttemptedRef.current = false;
    const token = getClientAuthToken();

    const socket: Socket = io(socketUrl, {
      auth: token ? { token } : undefined,
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    const recordAndToast = (notif?: NotificationRecord | null) => {
      if (!notif?.id) return;
      const seen = toastedIdsRef.current;
      if (seen.has(notif.id)) return;
      seen.add(notif.id);
      if (seen.size > MAX_TOAST_IDS) {
        const oldest = seen.values().next().value;
        if (oldest) seen.delete(oldest);
      }
      toast(notif.title, {
        description: notif.message ?? undefined,
      });
    };

    const prependNotification = (notif: NotificationRecord) => {
      queryClient.setQueriesData<ApiResponse<NotificationsListData>>(
        { queryKey: ["notifications"] },
        (old) => {
          if (!old?.data?.notifications) return old;
          if (old.data.notifications.some((n) => n.id === notif.id)) return old;
          return {
            ...old,
            data: {
              notifications: [notif, ...old.data.notifications],
              unreadCount: old.data.unreadCount + (notif.isRead ? 0 : 1),
            },
          };
        },
      );
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    };

    socket.on("connect", () => {
      refreshAttemptedRef.current = false;
      setIsConnected(true);
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    socket.on("connect_error", async (err) => {
      setIsConnected(false);
      const msg = err?.message?.toLowerCase() ?? "";
      const isAuthError =
        msg.includes("token") ||
        msg.includes("auth") ||
        msg.includes("expired") ||
        msg.includes("invalid");

      if (isAuthError && !refreshAttemptedRef.current) {
        refreshAttemptedRef.current = true;
        const refreshedToken = await tryRefreshAccessToken();
        if (refreshedToken && socket.active !== false) {
          socket.auth = { token: refreshedToken };
          socket.connect();
        }
      }
    });

    socket.on("notification:new", (notif: NotificationRecord) => {
      prependNotification(notif);
      recordAndToast(notif);
    });

    socket.on(
      "grade:published",
      (payload?: { notification?: NotificationRecord }) => {
        if (payload?.notification) {
          prependNotification(payload.notification);
          recordAndToast(payload.notification);
        }
        queryClient.invalidateQueries({ queryKey: ["student", "grades"] });
        queryClient.invalidateQueries({
          queryKey: ["student", "learning-gaps"],
        });
        queryClient.invalidateQueries({
          queryKey: ["student", "recommendations"],
        });
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
      },
    );

    socket.on(
      "submission:new",
      (payload?: { notification?: NotificationRecord }) => {
        if (payload?.notification) {
          prependNotification(payload.notification);
          recordAndToast(payload.notification);
        }
        queryClient.invalidateQueries({ queryKey: ["instructor", "grading"] });
        queryClient.invalidateQueries({
          queryKey: ["instructor", "ai-evaluations"],
        });
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
      },
    );

    socket.on(
      "attendance:updated",
      (payload?: { notification?: NotificationRecord }) => {
        if (payload?.notification) {
          prependNotification(payload.notification);
          recordAndToast(payload.notification);
        }
        queryClient.invalidateQueries({ queryKey: ["student", "attendance"] });
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
      },
    );

    return () => {
      socket.disconnect();
      setIsConnected(false);
    };
  }, [isAuthenticated, user?.id, queryClient]);

  return (
    <SocketContext.Provider value={{ isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createAttendanceSession,
  deleteAttendanceSession,
  getAttendanceSessionById,
  getCourseAttendanceSessions,
  getMyCourseAttendance,
  updateAttendanceRecord,
} from "@/api/attendance.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type {
  AttendanceSessionsQueryParams,
  AttendanceStatus,
  CreateAttendanceSessionPayload,
} from "@/types/attendance.types";

export const useCourseAttendanceSessions = (
  courseId: string,
  params?: AttendanceSessionsQueryParams,
) => {
  return useQuery({
    queryKey: ["instructor", "course", courseId, "attendance-sessions", params],
    queryFn: () => getCourseAttendanceSessions(courseId, params),
    enabled: Boolean(courseId),
    placeholderData: keepPreviousData,
    retry: false,
  });
};

export const useAttendanceSession = (sessionId: string | null) => {
  return useQuery({
    queryKey: ["instructor", "attendance-session", sessionId],
    queryFn: () => getAttendanceSessionById(sessionId as string),
    enabled: Boolean(sessionId),
    retry: false,
  });
};

export const useCreateAttendanceSession = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAttendanceSessionPayload) =>
      createAttendanceSession(courseId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "attendance-sessions"],
      });
      toast.success("Session Created", {
        description: res.message || "Attendance session saved.",
      });
    },
    onError: (error) => {
      toast.error("Create Session Failed", {
        description: getAdminApiError(
          error,
          "Could not create attendance session.",
        ),
      });
    },
  });
};

export const useUpdateAttendanceRecord = (
  courseId: string,
  sessionId: string | null,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      recordId,
      status,
    }: {
      recordId: string;
      status: AttendanceStatus;
    }) => updateAttendanceRecord(recordId, status),
    onSuccess: () => {
      if (sessionId) {
        queryClient.invalidateQueries({
          queryKey: ["instructor", "attendance-session", sessionId],
        });
      }
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "attendance-sessions"],
      });
    },
    onError: (error) => {
      toast.error("Update Failed", {
        description: getAdminApiError(
          error,
          "Could not update attendance status.",
        ),
      });
    },
  });
};

export const useDeleteAttendanceSession = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) => deleteAttendanceSession(sessionId),
    onSuccess: (res, sessionId) => {
      queryClient.removeQueries({
        queryKey: ["instructor", "attendance-session", sessionId],
      });
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "attendance-sessions"],
      });
      toast.success("Session Deleted", {
        description: res.message || "Attendance session removed.",
      });
    },
    onError: (error) => {
      toast.error("Delete Failed", {
        description: getAdminApiError(
          error,
          "Could not delete attendance session.",
        ),
      });
    },
  });
};

export const useMyCourseAttendance = (courseId: string) => {
  return useQuery({
    queryKey: ["student", "course", courseId, "attendance", "me"],
    queryFn: () => getMyCourseAttendance(courseId),
    enabled: Boolean(courseId),
    retry: false,
  });
};

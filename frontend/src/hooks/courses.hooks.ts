import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  cancelMyEnrollment,
  createCourseOrder,
  enrollInFreeCourse,
  getMyEnrollments,
  getPublicCategories,
  getPublicCourseBySlug,
  getPublicCourses,
} from "@/api/courses.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type {
  CreateOrderPayload,
  PublicCoursesQueryParams,
} from "@/types/courses.types";

export const usePublicCategories = (params?: { search?: string }) => {
  return useQuery({
    queryKey: ["public", "categories", params],
    queryFn: () => getPublicCategories(params),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
};

export const usePublicCourses = (params?: PublicCoursesQueryParams) => {
  return useQuery({
    queryKey: ["public", "courses", params],
    queryFn: () => getPublicCourses(params),
    placeholderData: keepPreviousData,
    retry: false,
  });
};

export const usePublicCourse = (slugOrId: string) => {
  return useQuery({
    queryKey: ["public", "course", slugOrId],
    queryFn: () => getPublicCourseBySlug(slugOrId),
    enabled: Boolean(slugOrId),
    retry: false,
  });
};

export const useMyEnrollments = (enabled = true, status?: string) => {
  return useQuery({
    queryKey: ["student", "enrollments", "my", status ?? "ALL"],
    queryFn: () => getMyEnrollments(status),
    enabled,
    retry: false,
  });
};

export const useCancelEnrollment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (enrollmentId: string) => cancelMyEnrollment(enrollmentId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["student", "enrollments", "my"],
      });
      toast.success("Enrollment Cancelled", {
        description: res.message || "Your enrollment has been cancelled.",
      });
    },
    onError: (error) => {
      toast.error("Cancellation Failed", {
        description: getAdminApiError(
          error,
          "Could not cancel this enrollment right now.",
        ),
      });
    },
  });
};

export const useEnrollFreeCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (courseId: string) => enrollInFreeCourse(courseId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["student", "enrollments", "my"],
      });
      toast.success("Enrolled Successfully", {
        description: res.message || "You now have full access to this course.",
      });
    },
    onError: (error) => {
      toast.error("Enrollment Failed", {
        description: getAdminApiError(
          error,
          "Could not enroll in this course right now.",
        ),
      });
    },
  });
};

export const useCreateCourseOrder = () => {
  return useMutation({
    mutationFn: (payload: CreateOrderPayload) => createCourseOrder(payload),
    onError: (error) => {
      toast.error("Checkout Failed", {
        description: getAdminApiError(
          error,
          "Could not initiate payment checkout right now.",
        ),
      });
    },
  });
};

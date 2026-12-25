import { useQuery } from "@tanstack/react-query";
import {
  getInstructorAnalytics,
  getStudentAnalytics,
} from "@/api/analytics.api";

export const useStudentAnalytics = () => {
  return useQuery({
    queryKey: ["student", "analytics"],
    queryFn: getStudentAnalytics,
    retry: false,
  });
};

export const useInstructorAnalytics = (courseId?: string) => {
  return useQuery({
    queryKey: ["instructor", "analytics", courseId ?? "ALL"],
    queryFn: () =>
      getInstructorAnalytics(courseId ? { courseId } : undefined),
    retry: false,
  });
};

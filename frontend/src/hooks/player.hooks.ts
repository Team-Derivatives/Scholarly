import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getCoursePlayer,
  getPlayerLesson,
  updateLessonProgress,
} from "@/api/player.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type { UpdateLessonProgressPayload } from "@/types/player.types";

export const useCoursePlayer = (courseId: string) => {
  return useQuery({
    queryKey: ["student", "course", courseId, "learn"],
    queryFn: () => getCoursePlayer(courseId),
    enabled: Boolean(courseId),
    retry: false,
  });
};

export const usePlayerLesson = (lessonId: string | null) => {
  return useQuery({
    queryKey: ["student", "lesson", lessonId],
    queryFn: () => getPlayerLesson(lessonId as string),
    enabled: Boolean(lessonId),
    retry: false,
  });
};

export const useUpdateLessonProgress = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      lessonId,
      payload,
    }: {
      lessonId: string;
      payload: UpdateLessonProgressPayload;
      silent?: boolean;
      wasCourseCompleted?: boolean;
    }) => updateLessonProgress(lessonId, payload),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["student", "course", courseId, "learn"],
      });
      queryClient.invalidateQueries({
        queryKey: ["student", "enrollments", "my"],
      });

      if (res.data?.courseCompleted && !vars.wasCourseCompleted) {
        toast.success("Course Completed!", {
          description: "Congratulations — you finished every lesson in this course.",
        });
        return;
      }

      if (!vars.silent) {
        if (vars.payload.isCompleted === true) {
          toast.success("Lesson Completed");
        } else if (vars.payload.isCompleted === false) {
          toast.success("Marked as Incomplete");
        }
      }
    },
    onError: (error, vars) => {
      if (vars.silent) return;
      toast.error("Progress Update Failed", {
        description: getAdminApiError(
          error,
          "Could not save your lesson progress.",
        ),
      });
    },
  });
};

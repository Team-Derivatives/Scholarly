import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getMyGrades,
  getPendingQuizAttempts,
  getPendingSubmissions,
  gradeQuizAnswer,
  gradeSubmission,
  publishGrade,
} from "@/api/grading.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type {
  GradeQuizAnswerPayload,
  GradeSubmissionPayload,
  GradingQueueQuery,
} from "@/types/grading.types";

export const pendingSubmissionsKey = (page = 1, limit = 10) =>
  ["grades", "queue", "submissions", { page, limit }] as const;

export const pendingQuizAttemptsKey = (page = 1, limit = 10) =>
  ["grades", "queue", "quiz-attempts", { page, limit }] as const;

export const myGradesKey = (page = 1, limit = 20) =>
  ["grades", "my-grades", { page, limit }] as const;

export const usePendingSubmissions = (params?: GradingQueueQuery) => {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 10;
  return useQuery({
    queryKey: pendingSubmissionsKey(page, limit),
    queryFn: () => getPendingSubmissions({ page, limit }),
    placeholderData: keepPreviousData,
    retry: false,
  });
};

export const usePendingQuizAttempts = (params?: GradingQueueQuery) => {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 10;
  return useQuery({
    queryKey: pendingQuizAttemptsKey(page, limit),
    queryFn: () => getPendingQuizAttempts({ page, limit }),
    placeholderData: keepPreviousData,
    retry: false,
  });
};

export const useMyGrades = (params?: GradingQueueQuery) => {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 20;
  return useQuery({
    queryKey: myGradesKey(page, limit),
    queryFn: () => getMyGrades({ page, limit }),
    placeholderData: keepPreviousData,
    retry: false,
  });
};

export const useGradeSubmission = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      submissionId,
      payload,
    }: {
      submissionId: string;
      payload: GradeSubmissionPayload;
    }) => gradeSubmission(submissionId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["grades", "queue", "submissions"],
      });
      toast.success("Assignment Graded", {
        description: res.message || "Submission grade saved.",
      });
    },
    onError: (error) => {
      toast.error("Grading Failed", {
        description: getAdminApiError(error, "Could not grade submission."),
      });
    },
  });
};

export const useGradeQuizAnswer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      attemptId,
      questionId,
      payload,
    }: {
      attemptId: string;
      questionId: string;
      payload: GradeQuizAnswerPayload;
    }) => gradeQuizAnswer(attemptId, questionId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["grades", "queue", "quiz-attempts"],
      });
      toast.success("Answer Graded", {
        description: res.message || "Quiz answer score saved.",
      });
    },
    onError: (error) => {
      toast.error("Grading Failed", {
        description: getAdminApiError(error, "Could not grade quiz answer."),
      });
    },
  });
};

export const usePublishGrade = () => {
  return useMutation({
    mutationFn: ({
      gradeId,
      isPublished,
    }: {
      gradeId: string;
      isPublished: boolean;
    }) => publishGrade(gradeId, isPublished),
    onSuccess: (res, vars) => {
      toast.success(vars.isPublished ? "Grade Published" : "Grade Unpublished", {
        description:
          res.message ||
          (vars.isPublished
            ? "Student can now view this grade."
            : "Grade is hidden from student view."),
      });
    },
    onError: (error) => {
      toast.error("Publish Update Failed", {
        description: getAdminApiError(error, "Could not update grade visibility."),
      });
    },
  });
};

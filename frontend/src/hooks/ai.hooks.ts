import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createAiEvaluation,
  createAiGeneration,
  deleteAiGeneration,
  deleteRecommendation,
  detectMyLearningGaps,
  getAiGenerations,
  getInstructorAiEvaluations,
  getMyLearningGaps,
  getMyRecommendations,
  reviewInstructorAiEvaluation,
  updateRecommendationStatus,
} from "@/api/ai.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type {
  CreateAiEvaluationPayload,
  CreateAiGenerationPayload,
  ListAiEvaluationsParams,
  ListAiGenerationsParams,
  ListMyLearningGapsParams,
  ListMyRecommendationsParams,
  RecommendationRecord,
  ReviewAiEvaluationPayload,
} from "@/types/ai.types";
import type { ApiResponse } from "@/types/common.types";

export const aiGenerationsKey = (params?: ListAiGenerationsParams) =>
  ["instructor", "ai-generations", params] as const;

export const instructorAiEvaluationsKey = (params?: ListAiEvaluationsParams) =>
  ["instructor", "ai-evaluations", params] as const;

export const useAiGenerations = (
  params?: ListAiGenerationsParams,
  enabled = true,
) => {
  return useQuery({
    queryKey: aiGenerationsKey(params),
    queryFn: () => getAiGenerations(params),
    enabled,
    retry: false,
  });
};

export const useCreateAiGeneration = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAiGenerationPayload) =>
      createAiGeneration(payload),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "ai-generations"],
      });
      queryClient.invalidateQueries({
        queryKey: ["instructor", "lesson", vars.lessonId],
      });
      queryClient.invalidateQueries({
        queryKey: ["student", "lesson-summary", vars.lessonId],
      });
      toast.success("AI Content Generated", {
        description:
          vars.type === "SUMMARY" && vars.saveToLessonSummary !== false
            ? "Summary generated and saved to this lesson."
            : res.message || "Content generated successfully.",
      });
    },
    onError: (error) => {
      toast.error("AI Generation Failed", {
        description: getAdminApiError(
          error,
          "Could not generate AI content. Please try again.",
        ),
      });
    },
  });
};

export const useDeleteAiGeneration = (lessonId?: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAiGeneration(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "ai-generations"],
      });
      if (lessonId) {
        queryClient.invalidateQueries({
          queryKey: ["instructor", "lesson", lessonId],
        });
      }
      toast.success("Generation Deleted");
    },
    onError: (error) => {
      toast.error("Delete Failed", {
        description: getAdminApiError(error, "Could not delete record."),
      });
    },
  });
};

export const useInstructorAiEvaluations = (
  params?: ListAiEvaluationsParams,
  enabled = true,
) => {
  return useQuery({
    queryKey: instructorAiEvaluationsKey(params),
    queryFn: () => getInstructorAiEvaluations(params),
    enabled,
    retry: false,
  });
};

export const useCreateAiEvaluation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAiEvaluationPayload) =>
      createAiEvaluation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "ai-evaluations"],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin", "ai-evaluations"],
      });
      toast.success("AI Draft Ready", {
        description: "Review the suggested score and feedback before publishing.",
      });
    },
    onError: (error) => {
      toast.error("AI Evaluation Failed", {
        description: getAdminApiError(
          error,
          "Could not generate an AI draft evaluation.",
        ),
      });
    },
  });
};

export const useReviewInstructorAiEvaluation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      evaluationId,
      payload,
    }: {
      evaluationId: string;
      payload: ReviewAiEvaluationPayload;
    }) => reviewInstructorAiEvaluation(evaluationId, payload),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "ai-evaluations"],
      });
      queryClient.invalidateQueries({
        queryKey: ["instructor", "grading"],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin", "ai-evaluations"],
      });
      toast.success(
        vars.payload.status === "REJECTED"
          ? "AI Draft Rejected"
          : `Evaluation ${vars.payload.status.toLowerCase()} & published`,
        {
          description: res.message,
        },
      );
    },
    onError: (error) => {
      toast.error("Review Failed", {
        description: getAdminApiError(
          error,
          "Could not submit evaluation review.",
        ),
      });
    },
  });
};

// ── Learning Gaps & Recommendations (SCH-58) ─────────────────────────────────

export const myLearningGapsKey = (params?: ListMyLearningGapsParams) =>
  ["student", "learning-gaps", params] as const;

export const myRecommendationsKey = (params?: ListMyRecommendationsParams) =>
  ["student", "recommendations", params] as const;

export const useMyLearningGaps = (
  params?: ListMyLearningGapsParams,
  enabled = true,
) => {
  return useQuery({
    queryKey: myLearningGapsKey(params),
    queryFn: () => getMyLearningGaps(params),
    enabled,
    retry: false,
  });
};

export const useDetectMyLearningGaps = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload?: { courseId?: string }) =>
      detectMyLearningGaps(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["student", "learning-gaps"],
      });
      queryClient.invalidateQueries({
        queryKey: ["student", "recommendations"],
      });
      const count = res.data?.length ?? 0;
      toast.success("Analysis Refreshed", {
        description:
          count > 0
            ? `Found ${count} topic${count === 1 ? "" : "s"} needing review.`
            : "No weak topics detected right now.",
      });
    },
    onError: (error) => {
      toast.error("Analysis Failed", {
        description: getAdminApiError(
          error,
          "Could not refresh learning gap analysis.",
        ),
      });
    },
  });
};

export const useMyRecommendations = (
  params?: ListMyRecommendationsParams,
  enabled = true,
) => {
  return useQuery({
    queryKey: myRecommendationsKey(params),
    queryFn: () => getMyRecommendations(params),
    enabled,
    retry: false,
  });
};

export const useToggleRecommendationStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      recId,
      isCompleted,
    }: {
      recId: string;
      isCompleted: boolean;
    }) => updateRecommendationStatus(recId, isCompleted),
    onMutate: async ({ recId, isCompleted }) => {
      await queryClient.cancelQueries({
        queryKey: ["student", "recommendations"],
      });
      const snapshots = queryClient.getQueriesData<
        ApiResponse<RecommendationRecord[]>
      >({ queryKey: ["student", "recommendations"] });

      queryClient.setQueriesData<ApiResponse<RecommendationRecord[]>>(
        { queryKey: ["student", "recommendations"] },
        (old) => {
          if (!old?.data) return old;
          return {
            ...old,
            data: old.data.map((item) =>
              item.id === recId ? { ...item, isCompleted } : item,
            ),
          };
        },
      );

      return { snapshots };
    },
    onError: (error, _vars, context) => {
      if (context?.snapshots) {
        for (const [key, data] of context.snapshots) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error("Update Failed", {
        description: getAdminApiError(
          error,
          "Could not update recommendation status.",
        ),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["student", "recommendations"],
      });
    },
  });
};

export const useDeleteRecommendation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recId: string) => deleteRecommendation(recId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["student", "recommendations"],
      });
      toast.success("Recommendation dismissed");
    },
    onError: (error) => {
      toast.error("Dismiss Failed", {
        description: getAdminApiError(
          error,
          "Could not dismiss recommendation.",
        ),
      });
    },
  });
};

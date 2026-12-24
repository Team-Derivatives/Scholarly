import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createQuestionOption,
  createQuiz,
  createQuizQuestion,
  deleteQuestionOption,
  deleteQuiz,
  deleteQuizQuestion,
  getQuizById,
  getQuizzesByLesson,
  startQuizAttempt,
  submitQuizAttempt,
  updateQuestionOption,
  updateQuiz,
  updateQuizQuestion,
} from "@/api/quiz.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type {
  CreateQuestionPayload,
  CreateQuizPayload,
  SubmitQuizAttemptPayload,
  SyncQuestionChangesPayload,
  UpdateQuizPayload,
} from "@/types/quiz.types";

export const lessonQuizzesKey = (lessonId: string | null) =>
  ["instructor", "lesson-quizzes", lessonId] as const;

export const quizDetailKey = (quizId: string | null) =>
  ["instructor", "quiz", quizId] as const;

export const useLessonQuizzes = (lessonId: string | null) => {
  return useQuery({
    queryKey: lessonQuizzesKey(lessonId),
    queryFn: () => getQuizzesByLesson(lessonId!, { page: 1, limit: 50 }),
    enabled: Boolean(lessonId),
    retry: false,
  });
};

export const useQuizDetail = (quizId: string | null) => {
  return useQuery({
    queryKey: quizDetailKey(quizId),
    queryFn: () => getQuizById(quizId!),
    enabled: Boolean(quizId),
    retry: false,
  });
};

export const useCreateQuiz = (lessonId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateQuizPayload) => createQuiz(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: lessonQuizzesKey(lessonId),
      });
      toast.success("Quiz Created", {
        description: res.message || "Quiz created successfully.",
      });
    },
    onError: (error) => {
      toast.error("Create Failed", {
        description: getAdminApiError(error, "Could not create quiz."),
      });
    },
  });
};

export const useUpdateQuiz = (lessonId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      quizId,
      payload,
    }: {
      quizId: string;
      payload: UpdateQuizPayload;
    }) => updateQuiz(quizId, payload),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({
        queryKey: lessonQuizzesKey(lessonId),
      });
      queryClient.invalidateQueries({
        queryKey: quizDetailKey(vars.quizId),
      });
      toast.success("Quiz Saved", {
        description: res.message || "Quiz settings updated successfully.",
      });
    },
    onError: (error) => {
      toast.error("Save Failed", {
        description: getAdminApiError(error, "Could not update quiz settings."),
      });
    },
  });
};

export const useDeleteQuiz = (lessonId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (quizId: string) => deleteQuiz(quizId),
    onSuccess: (res, quizId) => {
      queryClient.invalidateQueries({
        queryKey: lessonQuizzesKey(lessonId),
      });
      queryClient.removeQueries({
        queryKey: quizDetailKey(quizId),
      });
      toast.success("Quiz Deleted", {
        description: res.message || "Quiz deleted successfully.",
      });
    },
    onError: (error) => {
      toast.error("Delete Failed", {
        description: getAdminApiError(error, "Could not delete quiz."),
      });
    },
  });
};

export const useCreateQuizQuestion = (
  quizId: string,
  lessonId: string | null,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateQuestionPayload) =>
      createQuizQuestion(quizId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: quizDetailKey(quizId) });
      queryClient.invalidateQueries({
        queryKey: lessonQuizzesKey(lessonId),
      });
      toast.success("Question Added", {
        description: res.message || "Question added to quiz.",
      });
    },
    onError: (error) => {
      toast.error("Add Question Failed", {
        description: getAdminApiError(error, "Could not add question."),
      });
    },
  });
};

export const useDeleteQuizQuestion = (
  quizId: string,
  lessonId: string | null,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (questionId: string) => deleteQuizQuestion(questionId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: quizDetailKey(quizId) });
      queryClient.invalidateQueries({
        queryKey: lessonQuizzesKey(lessonId),
      });
      toast.success("Question Deleted", {
        description: res.message || "Question removed from quiz.",
      });
    },
    onError: (error) => {
      toast.error("Delete Failed", {
        description: getAdminApiError(error, "Could not delete question."),
      });
    },
  });
};

export const useSaveQuizQuestion = (
  quizId: string,
  lessonId: string | null,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      question,
      questionText,
      marks,
      options,
    }: SyncQuestionChangesPayload) => {
      const trimmedPrompt = questionText.trim();
      const questionPatch: { questionText?: string; marks?: number } = {};

      if (trimmedPrompt !== question.questionText) {
        questionPatch.questionText = trimmedPrompt;
      }
      if (marks !== Number(question.marks)) {
        questionPatch.marks = marks;
      }

      if (Object.keys(questionPatch).length > 0) {
        await updateQuizQuestion(question.id, questionPatch);
      }

      const isObjective =
        question.questionType === "MCQ" ||
        question.questionType === "TRUE_FALSE";

      if (isObjective) {
        const originalOptions = question.options ?? [];
        const originalMap = new Map(originalOptions.map((o) => [o.id, o]));
        const retainedIds = new Set(
          options.filter((o) => o.id).map((o) => o.id as string),
        );

        // Track the final option ID that should be marked correct.
        let targetCorrectId: string | null = null;
        let targetCorrectText: string | null = null;
        let targetWasAlreadyCorrect = false;

        // 1. Create new options first with isCorrect: false so backend never sees
        //    correctCount > 1 and option count increases before any deletions.
        for (const draft of options) {
          const text = draft.optionText.trim();
          if (!draft.id) {
            const created = await createQuestionOption(question.id, {
              optionText: text,
              isCorrect: false,
            });
            const createdId = created.data?.id;
            if (draft.isCorrect && createdId) {
              targetCorrectId = createdId;
              targetCorrectText = text;
              targetWasAlreadyCorrect = false;
            }
          } else if (draft.isCorrect) {
            const original = originalMap.get(draft.id);
            targetCorrectId = draft.id;
            targetCorrectText = text;
            targetWasAlreadyCorrect = Boolean(original?.isCorrect);
          }
        }

        // 2. Update changed text on existing options that aren't being deleted or promoted.
        for (const draft of options) {
          if (!draft.id) continue;
          const original = originalMap.get(draft.id);
          if (!original) continue;
          const text = draft.optionText.trim();
          if (draft.id === targetCorrectId) continue;
          if (text !== original.optionText) {
            await updateQuestionOption(draft.id, { optionText: text });
          }
        }

        // 3. Set the single correct option (backend atomically unsets siblings).
        if (targetCorrectId) {
          const original = originalMap.get(targetCorrectId);
          const textChanged =
            original !== undefined &&
            targetCorrectText !== null &&
            targetCorrectText !== original.optionText;

          if (!targetWasAlreadyCorrect || textChanged) {
            const patch: { optionText?: string; isCorrect?: boolean } = {};
            if (!targetWasAlreadyCorrect) {
              patch.isCorrect = true;
            }
            if (textChanged && targetCorrectText !== null) {
              patch.optionText = targetCorrectText;
            }
            await updateQuestionOption(targetCorrectId, patch);
          }
        }

        // 4. Delete removed options last so options.length stays >= 2 throughout.
        for (const orig of originalOptions) {
          if (!retainedIds.has(orig.id)) {
            await deleteQuestionOption(orig.id);
          }
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quizDetailKey(quizId) });
      queryClient.invalidateQueries({
        queryKey: lessonQuizzesKey(lessonId),
      });
      toast.success("Question Saved", {
        description: "Question and options updated successfully.",
      });
    },
    onError: (error) => {
      // Refresh in case a partial option step succeeded before an error.
      queryClient.invalidateQueries({ queryKey: quizDetailKey(quizId) });
      toast.error("Save Failed", {
        description: getAdminApiError(error, "Could not save question."),
      });
    },
  });
};

export const useReorderQuizQuestions = (quizId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updates: Array<{ id: string; orderIndex: number }>) => {
      await Promise.all(
        updates.map((item) =>
          updateQuizQuestion(item.id, { orderIndex: item.orderIndex }),
        ),
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quizDetailKey(quizId) });
    },
    onError: (error) => {
      toast.error("Reorder Failed", {
        description: getAdminApiError(error, "Could not reorder questions."),
      });
    },
  });
};

export const useStartQuizAttempt = () => {
  return useMutation({
    mutationFn: (quizId: string) => startQuizAttempt(quizId),
    onError: (error) => {
      toast.error("Could Not Start Quiz", {
        description: getAdminApiError(error, "Unable to start quiz attempt."),
      });
    },
  });
};

export const useSubmitQuizAttempt = () => {
  return useMutation({
    mutationFn: ({
      attemptId,
      payload,
    }: {
      attemptId: string;
      payload: SubmitQuizAttemptPayload;
    }) => submitQuizAttempt(attemptId, payload),
    onSuccess: (res) => {
      toast.success("Quiz Submitted", {
        description: res.data?.message || res.message || "Your answers were saved.",
      });
    },
    onError: (error) => {
      toast.error("Submit Failed", {
        description: getAdminApiError(error, "Could not submit quiz attempt."),
      });
    },
  });
};

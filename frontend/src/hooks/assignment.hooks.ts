import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createAssignment,
  createAssignmentSubmission,
  deleteAssignment,
  getAssignmentsByLesson,
  getMySubmissions,
  updateAssignment,
  updateAssignmentSubmission,
} from "@/api/assignment.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type {
  CreateAssignmentPayload,
  CreateSubmissionPayload,
  UpdateAssignmentPayload,
  UpdateSubmissionPayload,
} from "@/types/assignment.types";

export const lessonAssignmentsKey = (lessonId: string | null) =>
  ["assignments", "lesson", lessonId] as const;

export const mySubmissionsKey = () =>
  ["student", "my-submissions"] as const;

export const useLessonAssignments = (lessonId: string | null) => {
  return useQuery({
    queryKey: lessonAssignmentsKey(lessonId),
    queryFn: () => getAssignmentsByLesson(lessonId!, { page: 1, limit: 50 }),
    enabled: Boolean(lessonId),
    retry: false,
  });
};

export const useMySubmissions = () => {
  return useQuery({
    queryKey: mySubmissionsKey(),
    queryFn: () => getMySubmissions({ page: 1, limit: 50 }),
    retry: false,
  });
};

export const useCreateAssignment = (lessonId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAssignmentPayload) => createAssignment(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: lessonAssignmentsKey(lessonId),
      });
      toast.success("Assignment Created", {
        description: res.message || "Assignment created successfully.",
      });
    },
    onError: (error) => {
      toast.error("Create Failed", {
        description: getAdminApiError(error, "Could not create assignment."),
      });
    },
  });
};

export const useUpdateAssignment = (lessonId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      assignmentId,
      payload,
    }: {
      assignmentId: string;
      payload: UpdateAssignmentPayload;
    }) => updateAssignment(assignmentId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: lessonAssignmentsKey(lessonId),
      });
      toast.success("Assignment Saved", {
        description: res.message || "Assignment updated successfully.",
      });
    },
    onError: (error) => {
      toast.error("Save Failed", {
        description: getAdminApiError(error, "Could not update assignment."),
      });
    },
  });
};

export const useDeleteAssignment = (lessonId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (assignmentId: string) => deleteAssignment(assignmentId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: lessonAssignmentsKey(lessonId),
      });
      toast.success("Assignment Deleted", {
        description: res.message || "Assignment deleted successfully.",
      });
    },
    onError: (error) => {
      toast.error("Delete Failed", {
        description: getAdminApiError(error, "Could not delete assignment."),
      });
    },
  });
};

export const useCreateSubmission = (lessonId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      assignmentId,
      payload,
    }: {
      assignmentId: string;
      payload: CreateSubmissionPayload;
    }) => createAssignmentSubmission(assignmentId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: mySubmissionsKey() });
      queryClient.invalidateQueries({
        queryKey: lessonAssignmentsKey(lessonId),
      });
      toast.success("Assignment Submitted", {
        description: res.message || "Your submission has been recorded.",
      });
    },
    onError: (error) => {
      toast.error("Submission Failed", {
        description: getAdminApiError(error, "Could not submit assignment."),
      });
    },
  });
};

export const useUpdateSubmission = (lessonId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      submissionId,
      payload,
    }: {
      submissionId: string;
      payload: UpdateSubmissionPayload;
    }) => updateAssignmentSubmission(submissionId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: mySubmissionsKey() });
      queryClient.invalidateQueries({
        queryKey: lessonAssignmentsKey(lessonId),
      });
      toast.success("Submission Updated", {
        description: res.message || "Your updated work has been saved.",
      });
    },
    onError: (error) => {
      toast.error("Update Failed", {
        description: getAdminApiError(error, "Could not update submission."),
      });
    },
  });
};

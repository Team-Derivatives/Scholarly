import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createCourseModule,
  createInstructorCourse,
  createModuleLesson,
  deleteCourseModule,
  deleteInstructorCourse,
  deleteLesson,
  generateLessonAiContent,
  getCourseEnrollments,
  getCourseModules,
  getInstructorCourseBySlugOrId,
  getInstructorCourses,
  getLessonById,
  reorderCourseModules,
  reorderModuleLessons,
  updateCourseModule,
  updateEnrollmentStatus,
  updateInstructorCourse,
  updateInstructorCourseStatus,
  updateLesson,
} from "@/api/instructor.api";
import { getAdminApiError } from "@/hooks/admin.hooks";
import type {
  CourseStatus,
  CreateCoursePayload,
  UpdateCoursePayload,
} from "@/types/admin.types";
import type {
  CourseEnrollmentsQueryParams,
  CreateLessonPayload,
  CreateModulePayload,
  InstructorCourse,
  InstructorCoursesQueryParams,
  MutableEnrollmentStatus,
  ReorderItem,
  UpdateLessonPayload,
  UpdateModulePayload,
} from "@/types/instructor.types";

export const useInstructorCourses = (params?: InstructorCoursesQueryParams) => {
  return useQuery({
    queryKey: ["instructor", "courses", params],
    queryFn: () => getInstructorCourses(params),
    placeholderData: keepPreviousData,
    retry: false,
  });
};

export const useInstructorCourse = (courseId: string) => {
  return useQuery({
    queryKey: ["instructor", "course", courseId],
    queryFn: async (): Promise<InstructorCourse> => {
      const detailRes = await getInstructorCourseBySlugOrId(courseId);
      if (!detailRes.data) {
        throw new Error("Course not found");
      }
      return detailRes.data;
    },
    enabled: Boolean(courseId),
    retry: false,
  });
};

export const useCreateInstructorCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCoursePayload) =>
      createInstructorCourse(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["instructor", "courses"] });
      queryClient.invalidateQueries({ queryKey: ["public", "courses"] });
      toast.success("Course Created", {
        description: res.message || "Draft course created successfully.",
      });
    },
    onError: (error) => {
      toast.error("Create Failed", {
        description: getAdminApiError(error, "Could not create course."),
      });
    },
  });
};

export const useUpdateInstructorCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      courseId,
      payload,
    }: {
      courseId: string;
      payload: UpdateCoursePayload;
    }) => updateInstructorCourse(courseId, payload),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["instructor", "courses"] });
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", vars.courseId],
      });
      queryClient.invalidateQueries({ queryKey: ["public", "courses"] });
      toast.success("Changes Saved", {
        description: res.message || "Course details updated successfully.",
      });
    },
    onError: (error) => {
      toast.error("Save Failed", {
        description: getAdminApiError(error, "Could not update course."),
      });
    },
  });
};

export const useUpdateInstructorCourseStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      courseId,
      status,
    }: {
      courseId: string;
      status: CourseStatus;
    }) => updateInstructorCourseStatus(courseId, status),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["instructor", "courses"] });
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", vars.courseId],
      });
      queryClient.invalidateQueries({ queryKey: ["public", "courses"] });
      toast.success("Status Updated", {
        description:
          res.message || `Course moved to ${vars.status.toLowerCase()}.`,
      });
    },
    onError: (error) => {
      toast.error("Status Update Failed", {
        description: getAdminApiError(
          error,
          "Could not update course status.",
        ),
      });
    },
  });
};

export const useDeleteInstructorCourse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (courseId: string) => deleteInstructorCourse(courseId),
    onSuccess: (res, courseId) => {
      queryClient.invalidateQueries({ queryKey: ["instructor", "courses"] });
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId],
      });
      queryClient.invalidateQueries({ queryKey: ["public", "courses"] });
      toast.success("Course Removed", {
        description: res.message || "Course deleted or archived.",
      });
    },
    onError: (error) => {
      toast.error("Delete Failed", {
        description: getAdminApiError(error, "Could not delete course."),
      });
    },
  });
};

export const useCourseModules = (courseId: string) => {
  return useQuery({
    queryKey: ["instructor", "course", courseId, "modules"],
    queryFn: () => getCourseModules(courseId),
    enabled: Boolean(courseId),
    retry: false,
  });
};

export const useLessonDetail = (lessonId: string | null) => {
  return useQuery({
    queryKey: ["instructor", "lesson", lessonId],
    queryFn: () => getLessonById(lessonId as string),
    enabled: Boolean(lessonId),
    retry: false,
  });
};

export const useCreateModule = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateModulePayload) =>
      createCourseModule(courseId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "modules"],
      });
      toast.success("Module Added", {
        description: res.message || "Module created successfully.",
      });
    },
    onError: (error) => {
      toast.error("Add Module Failed", {
        description: getAdminApiError(error, "Could not create module."),
      });
    },
  });
};

export const useUpdateModule = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      moduleId,
      payload,
    }: {
      moduleId: string;
      payload: UpdateModulePayload;
    }) => updateCourseModule(moduleId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "modules"],
      });
      toast.success("Module Updated", {
        description: res.message || "Module saved.",
      });
    },
    onError: (error) => {
      toast.error("Update Module Failed", {
        description: getAdminApiError(error, "Could not update module."),
      });
    },
  });
};

export const useReorderModules = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (items: ReorderItem[]) => reorderCourseModules(courseId, items),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "modules"],
      });
    },
    onError: (error) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "modules"],
      });
      toast.error("Reorder Failed", {
        description: getAdminApiError(error, "Could not reorder modules."),
      });
    },
  });
};

export const useDeleteModule = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (moduleId: string) => deleteCourseModule(moduleId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "modules"],
      });
      toast.success("Module Deleted", {
        description: res.message || "Module removed.",
      });
    },
    onError: (error) => {
      toast.error("Delete Module Failed", {
        description: getAdminApiError(error, "Could not delete module."),
      });
    },
  });
};

export const useCreateLesson = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      moduleId,
      payload,
    }: {
      moduleId: string;
      payload: CreateLessonPayload;
    }) => createModuleLesson(moduleId, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "modules"],
      });
      toast.success("Lesson Created", {
        description: res.message || "Lesson added to module.",
      });
    },
    onError: (error) => {
      toast.error("Create Lesson Failed", {
        description: getAdminApiError(error, "Could not create lesson."),
      });
    },
  });
};

export const useUpdateLesson = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      lessonId,
      payload,
    }: {
      lessonId: string;
      payload: UpdateLessonPayload;
    }) => updateLesson(lessonId, payload),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "modules"],
      });
      queryClient.invalidateQueries({
        queryKey: ["instructor", "lesson", vars.lessonId],
      });
      toast.success("Lesson Saved", {
        description: res.message || "Lesson updated successfully.",
      });
    },
    onError: (error) => {
      toast.error("Save Lesson Failed", {
        description: getAdminApiError(error, "Could not save lesson."),
      });
    },
  });
};

export const useReorderLessons = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      moduleId,
      items,
    }: {
      moduleId: string;
      items: ReorderItem[];
    }) => reorderModuleLessons(moduleId, items),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "modules"],
      });
    },
    onError: (error) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "modules"],
      });
      toast.error("Reorder Failed", {
        description: getAdminApiError(error, "Could not reorder lessons."),
      });
    },
  });
};

export const useDeleteLesson = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (lessonId: string) => deleteLesson(lessonId),
    onSuccess: (res, lessonId) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "modules"],
      });
      queryClient.removeQueries({
        queryKey: ["instructor", "lesson", lessonId],
      });
      toast.success("Lesson Deleted", {
        description: res.message || "Lesson removed from module.",
      });
    },
    onError: (error) => {
      toast.error("Delete Lesson Failed", {
        description: getAdminApiError(error, "Could not delete lesson."),
      });
    },
  });
};

export const useGenerateLessonAi = (lessonId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (type: "SUMMARY" | "QUIZ" | "QUESTION") => {
      if (!lessonId) {
        throw new Error("Select a lesson first.");
      }
      return generateLessonAiContent({ lessonId, type });
    },
    onSuccess: (_res, type) => {
      if (lessonId) {
        queryClient.invalidateQueries({
          queryKey: ["instructor", "lesson", lessonId],
        });
      }
      toast.success(
        type === "SUMMARY" ? "AI Summary Generated" : "AI Draft Generated",
      );
    },
    onError: (error) => {
      toast.error("AI Generation Unavailable", {
        description: getAdminApiError(
          error,
          "Could not generate AI content for this lesson.",
        ),
      });
    },
  });
};

export const useCourseEnrollments = (
  courseId: string,
  params?: CourseEnrollmentsQueryParams,
) => {
  return useQuery({
    queryKey: ["instructor", "course", courseId, "enrollments", params],
    queryFn: () => getCourseEnrollments(courseId, params),
    enabled: Boolean(courseId),
    placeholderData: keepPreviousData,
    retry: false,
  });
};

export const useUpdateEnrollmentStatus = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      enrollmentId,
      status,
    }: {
      enrollmentId: string;
      status: MutableEnrollmentStatus;
    }) => updateEnrollmentStatus(enrollmentId, status),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["instructor", "course", courseId, "enrollments"],
      });
      queryClient.invalidateQueries({
        queryKey: ["instructor", "courses"],
      });
      toast.success("Status Updated", {
        description:
          res.message ||
          `Student enrollment moved to ${vars.status.toLowerCase()}.`,
      });
    },
    onError: (error) => {
      toast.error("Status Update Failed", {
        description: getAdminApiError(
          error,
          "Could not update enrollment status.",
        ),
      });
    },
  });
};

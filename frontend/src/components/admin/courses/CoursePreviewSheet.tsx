"use client";

import { BookOpen, Trash2 } from "lucide-react";
import { AdminErrorState } from "@/components/admin/AdminStateViews";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAdminApiError,
  useCourseDetails,
  useDeleteCourse,
  useUpdateCourseStatus,
} from "@/hooks/admin.hooks";
import { formatCurrency, formatRelativeTime } from "@/lib/adminUtils";
import type { CourseStatus } from "@/types/admin.types";
import { useState } from "react";

interface CoursePreviewSheetProps {
  courseId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function CoursePreviewSheet({
  courseId,
  onOpenChange,
}: CoursePreviewSheetProps) {
  const query = useCourseDetails(courseId);
  const statusMutation = useUpdateCourseStatus();
  const deleteMutation = useDeleteCourse();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const course = query.data?.data;

  return (
    <>
      <Sheet open={Boolean(courseId)} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-[460px] p-0 gap-0">
          <SheetHeader className="border-b border-border px-5 py-4">
            <div className="flex items-center gap-2">
              <BookOpen className="size-4 text-primary" />
              <SheetTitle>Course preview &amp; moderation</SheetTitle>
            </div>
            <SheetDescription className="font-mono text-[11px]">
              GET /courses/{courseId ? courseId.slice(0, 8) : ""}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-5">
            {query.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-36 w-full rounded-[12px]" />
                <Skeleton className="h-20 w-full rounded-[12px]" />
                <Skeleton className="h-36 w-full rounded-[12px]" />
              </div>
            ) : query.isError ? (
              <AdminErrorState
                title="Unable to load course details"
                message={getAdminApiError(
                  query.error,
                  "Could not fetch this course record.",
                )}
                endpoint="GET /api/v1/courses/:slugOrId"
                onRetry={() => query.refetch()}
              />
            ) : course ? (
              <div className="space-y-5">
                {course.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="h-40 w-full rounded-[12px] border border-border object-cover"
                  />
                ) : null}

                <div className="space-y-1.5">
                  <h3 className="font-heading text-[18px] font-bold text-foreground">
                    {course.title}
                  </h3>
                  <p className="font-mono text-[11.5px] text-muted-foreground">
                    {course.slug} · {course.category?.name || "Uncategorized"}
                  </p>
                  {course.description ? (
                    <p className="pt-1 text-[13px] leading-relaxed text-muted-foreground">
                      {course.description}
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-[10px] border border-border bg-muted/40 p-3">
                    <p className="font-heading text-[16px] font-bold text-foreground tabular-nums">
                      {Number(course.price) === 0
                        ? "Free"
                        : formatCurrency(course.price)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Price</p>
                  </div>
                  <div className="rounded-[10px] border border-border bg-muted/40 p-3">
                    <p className="font-heading text-[16px] font-bold text-foreground tabular-nums">
                      {course.enrolledCount ?? course._count?.enrollments ?? 0}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Students</p>
                  </div>
                  <div className="rounded-[10px] border border-border bg-muted/40 p-3">
                    <p className="font-heading text-[16px] font-bold text-foreground tabular-nums">
                      {course.modules?.length ?? course._count?.modules ?? 0}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Modules</p>
                  </div>
                </div>

                <div className="space-y-3 rounded-[12px] border border-border bg-card p-4">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-muted-foreground">Instructor</span>
                    <span className="font-semibold text-foreground">
                      {course.instructor?.name || "Unassigned"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-muted-foreground">Updated</span>
                    <span className="text-foreground">
                      {formatRelativeTime(course.updatedAt || course.createdAt)}
                    </span>
                  </div>
                  <div className="space-y-1.5 border-t border-border pt-3">
                    <p className="text-[12px] font-semibold text-foreground">
                      Moderation Status
                    </p>
                    <Select
                      value={course.status}
                      onValueChange={(value) => {
                        if (
                          value === "DRAFT" ||
                          value === "PUBLISHED" ||
                          value === "ARCHIVED"
                        ) {
                          statusMutation.mutate({
                            courseId: course.id,
                            status: value as CourseStatus,
                          });
                        }
                      }}
                    >
                      <SelectTrigger className="h-9 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PUBLISHED">Published</SelectItem>
                        <SelectItem value="DRAFT">Draft</SelectItem>
                        <SelectItem value="ARCHIVED">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {course.modules && course.modules.length > 0 ? (
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Curriculum Outline
                    </p>
                    <div className="divide-y divide-border overflow-hidden rounded-[10px] border border-border">
                      {course.modules.map((mod) => (
                        <div key={mod.id} className="bg-card px-3.5 py-2.5">
                          <p className="text-[13px] font-semibold text-foreground">
                            {mod.orderIndex}. {mod.title}
                          </p>
                          <p className="text-[11.5px] text-muted-foreground">
                            {mod.lessons?.length ?? 0} lesson
                            {(mod.lessons?.length ?? 0) === 1 ? "" : "s"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="border-t border-border pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setConfirmDeleteOpen(true)}
                  >
                    <Trash2 className="size-3.5" />
                    <span>Delete / Archive Course</span>
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete or archive course?</AlertDialogTitle>
            <AlertDialogDescription>
              Draft courses are permanently removed. Courses with active
              enrollments are safely archived per the API spec.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteMutation.isPending || !course}
              onClick={() => {
                if (!course) return;
                deleteMutation.mutate(course.id, {
                  onSuccess: () => {
                    setConfirmDeleteOpen(false);
                    onOpenChange(false);
                  },
                });
              }}
            >
              {deleteMutation.isPending ? "Processing..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

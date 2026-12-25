"use client";

import { BookOpen, Pencil, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Textarea } from "@/components/ui/textarea";
import {
  getAdminApiError,
  useCourseDetails,
  useDeleteCourse,
  useUpdateCourse,
  useUpdateCourseStatus,
} from "@/hooks/admin.hooks";
import { formatCurrency, formatRelativeTime } from "@/lib/adminUtils";
import type { Category, CourseStatus } from "@/types/admin.types";
import { courseFormSchema } from "@/validation/admin.validation";

const ALLOWED_STATUS_TRANSITIONS: Record<CourseStatus, CourseStatus[]> = {
  DRAFT: ["PUBLISHED"],
  PUBLISHED: ["ARCHIVED", "DRAFT"],
  ARCHIVED: ["PUBLISHED"],
};

interface CoursePreviewSheetProps {
  courseId: string | null;
  categories: Category[];
  onOpenChange: (open: boolean) => void;
}

export function CoursePreviewSheet({
  courseId,
  categories,
  onOpenChange,
}: CoursePreviewSheetProps) {
  const query = useCourseDetails(courseId);
  const updateMutation = useUpdateCourse();
  const statusMutation = useUpdateCourseStatus();
  const deleteMutation = useDeleteCourse();

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("0");
  const [thumbnail, setThumbnail] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const course = query.data?.data;

  const startEditing = () => {
    if (!course) return;
    setTitle(course.title);
    setCategoryId(course.categoryId ?? "");
    setPrice(String(Number(course.price ?? 0)));
    setThumbnail(course.thumbnail ?? "");
    setDescription(course.description ?? "");
    setErrors({});
    setEditing(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;

    const parsed = courseFormSchema.safeParse({
      title,
      categoryId: categoryId || undefined,
      price,
      thumbnail: thumbnail || undefined,
      description: description || undefined,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    updateMutation.mutate(
      {
        courseId: course.id,
        payload: {
          title: parsed.data.title,
          categoryId: parsed.data.categoryId || null,
          description: parsed.data.description || null,
          thumbnail: parsed.data.thumbnail || null,
          price: parsed.data.price,
        },
      },
      {
        onSuccess: () => setEditing(false),
      },
    );
  };

  const allowedTargets = course
    ? [course.status, ...ALLOWED_STATUS_TRANSITIONS[course.status]]
    : (["PUBLISHED", "DRAFT", "ARCHIVED"] as CourseStatus[]);

  return (
    <>
      <Sheet
        open={Boolean(courseId)}
        onOpenChange={(open) => {
          if (!open) setEditing(false);
          onOpenChange(open);
        }}
      >
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[460px]">
          <SheetHeader className="border-b border-border px-5 py-4">
            <div className="flex items-center justify-between gap-2 pr-8">
              <div className="flex items-center gap-2">
                <BookOpen className="size-4 text-primary" />
                <SheetTitle>Course preview &amp; moderation</SheetTitle>
              </div>
              {course && !editing ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={startEditing}
                  className="h-7 rounded-[7px] px-2.5 text-[11.5px]"
                >
                  <Pencil className="size-3" />
                  <span>Edit</span>
                </Button>
              ) : null}
            </div>
            <SheetDescription className="font-mono text-[11px]">
              {editing
                ? `PATCH /courses/${courseId ? courseId.slice(0, 8) : ""}`
                : `GET /courses/${courseId ? courseId.slice(0, 8) : ""}`}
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
            ) : course && editing ? (
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-course-title">Course title</Label>
                  <Input
                    id="edit-course-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                  {errors.title ? (
                    <p className="text-[12px] text-destructive">{errors.title}</p>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-course-cat">Category</Label>
                    <Select
                      value={categoryId || "NONE"}
                      onValueChange={(value) => {
                        if (value !== null) {
                          setCategoryId(value === "NONE" ? "" : value);
                        }
                      }}
                    >
                      <SelectTrigger id="edit-course-cat" className="h-9 w-full">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">Uncategorized</SelectItem>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-course-price">Price (USD)</Label>
                    <Input
                      id="edit-course-price"
                      type="number"
                      min={0}
                      max={99999999.99}
                      step="0.01"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                    {errors.price ? (
                      <p className="text-[12px] text-destructive">
                        {errors.price}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-course-thumb">
                    Thumbnail URL (optional)
                  </Label>
                  <Input
                    id="edit-course-thumb"
                    type="url"
                    placeholder="https://res.cloudinary.com/..."
                    value={thumbnail}
                    onChange={(e) => setThumbnail(e.target.value)}
                  />
                  {errors.thumbnail ? (
                    <p className="text-[12px] text-destructive">
                      {errors.thumbnail}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-course-desc">Description</Label>
                  <Textarea
                    id="edit-course-desc"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            ) : course ? (
              <div className="space-y-5">
                {course.thumbnail ? (
                  <Image
                    src={course.thumbnail}
                    alt={course.title}
                    width={480}
                    height={160}
                    unoptimized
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
                          (value === "DRAFT" ||
                            value === "PUBLISHED" ||
                            value === "ARCHIVED") &&
                          value !== course.status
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
                        {allowedTargets.map((st) => (
                          <SelectItem key={st} value={st}>
                            {st[0] + st.slice(1).toLowerCase()}
                          </SelectItem>
                        ))}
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
                    className="w-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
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
              Draft courses with no enrollments are permanently removed. All
              other courses are archived per PR #14 rules.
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

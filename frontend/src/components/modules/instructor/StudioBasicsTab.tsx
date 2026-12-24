"use client";

import { CheckCircle2, Circle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloudinaryUploader } from "@/components/common";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useDeleteInstructorCourse,
  useUpdateInstructorCourse,
} from "@/hooks/instructor.hooks";
import { formatRelativeTime } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/admin.types";
import type {
  InstructorCourse,
  InstructorModule,
} from "@/types/instructor.types";
import { courseFormSchema } from "@/validation/admin.validation";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;
const MAX_DESC_CHARS = 1200;

interface StudioBasicsTabProps {
  course: InstructorCourse;
  categories: Category[];
  modules: InstructorModule[];
  onSavingChange?: (saving: boolean) => void;
}

export function StudioBasicsTab({
  course,
  categories,
  modules,
  onSavingChange,
}: StudioBasicsTabProps) {
  const router = useRouter();
  const updateMutation = useUpdateInstructorCourse();
  const deleteMutation = useDeleteInstructorCourse();

  const [title, setTitle] = useState(course.title);
  const [categoryId, setCategoryId] = useState(course.categoryId ?? "");
  const [price, setPrice] = useState(String(Number(course.price ?? 0)));
  const [thumbnail, setThumbnail] = useState(course.thumbnail ?? "");
  const [description, setDescription] = useState(course.description ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const selectedCategoryLabel =
    categories.find((c) => c.id === categoryId)?.name ?? "Uncategorized";

  const totalLessons = modules.reduce(
    (sum, mod) => sum + (mod.lessons?.length ?? 0),
    0,
  );
  const hasPublishedLesson = modules.some((mod) =>
    mod.lessons?.some((lesson) => lesson.isPublished),
  );

  const isDirty =
    title !== course.title ||
    categoryId !== (course.categoryId ?? "") ||
    price !== String(Number(course.price ?? 0)) ||
    thumbnail !== (course.thumbnail ?? "") ||
    description !== (course.description ?? "");

  const readinessItems = [
    {
      label: "Title, category & description filled",
      done: Boolean(title.trim().length >= 3 && categoryId && description.trim()),
    },
    {
      label: "16:9 thumbnail uploaded to Cloudinary",
      done: Boolean(thumbnail.trim()),
    },
    {
      label: `${modules.length} module${modules.length === 1 ? "" : "s"} & ${totalLessons} lesson${totalLessons === 1 ? "" : "s"} structured`,
      done: modules.length > 0 && totalLessons > 0,
    },
    {
      label: "At least 1 lesson published (required to publish course)",
      done: hasPublishedLesson,
    },
  ];

  const handleDiscard = () => {
    setTitle(course.title);
    setCategoryId(course.categoryId ?? "");
    setPrice(String(Number(course.price ?? 0)));
    setThumbnail(course.thumbnail ?? "");
    setDescription(course.description ?? "");
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
    onSavingChange?.(true);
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
        onSettled: () => onSavingChange?.(false),
      },
    );
  };

  const handleDeleteCourse = () => {
    deleteMutation.mutate(course.id, {
      onSuccess: () => {
        setConfirmDeleteOpen(false);
        if (course.status === "DRAFT") {
          router.push("/instructor/courses");
        }
      },
    });
  };

  const isDraft = course.status === "DRAFT";

  return (
    <>
      <form
        id="studio-basics-form"
        onSubmit={handleSubmit}
        className="mx-auto grid w-full max-w-[1192px] grid-cols-1 gap-8 px-4 py-7 sm:px-8 xl:grid-cols-[minmax(0,1fr)_400px]"
      >
        {/* Left Form Column */}
        <div className="flex flex-col gap-5">
          <div className="space-y-1.5">
            <Label htmlFor="studio-title" className="text-[12.5px] font-semibold">
              Course Title
            </Label>
            <Input
              id="studio-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Applied Compiler Construction"
              className="h-11 rounded-[8px] bg-background text-[13.5px]"
            />
            {errors.title ? (
              <p className="text-[12px] text-destructive">{errors.title}</p>
            ) : (
              <p className="font-mono text-[11px] text-muted-foreground">
                Slug: /courses/{course.slug}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="studio-category"
                className="text-[12.5px] font-semibold"
              >
                Category
              </Label>
              <Select
                value={categoryId || "NONE"}
                onValueChange={(value) => {
                  if (value !== null) {
                    setCategoryId(value === "NONE" ? "" : value);
                  }
                }}
              >
                <SelectTrigger
                  id="studio-category"
                  className="h-11 w-full rounded-[8px] bg-background text-[13.5px]"
                >
                  <SelectValue>{selectedCategoryLabel}</SelectValue>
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
              <p className="text-[11px] text-muted-foreground">
                Appears in catalog filters &amp; header menu
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="studio-price"
                  className="text-[12.5px] font-semibold"
                >
                  Price (USD)
                </Label>
                <button
                  type="button"
                  onClick={() => setPrice("0")}
                  className="cursor-pointer rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] font-semibold text-primary transition-colors hover:bg-primary/15"
                >
                  Set Free ($0)
                </button>
              </div>
              <div className="relative flex h-11 items-center rounded-[8px] border border-input bg-background px-3 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
                <span className="mr-2 font-mono text-[11.5px] font-medium text-muted-foreground">
                  USD
                </span>
                <input
                  id="studio-price"
                  type="number"
                  min={0}
                  max={99999999.99}
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="h-full w-full bg-transparent font-mono text-[14px] font-medium text-foreground focus:outline-none"
                />
              </div>
              {errors.price ? (
                <p className="text-[12px] text-destructive">{errors.price}</p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Students pay once for lifetime access
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label
                htmlFor="studio-description"
                className="text-[12.5px] font-semibold"
              >
                Course Description
              </Label>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                Markdown supported · {description.length} / {MAX_DESC_CHARS}{" "}
                chars
              </span>
            </div>
            <Textarea
              id="studio-description"
              rows={9}
              maxLength={MAX_DESC_CHARS}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what students will build, prerequisites, and key learning outcomes..."
              className="rounded-[8px] bg-background p-4 text-[13.5px] leading-[21px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-[6px] bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
              {modules.length} module{modules.length === 1 ? "" : "s"}
            </span>
            <span className="rounded-[6px] bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
              {totalLessons} lesson{totalLessons === 1 ? "" : "s"}
            </span>
            <span className="rounded-[6px] bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
              {course.category?.name || "Uncategorized"}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-[12px] text-muted-foreground">
            <span className="font-mono text-[11px]">
              {isDirty
                ? "Unsaved changes"
                : `Last updated ${formatRelativeTime(course.updatedAt || course.createdAt)}`}
            </span>
            <button
              type="button"
              disabled={!isDirty}
              onClick={handleDiscard}
              className="cursor-pointer font-medium text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            >
              Discard changes
            </button>
          </div>
        </div>

        {/* Right Media & Readiness Column */}
        <div className="flex flex-col gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-foreground">
                Course Thumbnail
              </p>
              <span className="font-mono text-[11px] text-muted-foreground">
                16:9 · JPG/PNG/WebP
              </span>
            </div>

            <CloudinaryUploader
              variant="dropzone"
              folder="course-thumbnails"
              resourceType="image"
              value={thumbnail || null}
              label="Upload course thumbnail"
              hint="Recommended 1280×720 · Max 5 MB"
              accept="image/jpeg,image/png,image/webp"
              acceptTypes={ALLOWED_IMAGE_TYPES}
              maxSizeBytes={MAX_THUMBNAIL_BYTES}
              onUploaded={(url) => setThumbnail(url)}
            />

            {thumbnail ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setThumbnail("")}
                  className="cursor-pointer text-[12px] font-medium text-destructive hover:underline"
                >
                  Remove thumbnail
                </button>
              </div>
            ) : null}
          </div>

          <div className="space-y-3 rounded-[12px] border border-border bg-background/60 p-4">
            <p className="text-[13px] font-semibold text-foreground">
              Publish Readiness
            </p>
            <ul className="space-y-2.5">
              {readinessItems.map((item) => (
                <li
                  key={item.label}
                  className={cn(
                    "flex items-start gap-2.5 text-[12.5px]",
                    item.done ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {item.done ? (
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-success"
                    />
                  ) : (
                    <Circle
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                  )}
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[12px] border border-border bg-card p-4">
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-destructive transition-colors hover:underline"
            >
              <Trash2 className="size-3.5" />
              <span>
                {isDraft
                  ? "Delete draft course"
                  : "Archive course"}
              </span>
            </button>
          </div>
        </div>
      </form>

      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isDraft ? "Delete draft course?" : "Archive this course?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isDraft
                ? `"${course.title}" has not been published yet. Deleting it will permanently remove the course if there are no enrollments.`
                : `"${course.title}" will be archived and hidden from the public catalog.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCourse}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteMutation.isPending
                ? "Processing..."
                : isDraft
                  ? "Delete Course"
                  : "Archive Course"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

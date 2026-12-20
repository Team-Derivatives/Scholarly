"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloudinaryUploader } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useCreateInstructorCourse } from "@/hooks/instructor.hooks";
import type { Category } from "@/types/admin.types";
import { courseFormSchema } from "@/validation/admin.validation";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;

interface CreateInstructorCourseDialogProps {
  open: boolean;
  categories: Category[];
  onOpenChange: (open: boolean) => void;
}

export function CreateInstructorCourseDialog({
  open,
  categories,
  onOpenChange,
}: CreateInstructorCourseDialogProps) {
  const router = useRouter();
  const createMutation = useCreateInstructorCourse();

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("0");
  const [thumbnail, setThumbnail] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setTitle("");
    setCategoryId("");
    setPrice("0");
    setThumbnail("");
    setDescription("");
    setErrors({});
  };

  const selectedCategoryLabel =
    categories.find((c) => c.id === categoryId)?.name ?? "Uncategorized";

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
    createMutation.mutate(
      {
        title: parsed.data.title,
        ...(parsed.data.categoryId ? { categoryId: parsed.data.categoryId } : {}),
        ...(parsed.data.description
          ? { description: parsed.data.description }
          : {}),
        ...(parsed.data.thumbnail ? { thumbnail: parsed.data.thumbnail } : {}),
        price: parsed.data.price,
      },
      {
        onSuccess: (res) => {
          const createdId = res.data?.id;
          resetForm();
          onOpenChange(false);
          if (createdId) {
            router.push(`/instructor/courses/${createdId}`);
          }
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) resetForm();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-[18px]">
            Create Course
          </DialogTitle>
          <DialogDescription>
            Starts in <span className="font-mono text-[11px]">DRAFT</span> mode.
            You can build modules and lessons right after creating.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="inst-course-title">Course title</Label>
            <Input
              id="inst-course-title"
              placeholder="Applied Compiler Construction"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            {errors.title ? (
              <p className="text-[12px] text-destructive">{errors.title}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="inst-course-category">Category</Label>
              <Select
                value={categoryId || "NONE"}
                onValueChange={(value) => {
                  if (value !== null) {
                    setCategoryId(value === "NONE" ? "" : value);
                  }
                }}
              >
                <SelectTrigger id="inst-course-category" className="h-9 w-full">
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
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="inst-course-price">Price (USD)</Label>
                <button
                  type="button"
                  onClick={() => setPrice("0")}
                  className="cursor-pointer rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] font-semibold text-primary hover:bg-primary/15"
                >
                  Set Free ($0)
                </button>
              </div>
              <Input
                id="inst-course-price"
                type="number"
                min={0}
                max={99999999.99}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
              {errors.price ? (
                <p className="text-[12px] text-destructive">{errors.price}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Course thumbnail (optional)</Label>
            <CloudinaryUploader
              variant="dropzone"
              folder="course-thumbnails"
              resourceType="image"
              value={thumbnail || null}
              label="Upload 16:9 thumbnail"
              hint="JPG, PNG or WebP · Max 5 MB"
              accept="image/jpeg,image/png,image/webp"
              acceptTypes={ALLOWED_IMAGE_TYPES}
              maxSizeBytes={MAX_THUMBNAIL_BYTES}
              onUploaded={(url) => setThumbnail(url)}
            />
            {errors.thumbnail ? (
              <p className="text-[12px] text-destructive">{errors.thumbnail}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inst-course-desc">Description (optional)</Label>
            <Textarea
              id="inst-course-desc"
              rows={3}
              placeholder="Overview of syllabus, prerequisites, and outcomes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {createMutation.isPending ? "Creating..." : "Create Draft Course"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

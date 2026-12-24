"use client";

import { useState } from "react";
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
import { useCreateCourse } from "@/hooks/admin.hooks";
import type { Category } from "@/types/admin.types";
import { courseFormSchema } from "@/validation/admin.validation";

interface CreateCourseDialogProps {
  open: boolean;
  categories: Category[];
  onOpenChange: (open: boolean) => void;
}

export function CreateCourseDialog({
  open,
  categories,
  onOpenChange,
}: CreateCourseDialogProps) {
  const createMutation = useCreateCourse();
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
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
        onSuccess: () => {
          resetForm();
          onOpenChange(false);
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
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>New course</DialogTitle>
          <DialogDescription>
            Creates a course in <span className="font-mono text-[11px]">DRAFT</span>{" "}
            status via <span className="font-mono text-[11px]">POST /courses</span>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="course-title">Course title</Label>
            <Input
              id="course-title"
              placeholder="Distributed Systems & Raft"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            {errors.title ? (
              <p className="text-[12px] text-destructive">{errors.title}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="course-category">Category</Label>
              <Select
                value={categoryId || "NONE"}
                onValueChange={(value) => {
                  if (value !== null) setCategoryId(value === "NONE" ? "" : value);
                }}
              >
                <SelectTrigger id="course-category" className="h-9 w-full">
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
              {errors.categoryId ? (
                <p className="text-[12px] text-destructive">
                  {errors.categoryId}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-price">Price (USD)</Label>
              <Input
                id="course-price"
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
            <Label htmlFor="course-thumbnail">Thumbnail URL (optional)</Label>
            <Input
              id="course-thumbnail"
              type="url"
              placeholder="https://res.cloudinary.com/..."
              value={thumbnail}
              onChange={(e) => setThumbnail(e.target.value)}
            />
            {errors.thumbnail ? (
              <p className="text-[12px] text-destructive">{errors.thumbnail}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="course-desc">Description</Label>
            <Textarea
              id="course-desc"
              rows={3}
              placeholder="Overview of syllabus and learning outcomes..."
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
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Draft Course"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

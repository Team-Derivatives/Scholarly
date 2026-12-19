"use client";

import { Plus, Search, Tag } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { DashboardHeader } from "@/components/layouts/dashboard";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/AdminStateViews";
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
import { Textarea } from "@/components/ui/textarea";
import {
  getAdminApiError,
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from "@/hooks/admin.hooks";
import { useDebouncedValue } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/admin.types";
import { categoryFormSchema } from "@/validation/admin.validation";

function getCourseCount(cat: Category): number {
  return cat._count?.courses ?? cat.courseCount ?? 0;
}

export function AdminCategoriesClient() {
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, 250);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Editor state: null editingId with mode="create" creates new; otherwise edits selected
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);

  const query = useCategories({ search: debouncedSearch || undefined });
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const categories = useMemo(() => {
    const raw = query.data?.data;
    const list: Category[] = Array.isArray(raw) ? [...raw] : [];
    list.sort((a, b) =>
      sortOrder === "asc"
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name),
    );
    return list;
  }, [query.data?.data, sortOrder]);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedId) ?? null,
    [categories, selectedId],
  );

  const startCreate = () => {
    setMode("create");
    setSelectedId(null);
    setName("");
    setDescription("");
    setErrors({});
    setTimeout(() => nameInputRef.current?.focus(), 0);
  };

  const startEdit = (cat: Category) => {
    setMode("edit");
    setSelectedId(cat.id);
    setName(cat.name);
    setDescription(cat.description ?? "");
    setErrors({});
  };

  const handleCancel = () => {
    if (mode === "edit" && selectedCategory) {
      setName(selectedCategory.name);
      setDescription(selectedCategory.description ?? "");
      setErrors({});
    } else {
      startCreate();
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = categoryFormSchema.safeParse({
      name,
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
    if (mode === "edit" && selectedId) {
      updateMutation.mutate({
        categoryId: selectedId,
        payload: {
          name: parsed.data.name,
          description: parsed.data.description ?? "",
        },
      });
    } else {
      createMutation.mutate(
        {
          name: parsed.data.name,
          ...(parsed.data.description
            ? { description: parsed.data.description }
            : {}),
        },
        {
          onSuccess: (res) => {
            if (res.data) {
              startEdit(res.data);
            } else {
              startCreate();
            }
          },
        },
      );
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const idToDelete = deleteTarget.id;
    deleteMutation.mutate(idToDelete, {
      onSuccess: () => {
        if (selectedId === idToDelete) {
          startCreate();
        }
        setDeleteTarget(null);
      },
    });
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <>
      <DashboardHeader
        title="Categories"
        badge={categories.length}
        actions={
          <>
            <div className="relative w-full sm:w-[240px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search categories..."
                className="h-[38px] rounded-[9px] bg-background pl-9 text-[13px]"
              />
            </div>

            <Button
              type="button"
              onClick={startCreate}
              className="h-[36px] rounded-[9px] px-3.5 text-[13px] font-semibold"
            >
              <Plus className="size-3.5" />
              <span>New category</span>
            </Button>
          </>
        }
      />

      <main className="grid flex-1 grid-cols-1 items-start gap-6 px-4 py-5 sm:px-7 sm:py-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left Table Card */}
        <div className="overflow-hidden rounded-[12px] border border-border bg-card">
          {query.isLoading ? (
            <AdminTableSkeleton rows={6} columns={4} />
          ) : query.isError ? (
            <div className="p-5">
              <AdminErrorState
                title="Unable to load categories"
                message={getAdminApiError(
                  query.error,
                  "Could not fetch categories from GET /api/v1/categories.",
                )}
                endpoint="GET /api/v1/categories"
                onRetry={() => query.refetch()}
              />
            </div>
          ) : categories.length === 0 ? (
            <AdminEmptyState
              icon={<Tag className="size-5" />}
              title="No categories found"
              description={
                debouncedSearch
                  ? "No category names match your search query."
                  : "Create your first course category using the panel on the right."
              }
              action={
                debouncedSearch ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSearchInput("")}
                  >
                    Clear search
                  </Button>
                ) : (
                  <Button type="button" size="sm" onClick={startCreate}>
                    <Plus className="size-3.5" />
                    <span>New category</span>
                  </Button>
                )
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="h-[42px] border-b border-border bg-background/50 text-[12px] font-medium text-muted-foreground">
                    <th className="pl-5 pr-3">
                      <button
                        type="button"
                        onClick={() =>
                          setSortOrder((prev) =>
                            prev === "asc" ? "desc" : "asc",
                          )
                        }
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        <span>Category</span>
                        <span>{sortOrder === "asc" ? "↓" : "↑"}</span>
                      </button>
                    </th>
                    <th className="px-3">Description</th>
                    <th className="w-[90px] px-3 text-center">Courses</th>
                    <th className="w-[120px] pl-3 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[13px]">
                  {categories.map((cat) => {
                    const active = mode === "edit" && selectedId === cat.id;
                    return (
                      <tr
                        key={cat.id}
                        onClick={() => startEdit(cat)}
                        className={cn(
                          "h-[60px] cursor-pointer transition-colors",
                          active ? "bg-muted/80" : "hover:bg-muted/35",
                        )}
                      >
                        <td className="pl-5 pr-3 font-semibold text-foreground">
                          {cat.name}
                        </td>
                        <td className="max-w-[260px] truncate px-3 text-muted-foreground">
                          {cat.description || "—"}
                        </td>
                        <td className="px-3 text-center">
                          <span className="inline-flex min-w-[28px] items-center justify-center rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[11.5px] font-semibold text-foreground tabular-nums">
                            {getCourseCount(cat)}
                          </span>
                        </td>
                        <td className="pl-3 pr-5 text-right">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startEdit(cat);
                              }}
                              className="text-[12.5px] font-semibold text-primary hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(cat);
                              }}
                              className="text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-destructive"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Sticky Editor Panel */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-[12px] border border-border bg-card p-5 lg:sticky lg:top-[92px]"
        >
          <div className="space-y-2">
            <h2 className="font-heading text-[16px] font-bold text-foreground">
              {mode === "edit" ? "Edit Category" : "New Category"}
            </h2>
            <span className="inline-flex rounded-[6px] border border-border bg-muted px-2 py-0.5 font-mono text-[10.5px] font-medium text-primary">
              {mode === "edit"
                ? "PATCH /categories/:categoryId"
                : "POST /categories"}
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-name" className="text-[12.5px] font-medium">
              Category name
            </Label>
            <Input
              ref={nameInputRef}
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="AI & Machine Learning"
              className="h-10 rounded-[9px]"
            />
            {errors.name ? (
              <p className="text-[12px] text-destructive">{errors.name}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-desc" className="text-[12.5px] font-medium">
              Description
            </Label>
            <Textarea
              id="cat-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of courses grouped under this category."
              className="rounded-[9px]"
            />
            {errors.description ? (
              <p className="text-[12px] text-destructive">
                {errors.description}
              </p>
            ) : null}
          </div>

          {mode === "edit" && selectedCategory ? (
            <div className="rounded-[10px] border border-border bg-muted/60 p-3.5 text-[12px] leading-relaxed">
              <p className="font-semibold text-foreground">
                {getCourseCount(selectedCategory)} linked published course
                {getCourseCount(selectedCategory) === 1 ? "" : "s"}
              </p>
              <p className="mt-0.5 text-muted-foreground">
                Deleting safely unlinks courses without deleting any course
                content.
              </p>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
            {mode === "edit" && selectedCategory ? (
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedCategory)}
                className="text-[12.5px] font-semibold text-destructive hover:underline"
              >
                Delete
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCancel}
                className="h-9 rounded-[8px] px-3.5"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className="h-9 rounded-[8px] px-4 font-semibold"
              >
                {isSaving
                  ? "Saving..."
                  : mode === "edit"
                    ? "Save Category"
                    : "Create Category"}
              </Button>
            </div>
          </div>
        </form>
      </main>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete “{deleteTarget?.name}”?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the category record. Any linked courses remain intact
              with their category unlinked.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={confirmDelete}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Category"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

"use client";

import {
  ArrowRight,
  Check,
  Link2,
  Lock,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { CloudinaryUploader } from "@/components/common";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateMe } from "@/hooks/admin.hooks";
import { useGetSessions } from "@/hooks/auth.hooks";
import { useAuth } from "@/providers/authProvider";
import { profileUpdateSchema } from "@/validation/admin.validation";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function AdminSettingsClient({
  sessionsHref = "/admin/sessions",
}: {
  sessionsHref?: string;
} = {}) {
  const { user } = useAuth();
  const updateMeMutation = useUpdateMe();
  const sessionsQuery = useGetSessions();

  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftBio, setDraftBio] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [urlPopoverOpen, setUrlPopoverOpen] = useState(false);
  const [customImageUrl, setCustomImageUrl] = useState("");

  const name = draftName ?? user?.name ?? "";
  const bio = draftBio ?? user?.bio ?? "";

  const isDirty =
    name.trim() !== (user?.name ?? "").trim() ||
    bio.trim() !== (user?.bio ?? "").trim();

  const sessionsCount = Array.isArray(sessionsQuery.data?.data)
    ? sessionsQuery.data.data.length
    : null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = profileUpdateSchema.safeParse({
      name,
      bio: bio || undefined,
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
    updateMeMutation.mutate(
      {
        name: parsed.data.name,
        bio: parsed.data.bio ?? "",
      },
      {
        onSuccess: () => {
          setDraftName(null);
          setDraftBio(null);
        },
      },
    );
  };

  const handleCancel = () => {
    setDraftName(null);
    setDraftBio(null);
    setErrors({});
  };

  const handleApplyImageUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customImageUrl.trim();
    if (!trimmed) return;
    try {
      new URL(trimmed);
    } catch {
      toast.error("Invalid URL", {
        description: "Please enter a valid image URL.",
      });
      return;
    }
    updateMeMutation.mutate(
      { image: trimmed },
      {
        onSuccess: () => {
          setCustomImageUrl("");
          setUrlPopoverOpen(false);
        },
      },
    );
  };

  const handleRemovePhoto = () => {
    updateMeMutation.mutate({ image: null });
  };

  const isBusy = updateMeMutation.isPending;

  return (
    <>
      <DashboardHeader
        title="Profile & Settings"
        badge={user?.role || "ADMIN"}
        badgeVariant="solid"
        actions={
          <span
            className={
              isBusy
                ? "text-[12.5px] font-medium text-muted-foreground"
                : isDirty
                  ? "text-[12.5px] font-medium text-warning"
                  : "inline-flex items-center gap-1.5 text-[12.5px] font-medium text-success"
            }
          >
            {isBusy ? (
              "Saving changes..."
            ) : isDirty ? (
              "Unsaved changes"
            ) : (
              <>
                <Check className="size-3.5" />
                <span>All changes saved</span>
              </>
            )}
          </span>
        }
      />

      <main className="mx-auto w-full max-w-[700px] flex-1 space-y-5 px-4 py-8 sm:px-6">
        {/* Profile Photo Card */}
        <section className="rounded-[12px] border border-border bg-card p-5">
          <CloudinaryUploader
            variant="avatar"
            folder="avatars"
            resourceType="image"
            value={user?.image}
            fallbackName={user?.name}
            label="Profile photo"
            hint="JPG, PNG or WebP · Max 2 MB"
            buttonLabel="Change photo"
            accept="image/jpeg,image/png,image/webp"
            acceptTypes={ALLOWED_IMAGE_TYPES}
            maxSizeBytes={MAX_IMAGE_BYTES}
            disabled={isBusy}
            onUploaded={async (secureUrl) => {
              await updateMeMutation.mutateAsync({ image: secureUrl });
            }}
            actions={
              <>
                <Popover open={urlPopoverOpen} onOpenChange={setUrlPopoverOpen}>
                  <PopoverTrigger
                    disabled={isBusy}
                    className="inline-flex h-9 items-center gap-1 rounded-[8px] px-2 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-45"
                    title="Set image URL directly"
                  >
                    <Link2 className="size-3.5" />
                    <span>URL</span>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-72 p-3.5">
                    <form onSubmit={handleApplyImageUrl} className="space-y-2.5">
                      <Label htmlFor="avatar-url" className="text-[12px]">
                        Avatar image URL
                      </Label>
                      <Input
                        id="avatar-url"
                        type="url"
                        placeholder="https://res.cloudinary.com/..."
                        value={customImageUrl}
                        onChange={(e) => setCustomImageUrl(e.target.value)}
                        className="h-8 text-[12px]"
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setUrlPopoverOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={isBusy}>
                          Apply
                        </Button>
                      </div>
                    </form>
                  </PopoverContent>
                </Popover>

                <button
                  type="button"
                  disabled={!user?.image || isBusy}
                  onClick={handleRemovePhoto}
                  className="text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-destructive disabled:pointer-events-none disabled:opacity-40"
                >
                  Remove
                </button>
              </>
            }
          />
        </section>

        {/* Account Details Form Card */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-[12px] border border-border bg-card p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name" className="text-[12.5px]">
                Full name
              </Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Your full name"
                className="h-10 rounded-[9px]"
              />
              {errors.name ? (
                <p className="text-[12px] text-destructive">{errors.name}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12.5px]">Role</Label>
              <div className="flex h-10 items-center gap-2 rounded-[9px] border border-border bg-background px-3 font-mono text-[12px] text-muted-foreground">
                <Lock className="size-3.5 shrink-0" />
                <span>{user?.role || "ADMIN"} · Managed by RBAC</span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[12.5px]">Email address</Label>
            <div className="flex h-10 items-center justify-between gap-2 rounded-[9px] border border-border bg-background px-3">
              <span className="truncate text-[13px] text-muted-foreground">
                {user?.email || ""}
              </span>
              {user?.emailVerified ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-[11px] font-semibold text-success">
                  <Check className="size-3" />
                  Verified
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-bio" className="text-[12.5px]">
              Short bio
            </Label>
            <Textarea
              id="profile-bio"
              rows={3}
              value={bio}
              onChange={(e) => setDraftBio(e.target.value)}
              placeholder="Write a short bio describing your role on Scholarly..."
              className="rounded-[9px]"
            />
            {errors.bio ? (
              <p className="text-[12px] text-destructive">{errors.bio}</p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-5">
            <Button
              type="button"
              variant="outline"
              disabled={!isDirty || isBusy}
              onClick={handleCancel}
              className="h-9 rounded-[8px] px-4"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!isDirty || isBusy}
              className="h-9 rounded-[8px] px-4 font-semibold"
            >
              {updateMeMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>

        {/* Password & Active Sessions Card */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border bg-card p-5">
          <div className="space-y-0.5">
            <p className="text-[13.5px] font-semibold text-foreground">
              Password &amp; active sessions
            </p>
            <p className="text-[12px] text-muted-foreground">
              {sessionsCount !== null
                ? `${sessionsCount} active device${sessionsCount === 1 ? "" : "s"} connected to your account`
                : "Review and revoke devices connected to your account"}
            </p>
          </div>
          <Link
            href={sessionsHref}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
          >
            <span>Manage sessions</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </section>
      </main>
    </>
  );
}

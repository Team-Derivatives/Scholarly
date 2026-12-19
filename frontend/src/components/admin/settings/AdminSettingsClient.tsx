"use client";

import {
  ArrowRight,
  Check,
  Link2,
  Lock,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";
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
import { useUpdateMe, useUploadAvatar } from "@/hooks/admin.hooks";
import { useGetSessions } from "@/hooks/auth.hooks";
import { getInitials } from "@/lib/adminUtils";
import { useAuth } from "@/providers/authProvider";
import { profileUpdateSchema } from "@/validation/admin.validation";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function AdminSettingsClient() {
  const { user } = useAuth();
  const updateMeMutation = useUpdateMe();
  const uploadAvatarMutation = useUploadAvatar();
  const sessionsQuery = useGetSessions();

  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Unsupported file type", {
        description: "Please choose a JPG, PNG, or WebP image.",
      });
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("File too large", {
        description: "Profile photo must be 2 MB or smaller.",
      });
      return;
    }

    uploadAvatarMutation.mutate(file);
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

  const isBusy = updateMeMutation.isPending || uploadAvatarMutation.isPending;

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
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-border bg-card p-5">
          <div className="flex items-center gap-4">
            {user?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt={user.name || "Admin"}
                className="size-16 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-accent font-heading text-[22px] font-bold text-accent-foreground">
                {getInitials(user?.name)}
              </span>
            )}

            <div className="space-y-0.5">
              <p className="text-[14.5px] font-semibold text-foreground">
                Profile photo
              </p>
              <p className="text-[12px] text-muted-foreground">
                JPG, PNG or WebP · Max 2 MB
              </p>

            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 rounded-[8px] px-3.5 text-[12.5px] font-semibold"
            >
              <Upload className="size-3.5" />
              <span>
                {uploadAvatarMutation.isPending
                  ? "Uploading..."
                  : "Change photo"}
              </span>
            </Button>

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
          </div>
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
            href="/admin/sessions"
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

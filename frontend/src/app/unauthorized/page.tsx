import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Access Denied | Scholarly",
  description: "You do not have permission to view this page.",
};

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-[75vh] w-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-destructive/20 bg-card p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="size-6" />
        </div>
        <h1 className="text-xl font-bold text-foreground">
          403 — Access Denied
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You do not have sufficient permissions to view this resource.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button render={<Link href="/" />} nativeButton={false}>
            Return Home
          </Button>
          <Button
            variant="outline"
            render={<Link href="/login" />}
            nativeButton={false}
          >
            Sign In
          </Button>
        </div>
      </div>
    </div>
  );
}

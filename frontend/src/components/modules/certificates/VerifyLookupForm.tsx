"use client";

import { Award, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function VerifyLookupForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setError("Please enter a certificate verification code.");
      return;
    }
    setError("");
    router.push(`/verify/${encodeURIComponent(trimmed)}`);
  };

  return (
    <section className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-primary">
          <Award className="size-5" />
          <p className="font-mono text-xs font-semibold tracking-wider uppercase">
            Certificate Verification
          </p>
        </div>
        <h1 className="mt-2 font-heading text-2xl font-bold text-foreground">
          Verify a Credential
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Enter the unique verification code printed on a Scholarly certificate
          to confirm its authenticity.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="verification-code">Verification code</Label>
            <Input
              id="verification-code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
              className="font-mono text-sm"
            />
            {error ? (
              <p className="text-xs text-destructive">{error}</p>
            ) : null}
          </div>

          <Button type="submit" className="w-full gap-2">
            <Search className="size-4" />
            Verify Certificate
          </Button>
        </form>
      </div>
    </section>
  );
}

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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { UserRole } from "@/types/auth.types";

interface BulkRoleDialogProps {
  open: boolean;
  count: number;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (role: UserRole) => void;
}

export function BulkRoleDialog({
  open,
  count,
  isPending,
  onOpenChange,
  onConfirm,
}: BulkRoleDialogProps) {
  const [role, setRole] = useState<UserRole>("INSTRUCTOR");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle>Change role for {count} user{count === 1 ? "" : "s"}</DialogTitle>
          <DialogDescription>
            Dispatches <span className="font-mono text-[11px]">PATCH /users/:userId/role</span>{" "}
            for each selected account immediately.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5 py-2">
          <Label htmlFor="bulk-role-select">New RBAC role</Label>
          <Select
            value={role}
            onValueChange={(value) => {
              if (value === "ADMIN" || value === "INSTRUCTOR" || value === "STUDENT") {
                setRole(value);
              }
            }}
          >
            <SelectTrigger id="bulk-role-select" className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="STUDENT">Student</SelectItem>
              <SelectItem value="INSTRUCTOR">Instructor</SelectItem>
              <SelectItem value="ADMIN">Admin</SelectItem>
            </SelectContent>
          </Select>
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
            type="button"
            disabled={isPending}
            onClick={() => onConfirm(role)}
          >
            {isPending ? "Updating..." : "Apply Role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

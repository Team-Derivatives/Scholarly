"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useIssueRefund } from "@/hooks/admin.hooks";
import { formatCurrency, formatShortOrderId } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { AdminOrder } from "@/types/admin.types";
import { refundFormSchema } from "@/validation/admin.validation";

interface IssueRefundPopoverProps {
  order: AdminOrder;
  variant?: "default" | "review";
}

export function IssueRefundPopover({
  order,
  variant = "default",
}: IssueRefundPopoverProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(Number(order.totalAmount || 0)));
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const refundMutation = useIssueRefund();
  const payment =
    order.payments?.find((p) => p.status === "SUCCESS") ?? order.payments?.[0];
  const orderLabel = formatShortOrderId(order.id, order.orderCode);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payment?.id) {
      setErrors({ form: "No payment ID is attached to this order." });
      return;
    }

    const parsed = refundFormSchema.safeParse({ amount, reason });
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
    refundMutation.mutate(
      {
        paymentId: payment.id,
        payload: {
          amount: parsed.data.amount,
          reason: parsed.data.reason,
        },
      },
      {
        onSuccess: () => {
          setOpen(false);
          setReason("");
        },
      },
    );
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setAmount(String(Number(order.totalAmount || 0)));
          setErrors({});
        }
      }}
    >
      <PopoverTrigger
        disabled={!payment?.id}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "inline-flex h-[28px] items-center rounded-[7px] border px-2.5 text-[11.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45",
          variant === "review"
            ? "border-warning/35 bg-warning/10 text-warning hover:bg-warning/20"
            : "border-border bg-card text-foreground hover:bg-muted",
        )}
      >
        {variant === "review" ? "Review refund" : "Issue refund"}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        onClick={(e) => e.stopPropagation()}
        className="w-[310px] rounded-[12px] p-4"
      >
        <form onSubmit={handleConfirm} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="font-heading text-[13px] font-bold text-foreground">
              Issue Refund · <span className="font-mono">{orderLabel}</span>
            </p>
            <span className="font-mono text-[12px] font-bold text-destructive tabular-nums">
              {formatCurrency(order.totalAmount, { currency: "BDT", decimals: 2 })}
            </span>
          </div>

          <div className="space-y-1">
            <Label htmlFor={`amt-${order.id}`} className="text-[11.5px]">
              Refund amount (BDT)
            </Label>
            <Input
              id={`amt-${order.id}`}
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-8 text-[12.5px]"
            />
            {errors.amount ? (
              <p className="text-[11px] text-destructive">{errors.amount}</p>
            ) : null}
          </div>

          <div className="space-y-1">
            <Label htmlFor={`rsn-${order.id}`} className="text-[11.5px]">
              Reason
            </Label>
            <Input
              id={`rsn-${order.id}`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Duplicate course purchase"
              className="h-8 text-[12.5px]"
            />
            {errors.reason ? (
              <p className="text-[11px] text-destructive">{errors.reason}</p>
            ) : null}
          </div>

          {errors.form ? (
            <p className="text-[11px] text-destructive">{errors.form}</p>
          ) : null}

          <p className="text-[11px] text-muted-foreground">
            Cancels enrollment &amp; sets order to REFUNDED.
          </p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              disabled={refundMutation.isPending}
            >
              {refundMutation.isPending ? "Refunding..." : "Confirm Refund"}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}

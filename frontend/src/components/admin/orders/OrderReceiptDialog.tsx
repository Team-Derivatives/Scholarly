"use client";

import { Receipt } from "lucide-react";
import { AdminErrorState } from "@/components/admin/AdminStateViews";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminApiError, useOrderDetails } from "@/hooks/admin.hooks";
import {
  formatCurrency,
  formatDateShort,
  formatShortOrderId,
} from "@/lib/adminUtils";

interface OrderReceiptDialogProps {
  orderId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function OrderReceiptDialog({
  orderId,
  onOpenChange,
}: OrderReceiptDialogProps) {
  const query = useOrderDetails(orderId);
  const order = query.data?.data;

  return (
    <Dialog open={Boolean(orderId)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Receipt className="size-4 text-primary" />
            <DialogTitle>
              Order Receipt{" "}
              {order ? formatShortOrderId(order.id, order.orderCode) : ""}
            </DialogTitle>
          </div>
          <DialogDescription className="font-mono text-[11px]">
            GET /orders/{orderId ? orderId.slice(0, 8) : ""}
          </DialogDescription>
        </DialogHeader>

        {query.isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-14 w-full rounded-[10px]" />
            <Skeleton className="h-24 w-full rounded-[10px]" />
          </div>
        ) : query.isError ? (
          <AdminErrorState
            title="Unable to load receipt"
            message={getAdminApiError(
              query.error,
              "Could not retrieve order details.",
            )}
            endpoint="GET /api/v1/orders/:orderId"
            onRetry={() => query.refetch()}
          />
        ) : order ? (
          <div className="space-y-4 text-[13px]">
            <div className="grid grid-cols-2 gap-3 rounded-[10px] border border-border bg-muted/40 p-3.5">
              <div>
                <p className="text-[11px] text-muted-foreground">Student</p>
                <p className="font-semibold text-foreground">
                  {order.student?.name || "—"}
                </p>
                <p className="truncate text-[11.5px] text-muted-foreground">
                  {order.student?.email || ""}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-muted-foreground">Order Date</p>
                <p className="font-medium text-foreground">
                  {formatDateShort(order.createdAt)}
                </p>
                <p className="mt-0.5 font-mono text-[11px] font-semibold text-primary">
                  {order.status}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Line Items
              </p>
              <div className="divide-y divide-border overflow-hidden rounded-[10px] border border-border">
                {(order.items ?? []).length === 0 ? (
                  <p className="px-3.5 py-3 text-[12px] text-muted-foreground">
                    No line items returned.
                  </p>
                ) : (
                  (order.items ?? []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <span className="truncate font-medium text-foreground">
                        {item.course?.title || item.courseId}
                      </span>
                      <span className="shrink-0 font-mono text-[12.5px] font-semibold text-foreground tabular-nums">
                        {formatCurrency(item.price, { decimals: 2 })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {order.payments && order.payments.length > 0 ? (
              <div className="space-y-1.5 rounded-[10px] border border-border bg-card p-3.5 text-[12px]">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Gateway</span>
                  <span className="font-medium text-foreground">
                    {order.payments[0].gateway || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Transaction ID</span>
                  <span className="font-mono text-foreground">
                    {order.payments[0].transactionId || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Status</span>
                  <span className="font-mono font-semibold text-foreground">
                    {order.payments[0].status}
                  </span>
                </div>
              </div>
            ) : null}

            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="font-semibold text-foreground">Total</span>
              <span className="font-heading text-[18px] font-bold text-foreground tabular-nums">
                {formatCurrency(order.totalAmount, { decimals: 2 })}
              </span>
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

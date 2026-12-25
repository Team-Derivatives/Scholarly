"use client";

import { Check, ChevronDown, CreditCard, Receipt } from "lucide-react";
import { useState } from "react";
import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/AdminStateViews";
import { OrderReceiptDialog } from "@/components/admin/orders/OrderReceiptDialog";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getAdminApiError, useMyOrders } from "@/hooks/admin.hooks";
import {
  formatCurrency,
  formatDateShort,
  formatShortOrderId,
} from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/admin.types";

const STATUS_OPTIONS: Array<"ALL" | OrderStatus> = [
  "ALL",
  "PAID",
  "PENDING",
  "REFUNDED",
  "FAILED",
  "CANCELLED",
];

function getOrderStatusClass(status: string): string {
  const upper = status.toUpperCase();
  if (upper === "PAID" || upper === "SUCCESS") {
    return "bg-success/12 text-success";
  }
  if (upper === "PENDING") {
    return "bg-warning/12 text-warning";
  }
  if (upper === "REFUNDED") {
    return "bg-destructive/12 text-destructive";
  }
  return "bg-muted text-muted-foreground";
}

function formatStatusLabel(status: string): string {
  return status[0] + status.slice(1).toLowerCase();
}

export function StudentOrdersClient() {
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);

  const ordersQuery = useMyOrders({
    status: statusFilter === "ALL" ? undefined : statusFilter,
    page,
    limit,
  });

  const orders = Array.isArray(ordersQuery.data?.data)
    ? ordersQuery.data.data
    : [];
  const meta = ordersQuery.data?.meta;
  const total = meta?.total ?? orders.length;
  const totalPages = meta?.totalPages ?? Math.max(1, Math.ceil(total / limit));

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background">
      <DashboardHeader
        title="Orders & Payments"
        badge={`${total} order${total === 1 ? "" : "s"}`}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5 sm:px-6">
        <DropdownMenu>
          <DropdownMenuTrigger className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] border border-border bg-background px-[11px] text-[12px] font-medium text-foreground transition-colors hover:bg-muted">
            <span>
              Status:{" "}
              {statusFilter === "ALL" ? "All" : formatStatusLabel(statusFilter)}
            </span>
            <ChevronDown className="size-3 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-36">
            {STATUS_OPTIONS.map((s) => (
              <DropdownMenuItem
                key={s}
                onClick={() => {
                  setStatusFilter(s);
                  setPage(1);
                }}
              >
                <span className="flex-1">
                  {s === "ALL" ? "All statuses" : formatStatusLabel(s)}
                </span>
                {statusFilter === s ? (
                  <Check className="size-3.5 text-primary" />
                ) : null}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {statusFilter !== "ALL" ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setStatusFilter("ALL");
              setPage(1);
            }}
          >
            Reset filter
          </Button>
        ) : null}
      </div>

      <div className="flex-1 overflow-x-auto">
        {ordersQuery.isLoading ? (
          <AdminTableSkeleton rows={6} columns={7} />
        ) : ordersQuery.isError ? (
          <div className="p-6">
            <AdminErrorState
              title="Could not load orders"
              message={getAdminApiError(
                ordersQuery.error,
                "Failed to fetch your order history.",
              )}
              endpoint="GET /api/v1/orders/my"
              onRetry={() => ordersQuery.refetch()}
            />
          </div>
        ) : orders.length === 0 ? (
          <AdminEmptyState
            icon={<CreditCard className="size-5" />}
            title={
              statusFilter === "ALL"
                ? "No orders yet"
                : `No ${formatStatusLabel(statusFilter).toLowerCase()} orders`
            }
            description="Your course purchases and payment receipts will appear here."
          />
        ) : (
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="h-[40px] border-b border-border bg-background/50 text-[12px] font-medium text-muted-foreground">
                <th className="w-[125px] pl-6 pr-2">Order ID</th>
                <th className="px-2">Course</th>
                <th className="w-[120px] px-2">Gateway</th>
                <th className="w-[115px] px-2">Amount</th>
                <th className="w-[155px] px-2">Status</th>
                <th className="w-[120px] px-2">Date</th>
                <th className="w-[110px] pl-2 pr-6 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[13px]">
              {orders.map((order) => {
                const primaryCourse = order.items?.[0]?.course?.title || "—";
                const extraItems = (order.items?.length ?? 0) - 1;
                const primaryPayment =
                  order.payments?.find((p) => p.status === "SUCCESS") ??
                  order.payments?.[0];
                const refund = primaryPayment?.refunds?.find(
                  (r) => r.status === "SUCCESS" || r.status === "PENDING",
                );

                return (
                  <tr
                    key={order.id}
                    className="h-[60px] transition-colors hover:bg-muted/35"
                  >
                    <td className="pl-6 pr-2 font-mono text-[12px] font-semibold text-foreground">
                      {formatShortOrderId(order.id, order.orderCode)}
                    </td>
                    <td className="px-2 font-medium text-foreground">
                      <span className="block truncate">
                        {primaryCourse}
                        {extraItems > 0 ? ` (+${extraItems})` : ""}
                      </span>
                    </td>
                    <td className="px-2 text-muted-foreground">
                      {primaryPayment?.gateway || "—"}
                    </td>
                    <td className="px-2 font-mono text-[12.5px] font-semibold text-foreground tabular-nums">
                      {formatCurrency(order.totalAmount, {
                        currency: "BDT",
                        decimals: 2,
                      })}
                    </td>
                    <td className="px-2">
                      <span
                        className={cn(
                          "inline-flex rounded-[6px] px-2.5 py-0.5 text-[11.5px] font-semibold",
                          getOrderStatusClass(order.status),
                        )}
                      >
                        {formatStatusLabel(order.status)}
                      </span>
                      {refund ? (
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          Refunded{" "}
                          {formatCurrency(refund.amount, {
                            currency: "BDT",
                            decimals: 2,
                          })}
                          {refund.reason ? ` · ${refund.reason}` : ""}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-2 text-[12.5px] text-muted-foreground tabular-nums">
                      {formatDateShort(order.createdAt)}
                    </td>
                    <td className="pl-2 pr-6 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-[28px] gap-1.5 rounded-[7px] px-2.5 text-[12px]"
                        onClick={() => setReceiptOrderId(order.id)}
                      >
                        <Receipt className="size-3.5" />
                        <span>Receipt</span>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <AdminPagination
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
        itemLabel="orders"
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next);
          setPage(1);
        }}
      />

      <OrderReceiptDialog
        orderId={receiptOrderId}
        onOpenChange={(open) => {
          if (!open) setReceiptOrderId(null);
        }}
      />
    </div>
  );
}

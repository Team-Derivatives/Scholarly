"use client";

import {
  Check,
  ChevronDown,
  CreditCard,
  Download,
  Receipt,
  Search,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DashboardHeader } from "@/components/layouts/dashboard";
import { AdminPagination } from "@/components/admin/AdminPagination";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/AdminStateViews";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  getAdminApiError,
  useAdminOrders,
  useAdminRefunds,
} from "@/hooks/admin.hooks";
import {
  downloadCsv,
  formatCurrency,
  formatDateShort,
  formatShortOrderId,
  useDebouncedValue,
} from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { AdminOrder, AdminRefund, OrderStatus } from "@/types/admin.types";
import { IssueRefundPopover } from "./IssueRefundPopover";
import { OrderReceiptDialog } from "./OrderReceiptDialog";

const STATUS_OPTIONS: Array<"ALL" | OrderStatus> = [
  "ALL",
  "PAID",
  "PENDING",
  "REFUNDED",
  "FAILED",
  "CANCELLED",
];

const GATEWAY_OPTIONS = [
  "ALL",
  "SSLCommerz",
  "bKash",
  "Stripe",
  "Nagad",
] as const;

function canRefundOrder(order: AdminOrder): boolean {
  return (
    order.status === "PAID" &&
    Boolean(order.payments?.some((p) => p.status === "SUCCESS"))
  );
}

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

export function AdminOrdersClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchInput, setSearchInput] = useState(
    () => searchParams.get("search") ?? "",
  );
  const debouncedSearch = useDebouncedValue(searchInput, 300);
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>(() => {
    const raw = searchParams.get("status");
    return raw && STATUS_OPTIONS.includes(raw as OrderStatus)
      ? (raw as OrderStatus)
      : "ALL";
  });
  const [gatewayFilter, setGatewayFilter] = useState<string>(
    () => searchParams.get("gateway") || "ALL",
  );
  const [refundsOnly, setRefundsOnly] = useState(
    () => searchParams.get("refunds") === "true",
  );
  const [page, setPage] = useState(() => {
    const parsed = Number(searchParams.get("page"));
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  });
  const [limit, setLimit] = useState(() => {
    const parsed = Number(searchParams.get("limit"));
    return [10, 20, 50].includes(parsed) ? parsed : 10;
  });

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (gatewayFilter !== "ALL") params.set("gateway", gatewayFilter);
    if (refundsOnly) params.set("refunds", "true");
    if (page > 1) params.set("page", String(page));
    if (limit !== 10) params.set("limit", String(limit));
    const qs = params.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (qs !== current) {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [
    debouncedSearch,
    statusFilter,
    gatewayFilter,
    refundsOnly,
    page,
    limit,
    pathname,
    router,
  ]);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);

  const ordersQuery = useAdminOrders(
    {
      status: statusFilter === "ALL" ? undefined : statusFilter,
      gateway: gatewayFilter === "ALL" ? undefined : gatewayFilter,
      search: debouncedSearch || undefined,
      page,
      limit,
    },
    !refundsOnly,
  );

  const refundsQuery = useAdminRefunds(
    {
      page,
      limit,
    },
    refundsOnly,
  );

  const orders: AdminOrder[] = useMemo(
    () => (Array.isArray(ordersQuery.data?.data) ? ordersQuery.data.data : []),
    [ordersQuery.data],
  );

  const refunds: AdminRefund[] = useMemo(
    () =>
      Array.isArray(refundsQuery.data?.data) ? refundsQuery.data.data : [],
    [refundsQuery.data],
  );

  const activeQuery = refundsOnly ? refundsQuery : ordersQuery;
  const meta = activeQuery.data?.meta;
  const total = meta?.total ?? (refundsOnly ? refunds.length : orders.length);
  const totalPages = meta?.totalPages ?? Math.max(1, Math.ceil(total / limit));

  const summary = useMemo(() => {
    if (refundsOnly) {
      const refundedSum = refunds.reduce(
        (acc, r) => acc + Number(r.amount || 0),
        0,
      );
      const pending = refunds.filter((r) => r.status === "PENDING").length;
      return { gmv: refundedSum, refunded: refundedSum, pending };
    }
    const gmv = orders.reduce((acc, o) => acc + Number(o.totalAmount || 0), 0);
    const refunded = orders
      .filter((o) => o.status === "REFUNDED")
      .reduce((acc, o) => acc + Number(o.totalAmount || 0), 0);
    const pending = orders.filter((o) => o.status === "PENDING").length;
    return { gmv, refunded, pending };
  }, [orders, refunds, refundsOnly]);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;

  const handleExportCsv = () => {
    if (refundsOnly) {
      downloadCsv(
        "scholarly-admin-refunds.csv",
        ["Refund ID", "Payment ID", "Amount", "Reason", "Status", "Refunded At"],
        refunds.map((r) => [
          r.id,
          r.paymentId,
          r.amount,
          r.reason || "",
          r.status || "",
          r.refundedAt || r.createdAt || "",
        ]),
      );
      return;
    }

    downloadCsv(
      "scholarly-admin-orders.csv",
      ["Order ID", "Student", "Course", "Gateway", "Amount", "Status", "Date"],
      orders.map((o) => [
        formatShortOrderId(o.id, o.orderCode),
        o.student?.name || "",
        o.items?.[0]?.course?.title || "",
        o.payments?.[0]?.gateway || "",
        o.totalAmount,
        o.status,
        o.createdAt || "",
      ]),
    );
  };

  return (
    <>
      <DashboardHeader
        title="Orders & Refunds"
        badge={refundsOnly ? `${total} refunds` : `${total} orders`}
        actions={
          <>
            <div className="relative w-full sm:w-[270px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Search order ID, student, or course..."
                className="h-[38px] rounded-[9px] bg-background pl-9 text-[13px]"
              />
            </div>

            {selectedOrder && canRefundOrder(selectedOrder) ? (
              <IssueRefundPopover order={selectedOrder} />
            ) : (
              <Button
                type="button"
                disabled
                className="h-[36px] rounded-[9px] px-3.5 text-[13px] font-semibold"
              >
                Issue refund
              </Button>
            )}
          </>
        }
      />

      {/* Filter & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={refundsOnly}
              className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] border border-border bg-background px-[11px] text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
            >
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

          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={refundsOnly}
              className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] border border-border bg-background px-[11px] text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
            >
              <span>
                Gateway: {gatewayFilter === "ALL" ? "All" : gatewayFilter}
              </span>
              <ChevronDown className="size-3 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-36">
              {GATEWAY_OPTIONS.map((g) => (
                <DropdownMenuItem
                  key={g}
                  onClick={() => {
                    setGatewayFilter(g);
                    setPage(1);
                  }}
                >
                  <span className="flex-1">
                    {g === "ALL" ? "All gateways" : g}
                  </span>
                  {gatewayFilter === g ? (
                    <Check className="size-3.5 text-primary" />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            onClick={() => {
              setRefundsOnly((prev) => !prev);
              setSelectedOrderId(null);
              setPage(1);
            }}
            className={cn(
              "inline-flex h-[29px] items-center rounded-[7px] border px-[11px] text-[12px] font-medium transition-colors",
              refundsOnly
                ? "border-primary/40 bg-muted text-primary"
                : "border-border bg-background text-foreground hover:bg-muted",
            )}
          >
            Refunds only
          </button>

          <div className="mx-1 hidden h-[18px] w-px bg-border sm:block" />

          <button
            type="button"
            disabled={!selectedOrderId || refundsOnly}
            onClick={() => {
              if (selectedOrderId) setReceiptOrderId(selectedOrderId);
            }}
            className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
          >
            <Receipt className="size-[13px] text-muted-foreground" />
            <span>View receipt</span>
          </button>

          <button
            type="button"
            disabled={refundsOnly ? refunds.length === 0 : orders.length === 0}
            onClick={handleExportCsv}
            className="inline-flex h-[29px] items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
          >
            <Download className="size-[13px] text-muted-foreground" />
            <span>Export CSV</span>
          </button>
        </div>

        <p className="text-[12px] text-muted-foreground tabular-nums">
          {formatCurrency(summary.gmv, { currency: "BDT" })}{" "}
          {refundsOnly ? "total" : "GMV"} ·{" "}
          {formatCurrency(summary.refunded, { currency: "BDT" })} refunded ·{" "}
          {summary.pending} pending
        </p>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-x-auto">
        {activeQuery.isLoading ? (
          <AdminTableSkeleton rows={8} columns={8} />
        ) : activeQuery.isError ? (
          <div className="p-6">
            <AdminErrorState
              title={
                refundsOnly
                  ? "Refunds endpoint unavailable"
                  : "Orders endpoint unavailable"
              }
              message={getAdminApiError(
                activeQuery.error,
                refundsOnly
                  ? "Could not load refunds from GET /api/v1/refunds."
                  : "Could not load orders from GET /api/v1/orders.",
              )}
              endpoint={
                refundsOnly ? "GET /api/v1/refunds" : "GET /api/v1/orders"
              }
              onRetry={() => activeQuery.refetch()}
            />
          </div>
        ) : refundsOnly ? (
          refunds.length === 0 ? (
            <AdminEmptyState
              icon={<CreditCard className="size-5" />}
              title="No refunds found"
              description="Issued refunds will appear in this ledger once processed."
            />
          ) : (
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="h-[40px] border-b border-border bg-background/50 text-[12px] font-medium text-muted-foreground">
                  <th className="pl-6 pr-2">Refund ID</th>
                  <th className="px-2">Student</th>
                  <th className="px-2">Reason</th>
                  <th className="px-2">Gateway</th>
                  <th className="px-2">Amount</th>
                  <th className="px-2">Status</th>
                  <th className="pl-2 pr-6">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[13px]">
                {refunds.map((ref) => (
                  <tr
                    key={ref.id}
                    className="h-[60px] transition-colors hover:bg-muted/35"
                  >
                    <td className="pl-6 pr-2 font-mono text-[12px] font-semibold text-foreground">
                      #{ref.id.slice(0, 8).toUpperCase()}
                    </td>
                    <td className="px-2 font-medium text-foreground">
                      {ref.payment?.order?.student?.name || "—"}
                    </td>
                    <td className="max-w-[260px] truncate px-2 text-muted-foreground">
                      {ref.reason || "—"}
                    </td>
                    <td className="px-2 text-muted-foreground">
                      {ref.payment?.gateway || "—"}
                    </td>
                    <td className="px-2 font-mono text-[12.5px] font-semibold text-foreground tabular-nums">
                      {formatCurrency(ref.amount, { currency: "BDT", decimals: 2 })}
                    </td>
                    <td className="px-2">
                      <span
                        className={cn(
                          "inline-flex rounded-[6px] px-2.5 py-0.5 text-[11.5px] font-semibold",
                          getOrderStatusClass(ref.status || "REFUNDED"),
                        )}
                      >
                        {formatStatusLabel(ref.status || "REFUNDED")}
                      </span>
                    </td>
                    <td className="pl-2 pr-6 text-[12.5px] text-muted-foreground tabular-nums">
                      {formatDateShort(ref.refundedAt || ref.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : orders.length === 0 ? (
          <AdminEmptyState
            icon={<CreditCard className="size-5" />}
            title="No orders match your filters"
            description="Try clearing search, status, or gateway filters."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchInput("");
                  setStatusFilter("ALL");
                  setGatewayFilter("ALL");
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead>
              <tr className="h-[40px] border-b border-border bg-background/50 text-[12px] font-medium text-muted-foreground">
                <th className="w-[125px] pl-6 pr-2">Order ID</th>
                <th className="w-[165px] px-2">Student</th>
                <th className="px-2">Course</th>
                <th className="w-[115px] px-2">Gateway</th>
                <th className="w-[95px] px-2">Amount</th>
                <th className="w-[110px] px-2">Status</th>
                <th className="w-[160px] px-2">Refund Control</th>
                <th className="w-[120px] pl-2 pr-6">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[13px]">
              {orders.map((order) => {
                const isSelected = selectedOrderId === order.id;
                const primaryCourse =
                  order.items?.[0]?.course?.title || "—";
                const extraItems = (order.items?.length ?? 0) - 1;
                const gateway = order.payments?.[0]?.gateway || "—";

                return (
                  <tr
                    key={order.id}
                    onClick={() =>
                      setSelectedOrderId((prev) =>
                        prev === order.id ? null : order.id,
                      )
                    }
                    className={cn(
                      "h-[60px] cursor-pointer transition-colors",
                      isSelected ? "bg-muted/80" : "hover:bg-muted/35",
                    )}
                  >
                    <td className="pl-6 pr-2 font-mono text-[12px] font-semibold text-foreground">
                      {formatShortOrderId(order.id, order.orderCode)}
                    </td>

                    <td className="px-2 font-semibold text-foreground">
                      <span className="block truncate">
                        {order.student?.name || "—"}
                      </span>
                    </td>

                    <td className="px-2 text-muted-foreground">
                      <span className="block truncate">
                        {primaryCourse}
                        {extraItems > 0 ? ` (+${extraItems})` : ""}
                      </span>
                    </td>

                    <td className="px-2 text-muted-foreground">{gateway}</td>

                    <td className="px-2 font-mono text-[12.5px] font-semibold text-foreground tabular-nums">
                      {formatCurrency(order.totalAmount, { currency: "BDT", decimals: 2 })}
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
                    </td>

                    <td className="px-2">
                      {order.status === "REFUNDED" ? (
                        <span className="text-[12px] text-muted-foreground">
                          Enrollment cancelled
                        </span>
                      ) : canRefundOrder(order) ? (
                        <IssueRefundPopover order={order} />
                      ) : (
                        <span className="text-[12px] text-muted-foreground">
                          —
                        </span>
                      )}
                    </td>

                    <td className="pl-2 pr-6 text-[12.5px] text-muted-foreground tabular-nums">
                      {formatDateShort(order.createdAt)}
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
        itemLabel={refundsOnly ? "refunds" : "orders"}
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
    </>
  );
}

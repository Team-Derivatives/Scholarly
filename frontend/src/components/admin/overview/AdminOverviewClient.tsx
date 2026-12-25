"use client";

import { format, subDays } from "date-fns";
import { ArrowRight, ChevronDown, Download, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardHeader } from "@/components/layouts/dashboard";
import {
  AdminEmptyState,
  AdminErrorState,
} from "@/components/admin/AdminStateViews";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAdminApiError,
  useAdminAnalytics,
  useAdminNotifications,
} from "@/hooks/admin.hooks";
import {
  downloadCsv,
  formatCurrency,
  formatRelativeTime,
} from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type { AdminActivityItem } from "@/types/admin.types";
import { AiEvaluationsDrawer } from "./AiEvaluationsDrawer";
import { RevenueRefundsChart } from "./RevenueRefundsChart";

type RangeKey = "7d" | "30d" | "90d" | "365d";

const RANGE_OPTIONS: Array<{ key: RangeKey; label: string; days: number }> = [
  { key: "7d", label: "Last 7 days", days: 7 },
  { key: "30d", label: "Last 30 days", days: 30 },
  { key: "90d", label: "Last 90 days", days: 90 },
  { key: "365d", label: "This year", days: 365 },
];

function getActivityDotClass(type?: string | null): string {
  const upper = (type || "").toUpperCase();
  if (upper.includes("REFUND") || upper.includes("PAYMENT") || upper.includes("ERROR")) {
    return "bg-destructive";
  }
  if (upper.includes("COURSE") || upper.includes("USER") || upper.includes("GRADE")) {
    return "bg-success";
  }
  return "bg-primary";
}

export function AdminOverviewClient() {
  const [rangeKey, setRangeKey] = useState<RangeKey>("30d");
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);

  const selectedRange =
    RANGE_OPTIONS.find((r) => r.key === rangeKey) ?? RANGE_OPTIONS[1];

  const dateParams = useMemo(() => {
    const end = new Date();
    const start = subDays(end, selectedRange.days);
    return {
      from: start.toISOString(),
      to: end.toISOString(),
      displayLabel: `${format(start, "MMM d")} – ${format(end, "MMM d, yyyy")}`,
    };
  }, [selectedRange.days]);

  const analyticsQuery = useAdminAnalytics({
    from: dateParams.from,
    to: dateParams.to,
  });
  const notificationsQuery = useAdminNotifications({ page: 1, limit: 5 });

  const analytics = analyticsQuery.data?.data;

  const activityItems: AdminActivityItem[] = useMemo(() => {
    if (analytics?.recentActivity && analytics.recentActivity.length > 0) {
      return analytics.recentActivity;
    }
    const rawNotifs = notificationsQuery.data?.data;
    const notifs = Array.isArray(rawNotifs)
      ? rawNotifs
      : rawNotifs?.notifications ?? [];
    return notifs.map((n) => ({
      id: n.id,
      title: n.title,
      description: n.message || "",
      endpoint: n.type ? `${n.type} event` : null,
      type: n.type,
      createdAt: n.createdAt,
    }));
  }, [analytics?.recentActivity, notificationsQuery.data]);

  const handleExportCsv = () => {
    const rows: Array<Array<string | number>> = [
      ["Total GMV", analytics?.totalGmv ?? 0],
      ["Net Revenue", analytics?.netRevenue ?? 0],
      ["Refunds", analytics?.totalRefunds ?? 0],
      ["Pending Refunds Count", analytics?.pendingRefundsCount ?? 0],
      ["Active Users", analytics?.activeUsers ?? 0],
      ["Published Courses", analytics?.publishedCourses ?? 0],
      ["Draft Courses", analytics?.draftCourses ?? 0],
      ["Archived Courses", analytics?.archivedCourses ?? 0],
    ];
    for (const point of analytics?.monthlyTrend ?? []) {
      rows.push([
        `Trend ${point.month} Net Revenue`,
        point.netRevenue,
      ]);
      rows.push([`Trend ${point.month} Refunds`, point.refunds]);
    }
    downloadCsv(
      `scholarly-admin-overview-${rangeKey}.csv`,
      ["Metric", "Value"],
      rows,
    );
  };

  const gmvDelta =
    analytics?.gmvChangePercent !== undefined
      ? `${analytics.gmvChangePercent >= 0 ? "+" : ""}${analytics.gmvChangePercent}% vs last mo`
      : null;

  const netDelta =
    analytics?.netRevenueChangePercent !== undefined
      ? `${analytics.netRevenueChangePercent >= 0 ? "+" : ""}${analytics.netRevenueChangePercent}% vs last mo`
      : null;

  const kpis = [
    {
      label: "Total GMV",
      value: formatCurrency(analytics?.totalGmv, { currency: "BDT" }),
      sub: gmvDelta || "Gross merchandise value",
      subClass: "text-success",
    },
    {
      label: "Net Revenue",
      value: formatCurrency(analytics?.netRevenue, { currency: "BDT" }),
      sub: netDelta || "After issued refunds",
      subClass: "text-success",
    },
    {
      label: "Refunds",
      value: formatCurrency(analytics?.totalRefunds, { currency: "BDT" }),
      sub: `${analytics?.refundRate ?? 0}% · ${analytics?.pendingRefundsCount ?? 0} pending`,
      subClass: "text-warning",
    },
    {
      label: "Active Users",
      value: Number(analytics?.activeUsers ?? 0).toLocaleString(),
      sub:
        analytics?.newUsersThisMonth !== undefined
          ? `+${analytics.newUsersThisMonth} this month`
          : "Across all roles",
      subClass: "text-primary",
    },
    {
      label: "Courses",
      value: `${analytics?.publishedCourses ?? 0} / ${analytics?.totalCourses ?? 0}`,
      sub: `${analytics?.draftCourses ?? 0} draft · ${analytics?.archivedCourses ?? 0} archived`,
      subClass: "text-muted-foreground",
    },
  ];

  return (
    <>
      <DashboardHeader
        title="Overview"
        badge={selectedRange.label}
        actions={
          <>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex h-[38px] items-center gap-2 rounded-[9px] border border-border bg-background px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted">
                <span>{dateParams.displayLabel}</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {RANGE_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.key}
                    onClick={() => setRangeKey(opt.key)}
                    className={cn(
                      opt.key === rangeKey && "bg-muted font-semibold",
                    )}
                  >
                    {opt.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              type="button"
              variant="outline"
              disabled={!analytics}
              onClick={handleExportCsv}
              className="h-[38px] rounded-[9px] bg-card px-3.5 text-[12.5px] font-medium"
            >
              <Download className="size-3.5" />
              <span>Export</span>
            </Button>
          </>
        }
      />

      <main className="flex-1 space-y-[18px] px-4 py-5 sm:px-7 sm:py-6">
        {analyticsQuery.isError ? (
          <AdminErrorState
            title="Admin analytics endpoint unavailable"
            message={getAdminApiError(
              analyticsQuery.error,
              "Could not retrieve platform metrics from GET /analytics/admin.",
            )}
            endpoint="GET /api/v1/analytics/admin"
            onRetry={() => analyticsQuery.refetch()}
          />
        ) : (
          <>
            {/* 5-card KPI Strip */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {analyticsQuery.isLoading
                ? Array.from({ length: 5 }).map((_, idx) => (
                    <Skeleton
                      key={idx}
                      className="h-[104px] w-full rounded-[12px]"
                    />
                  ))
                : kpis.map((kpi) => (
                    <div
                      key={kpi.label}
                      className="flex flex-col gap-2 rounded-[12px] border border-border bg-card p-[18px]"
                    >
                      <p className="text-[12.5px] font-medium text-muted-foreground">
                        {kpi.label}
                      </p>
                      <p className="font-heading text-[24px] font-bold leading-none tracking-[-0.02em] text-foreground tabular-nums">
                        {kpi.value}
                      </p>
                      <p
                        className={cn(
                          "text-[11.5px] font-medium tabular-nums",
                          kpi.subClass,
                        )}
                      >
                        {kpi.sub}
                      </p>
                    </div>
                  ))}
            </section>

            {/* Middle Grid: Revenue Chart + Moderation Queue */}
            <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_424px]">
              <div className="flex flex-col gap-4 rounded-[12px] border border-border bg-card p-[22px]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <h2 className="font-heading text-[15.5px] font-semibold text-foreground">
                      Revenue &amp; Refunds Trend
                    </h2>
                    <p className="text-[12px] text-muted-foreground">
                      Monthly GMV net revenue vs issued refunds (BDT)
                    </p>
                  </div>
                  <div className="flex items-center gap-3.5 text-[11.5px] font-medium text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-primary" />
                      Net Revenue
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-warning" />
                      Refunds
                    </span>
                  </div>
                </div>

                {analyticsQuery.isLoading ? (
                  <Skeleton className="h-[220px] w-full rounded-[10px]" />
                ) : (
                  <RevenueRefundsChart data={analytics?.monthlyTrend ?? []} />
                )}
              </div>

              <div className="flex flex-col rounded-[12px] border border-border bg-card p-[22px]">
                <h2 className="font-heading text-[15.5px] font-semibold text-foreground">
                  Moderation Queue
                </h2>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  Items waiting on admin action right now
                </p>

                <div className="mt-3 flex flex-1 flex-col divide-y divide-border">
                  {/* Pending Refunds */}
                  <div className="flex items-center justify-between gap-3 py-[18px]">
                    <div className="flex items-center gap-[10px]">
                      <span className="size-2 shrink-0 rounded-full bg-warning" />
                      <div>
                        <p className="text-[13.5px] font-semibold text-foreground">
                          Pending Refunds
                        </p>
                        <p className="text-[12px] text-muted-foreground">
                          {analytics?.pendingRefundsCount ?? 0} requests ·{" "}
                          {formatCurrency(analytics?.pendingRefundsAmount, {
                            currency: "BDT",
                          })}
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/admin/orders?refunds=true"
                      className="inline-flex shrink-0 items-center gap-1 rounded-[8px] border border-border bg-muted px-3 py-1.5 text-[12px] font-medium text-primary transition-colors hover:bg-accent/40"
                    >
                      <span>Review</span>
                      <ArrowRight className="size-3" />
                    </Link>
                  </div>

                  {/* Draft Courses */}
                  <div className="flex items-center justify-between gap-3 py-[18px]">
                    <div className="flex items-center gap-[10px]">
                      <span className="size-2 shrink-0 rounded-full bg-primary" />
                      <div>
                        <p className="text-[13.5px] font-semibold text-foreground">
                          Draft Courses
                        </p>
                        <p className="text-[12px] text-muted-foreground">
                          {analytics?.draftCourses ?? 0} awaiting publish
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/admin/courses?status=DRAFT"
                      className="inline-flex shrink-0 items-center gap-1 rounded-[8px] border border-border bg-muted px-3 py-1.5 text-[12px] font-medium text-primary transition-colors hover:bg-accent/40"
                    >
                      <span>Moderate</span>
                      <ArrowRight className="size-3" />
                    </Link>
                  </div>

                  {/* AI Evaluations */}
                  <div className="flex items-center justify-between gap-3 py-[18px]">
                    <div className="flex items-center gap-[10px]">
                      <span className="size-2 shrink-0 rounded-full bg-sky-500" />
                      <div>
                        <p className="text-[13.5px] font-semibold text-foreground">
                          AI Evaluations
                        </p>
                        <p className="text-[12px] text-muted-foreground">
                          {analytics?.pendingAiEvaluations ?? 0} pending review
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAiDrawerOpen(true)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-[8px] border border-border bg-muted px-3 py-1.5 text-[12px] font-medium text-primary transition-colors hover:bg-accent/40"
                    >
                      <span>Inspect</span>
                      <ArrowRight className="size-3" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Active User Growth Chart */}
            <section className="flex flex-col gap-4 rounded-[12px] border border-border bg-card p-[22px]">
              <div className="space-y-0.5">
                <h2 className="font-heading text-[15.5px] font-semibold text-foreground">
                  Active User Growth
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Monthly active users across all roles
                </p>
              </div>

              {analyticsQuery.isLoading ? (
                <Skeleton className="h-[200px] w-full rounded-[10px]" />
              ) : (analytics?.userGrowthTrend ?? []).length === 0 ? (
                <div className="flex h-[200px] flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-border bg-muted/30 text-center">
                  <Users className="size-6 text-muted-foreground" />
                  <p className="text-[13px] font-medium text-foreground">
                    No user growth data yet
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    Monthly active user trends will appear once activity is
                    recorded.
                  </p>
                </div>
              ) : (
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={analytics?.userGrowthTrend ?? []}
                      margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="adminUserGrowthFill"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="var(--primary)"
                            stopOpacity={0.25}
                          />
                          <stop
                            offset="95%"
                            stopColor="var(--primary)"
                            stopOpacity={0.02}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis
                        dataKey="month"
                        axisLine={{ stroke: "var(--border)" }}
                        tickLine={false}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                        dy={6}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: "var(--muted-foreground)",
                          fontSize: 10,
                          fontFamily: "var(--font-mono)",
                        }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          borderColor: "var(--border)",
                          borderRadius: "10px",
                          fontSize: "12px",
                          color: "var(--foreground)",
                        }}
                        formatter={(value, name) => [
                          Number(value ?? 0).toLocaleString(),
                          name === "activeUsers" ? "Active Users" : "New Users",
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="activeUsers"
                        stroke="var(--primary)"
                        strokeWidth={2}
                        fill="url(#adminUserGrowthFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </>
        )}

        {/* Recent Platform Activity */}
        <section className="overflow-hidden rounded-[12px] border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border bg-background/70 px-5 py-3">
            <h2 className="font-mono text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
              Recent Platform Activity
            </h2>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
            >
              <span>View all users</span>
              <ArrowRight className="size-3" />
            </Link>
          </div>

          {analyticsQuery.isLoading && notificationsQuery.isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-6 w-full rounded-md" />
              ))}
            </div>
          ) : activityItems.length === 0 ? (
            <AdminEmptyState
              icon={<ArrowRight className="size-4" />}
              title="No recent activity"
              description={
                notificationsQuery.isError
                  ? "Activity feed will appear once /analytics/admin or /notifications is available."
                  : "Platform events such as course publishes, refunds, and verifications will appear here."
              }
              className="py-10"
            />
          ) : (
            <div className="divide-y divide-border">
              {activityItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-[13px]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        getActivityDotClass(item.type || item.title),
                      )}
                    />
                    <span className="shrink-0 font-semibold text-foreground">
                      {item.title}
                    </span>
                    {item.description ? (
                      <span className="truncate text-muted-foreground">
                        {item.description}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    {item.endpoint ? (
                      <span className="hidden rounded-[5px] border border-border bg-muted/60 px-2 py-0.5 font-mono text-[10.5px] text-muted-foreground sm:inline-block">
                        {item.endpoint}
                      </span>
                    ) : null}
                    <span className="text-[12px] text-muted-foreground tabular-nums">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <AiEvaluationsDrawer open={aiDrawerOpen} onOpenChange={setAiDrawerOpen} />
    </>
  );
}

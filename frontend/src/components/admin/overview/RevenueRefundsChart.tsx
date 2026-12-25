"use client";

import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/adminUtils";
import type { AdminRevenuePoint } from "@/types/admin.types";

interface RevenueRefundsChartProps {
  data: AdminRevenuePoint[];
}

function formatAxisK(value: number): string {
  if (value === 0) return "৳0";
  if (value >= 1000) return `৳${Math.round(value / 1000)}k`;
  return `৳${value}`;
}

export function RevenueRefundsChart({ data }: RevenueRefundsChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-[220px] flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-border bg-muted/30 text-center">
        <BarChart3 className="size-6 text-muted-foreground" />
        <p className="text-[13px] font-medium text-foreground">
          No trend data yet
        </p>
        <p className="text-[12px] text-muted-foreground">
          Monthly GMV and refund bars will appear once orders are recorded.
        </p>
      </div>
    );
  }

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
          barCategoryGap="28%"
        >
          <CartesianGrid
            stroke="var(--border)"
            strokeDasharray="0"
            vertical={false}
          />
          <XAxis
            dataKey="month"
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickFormatter={formatAxisK}
            tick={{
              fill: "var(--muted-foreground)",
              fontSize: 10,
              fontFamily: "var(--font-mono)",
            }}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.45 }}
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: "10px",
              fontSize: "12px",
              color: "var(--foreground)",
              boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
            }}
            formatter={(value, name) => [
              formatCurrency(Number(value ?? 0), { currency: "BDT" }),
              name === "netRevenue" ? "Net Revenue" : "Refunds",
            ]}
          />
          <Bar
            dataKey="netRevenue"
            stackId="revenue"
            fill="var(--primary)"
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="refunds"
            stackId="revenue"
            fill="var(--warning)"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

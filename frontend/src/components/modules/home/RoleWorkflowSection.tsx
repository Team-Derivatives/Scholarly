"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  ROLE_WORKFLOW_TABS,
  ROLE_WORKFLOWS,
  type WorkflowRoleKey,
} from "./home.data";

export function RoleWorkflowSection() {
  const [activeRole, setActiveRole] = useState<WorkflowRoleKey>("students");
  const steps = ROLE_WORKFLOWS[activeRole];

  return (
    <section
      aria-labelledby="role-workflow-heading"
      className="w-full border-y border-border bg-card"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-11 px-6 py-16 lg:px-16 lg:py-[88px]">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <h2
            id="role-workflow-heading"
            className="max-w-[580px] font-heading text-[28px] leading-[1.2] font-bold tracking-[-0.64px] text-foreground sm:text-[32px]"
          >
            One platform, tailored to how you learn, teach, or scale.
          </h2>

          <div
            role="tablist"
            aria-label="Platform workflow by role"
            className="inline-flex w-fit flex-wrap gap-1 rounded-[8px] border border-border bg-background p-1"
          >
            {ROLE_WORKFLOW_TABS.map((tab) => {
              const active = tab.key === activeRole;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveRole(tab.key)}
                  className={cn(
                    "cursor-pointer rounded-[6px] px-3.5 py-2 text-[12px] whitespace-nowrap transition-colors",
                    active
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <div key={step.number} className="flex flex-col gap-3.5">
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-primary px-[9px] py-1.5 font-mono text-[11px] font-bold text-primary-foreground">
                  {step.number}
                </span>
                <div className="h-px flex-1 bg-border" aria-hidden="true" />
              </div>

              <h3 className="font-heading text-[18px] font-bold text-foreground">
                {step.title}
              </h3>

              <p className="max-w-[280px] text-[13px] leading-[20px] text-muted-foreground">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

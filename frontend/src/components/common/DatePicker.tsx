"use client";

import { format, isValid, parse } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  clearable?: boolean;
  ariaLabel?: string;
  className?: string;
  align?: "start" | "center" | "end";
}

function parseLocalDate(value: string): Date | undefined {
  if (!value) return undefined;
  const parsed = parse(value, "yyyy-MM-dd", new Date());
  return isValid(parsed) ? parsed : undefined;
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Pick a date",
  clearable = false,
  ariaLabel,
  className,
  align = "start",
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = parseLocalDate(value);

  const handleSelect = (date: Date | undefined) => {
    if (!date) return;
    onChange(format(date, "yyyy-MM-dd"));
    setOpen(false);
  };

  const handleToday = () => {
    onChange(format(new Date(), "yyyy-MM-dd"));
    setOpen(false);
  };

  const handleClear = () => {
    onChange("");
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "inline-flex h-9 cursor-pointer items-center gap-2 rounded-[8px] border border-border bg-background px-2.5 text-left font-mono text-[12px] font-medium text-foreground transition-colors outline-none hover:border-primary/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20",
          !selected && "text-muted-foreground",
          className,
        )}
      >
        <CalendarIcon
          aria-hidden="true"
          className="size-3.5 shrink-0 text-muted-foreground"
        />
        <span className="truncate">
          {selected ? format(selected, "MMM d, yyyy") : placeholder}
        </span>
      </PopoverTrigger>

      <PopoverContent
        align={align}
        className="w-auto gap-0 overflow-hidden rounded-[12px] border border-border bg-card p-0 shadow-lg ring-0"
      >
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={handleSelect}
          className="bg-card p-3"
        />
        <div className="flex items-center justify-between border-t border-border bg-muted/35 px-3 py-2">
          {clearable && value ? (
            <button
              type="button"
              onClick={handleClear}
              className="cursor-pointer text-[12px] font-medium text-muted-foreground transition-colors hover:text-destructive"
            >
              Clear
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={handleToday}
            className="cursor-pointer text-[12px] font-semibold text-primary transition-colors hover:underline"
          >
            Today
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

"use client";

import { ArrowLeft, ArrowRight, BookOpen, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getAdminApiError } from "@/hooks/admin.hooks";
import { usePublicCategories, usePublicCourses } from "@/hooks/courses.hooks";
import { useDebouncedValue } from "@/lib/adminUtils";
import { cn } from "@/lib/utils";
import type {
  CourseSortOption,
  PriceRangePreset,
  PriceTierFilter,
} from "@/types/courses.types";
import {
  getCategoryCourseCount,
  resolvePriceFilters,
  resolveSortParams,
} from "./course.utils";
import {
  PublicCourseCard,
  PublicCourseCardSkeleton,
} from "./PublicCourseCard";

const PAGE_LIMIT = 12;

const TIER_OPTIONS: Array<{ value: PriceTierFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "free", label: "Free" },
  { value: "paid", label: "Paid" },
];

const RANGE_LABELS: Record<PriceRangePreset, string> = {
  any: "Any price",
  "0-25": "$0 – $25",
  "0-50": "$0 – $50",
  "0-100": "$0 – $100",
  "100+": "$100+",
};

const SORT_LABELS: Record<CourseSortOption, string> = {
  newest: "Sort: Newest",
  popular: "Sort: Popular",
  price_asc: "Sort: Price ↑",
  price_desc: "Sort: Price ↓",
};

function parseTier(raw: string | null): PriceTierFilter {
  if (raw === "free" || raw === "paid") return raw;
  return "all";
}

function parseRange(raw: string | null): PriceRangePreset {
  if (
    raw === "0-25" ||
    raw === "0-50" ||
    raw === "0-100" ||
    raw === "100+"
  ) {
    return raw;
  }
  return "any";
}

function parseSort(raw: string | null): CourseSortOption {
  if (raw === "popular" || raw === "price_asc" || raw === "price_desc") {
    return raw;
  }
  return "newest";
}

function parsePage(raw: string | null): number {
  const num = Number(raw);
  return Number.isInteger(num) && num >= 1 ? num : 1;
}

function getPageNumbers(
  current: number,
  totalPages: number,
): Array<number | "..."> {
  if (totalPages <= 6) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | "..."> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push("...");
  pages.push(totalPages);
  return pages;
}

export function CourseCatalogClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const urlCategoryId = searchParams.get("categoryId") ?? "";
  const urlSearch = searchParams.get("search") ?? "";
  const urlTier = parseTier(searchParams.get("tier"));
  const urlRange = parseRange(searchParams.get("range"));
  const urlSort = parseSort(searchParams.get("sort"));
  const urlPage = parsePage(searchParams.get("page"));

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 300);

  // Sync local search input when URL changes externally (e.g. browser nav)
  if (prevUrlSearch !== urlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  const updateUrlParams = useCallback(
    (updates: Record<string, string | number | null | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (
          value === undefined ||
          value === null ||
          value === "" ||
          (key === "tier" && value === "all") ||
          (key === "range" && value === "any") ||
          (key === "sort" && value === "newest") ||
          (key === "page" && Number(value) <= 1)
        ) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Push debounced search into URL only after debounce settles on current input
  useEffect(() => {
    if (debouncedSearch !== searchInput) return;
    const trimmed = debouncedSearch.trim();
    if (trimmed !== urlSearch) {
      updateUrlParams({ search: trimmed || null, page: 1 });
    }
  }, [debouncedSearch, searchInput, updateUrlParams, urlSearch]);

  // Global Cmd+K / Ctrl+K shortcut to focus catalog search
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const categoriesQuery = usePublicCategories();
  const categories = useMemo(
    () => categoriesQuery.data?.data ?? [],
    [categoriesQuery.data],
  );
  const totalCategoryCourses = useMemo(
    () => categories.reduce((sum, cat) => sum + getCategoryCourseCount(cat), 0),
    [categories],
  );

  const priceFilters = useMemo(
    () => resolvePriceFilters(urlTier, urlRange),
    [urlTier, urlRange],
  );
  const sortParams = useMemo(() => resolveSortParams(urlSort), [urlSort]);

  const coursesQuery = usePublicCourses({
    categoryId: urlCategoryId || undefined,
    search: urlSearch || undefined,
    minPrice: priceFilters.minPrice,
    maxPrice: priceFilters.maxPrice,
    sortBy: sortParams.sortBy,
    sortOrder: sortParams.sortOrder,
    page: urlPage,
    limit: PAGE_LIMIT,
  });

  const rawCourses = useMemo(
    () => coursesQuery.data?.data ?? [],
    [coursesQuery.data],
  );

  // shortcut: client-side price fallback sort for current page while backend GET /courses ignores sortBy/sortOrder
  const courses = useMemo(() => {
    if (urlSort === "price_asc") {
      return [...rawCourses].sort(
        (a, b) => Number(a.price ?? 0) - Number(b.price ?? 0),
      );
    }
    if (urlSort === "price_desc") {
      return [...rawCourses].sort(
        (a, b) => Number(b.price ?? 0) - Number(a.price ?? 0),
      );
    }
    return rawCourses;
  }, [rawCourses, urlSort]);

  const meta = coursesQuery.data?.meta;
  const totalCourses = meta?.total ?? courses.length;
  const totalPages = Math.max(1, meta?.totalPages ?? Math.ceil(totalCourses / PAGE_LIMIT));
  const rangeStart = totalCourses === 0 ? 0 : (urlPage - 1) * PAGE_LIMIT + 1;
  const rangeEnd = totalCourses === 0 ? 0 : Math.min(totalCourses, urlPage * PAGE_LIMIT);
  const pageNumbers = getPageNumbers(urlPage, totalPages);

  const hasActiveFilters = Boolean(
    urlCategoryId || urlSearch || urlTier !== "all" || urlRange !== "any" || urlSort !== "newest",
  );

  const handleResetFilters = () => {
    setSearchInput("");
    router.replace(pathname, { scroll: false });
  };

  return (
    <section className="w-full bg-background">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 pt-10 pb-14 lg:px-20 lg:pt-12">
        {/* Heading */}
        <div className="flex flex-col gap-2.5">
          <h1 className="font-heading text-[34px] leading-[1.12] font-bold tracking-[-0.03em] text-foreground sm:text-[42px]">
            Explore the Course Catalog
          </h1>
          <p className="max-w-[720px] text-[16px] leading-[24px] text-muted-foreground">
            University-grade cohorts built with Socratic AI tutoring, rubric
            grading, and verifiable credentials.
          </p>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex h-[46px] w-full items-center rounded-[10px] border border-border bg-card px-3.5 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 lg:max-w-[540px]">
            <Search
              aria-hidden="true"
              className="mr-2.5 size-4 shrink-0 text-muted-foreground"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search distributed systems, RAG, PostgreSQL..."
              aria-label="Search courses"
              className="h-full w-full bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  updateUrlParams({ search: null, page: 1 });
                }}
                aria-label="Clear search"
                className="ml-2 rounded-[6px] p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : (
              <kbd className="ml-2 hidden shrink-0 rounded-[6px] border border-border bg-background px-[7px] py-[3px] font-mono text-[10.5px] font-medium text-muted-foreground sm:inline-block">
                ⌘K
              </kbd>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Price Tier Segmented Toggle */}
            <div
              role="group"
              aria-label="Filter by price tier"
              className="flex items-center gap-0.5 rounded-[10px] border border-border bg-muted p-1"
            >
              {TIER_OPTIONS.map((option) => {
                const active = urlTier === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      updateUrlParams({
                        tier: option.value,
                        range: option.value === "free" ? "any" : urlRange,
                        page: 1,
                      })
                    }
                    className={cn(
                      "cursor-pointer rounded-[7px] px-3.5 py-[6px] text-[13px] whitespace-nowrap transition-colors",
                      active
                        ? "bg-card font-semibold text-foreground shadow-[0_1px_2px_0_rgba(0,0,0,0.08)]"
                        : "font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {/* Price Range Select */}
            <Select
              value={urlTier === "free" ? "free" : urlRange}
              disabled={urlTier === "free"}
              onValueChange={(value) => {
                if (value !== null) {
                  updateUrlParams({ range: value, page: 1 });
                }
              }}
            >
              <SelectTrigger
                aria-label="Filter by price range"
                className="h-[40px] min-w-[126px] rounded-[10px] border-border bg-card px-3 font-mono text-[12px] font-medium text-foreground"
              >
                <SelectValue>
                  {urlTier === "free" ? "$0" : RANGE_LABELS[urlRange]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                {(Object.keys(RANGE_LABELS) as PriceRangePreset[]).map(
                  (preset) => (
                    <SelectItem key={preset} value={preset}>
                      {RANGE_LABELS[preset]}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>

            {/* Sort Select */}
            <Select
              value={urlSort}
              onValueChange={(value) => {
                if (value !== null) {
                  updateUrlParams({ sort: value, page: 1 });
                }
              }}
            >
              <SelectTrigger
                aria-label="Sort courses"
                className="h-[40px] min-w-[138px] rounded-[10px] border-border bg-card px-3 text-[13px] font-medium text-foreground"
              >
                <SelectValue>{SORT_LABELS[urlSort]}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                {(Object.keys(SORT_LABELS) as CourseSortOption[]).map(
                  (option) => (
                    <SelectItem key={option} value={option}>
                      {SORT_LABELS[option]}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Category Pills */}
        <div
          role="tablist"
          aria-label="Filter courses by category"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!urlCategoryId}
            onClick={() => updateUrlParams({ categoryId: null, page: 1 })}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] whitespace-nowrap transition-colors",
              !urlCategoryId
                ? "bg-primary font-semibold text-primary-foreground"
                : "border border-border bg-card font-medium text-foreground hover:border-primary/40",
            )}
          >
            <span>All</span>
            {totalCategoryCourses > 0 ? (
              <span
                className={cn(
                  "font-mono text-[11px] font-medium tabular-nums",
                  !urlCategoryId
                    ? "text-primary-foreground/85"
                    : "text-muted-foreground",
                )}
              >
                {totalCategoryCourses}
              </span>
            ) : null}
          </button>

          {categories.map((cat) => {
            const active = urlCategoryId === cat.id;
            const count = getCategoryCourseCount(cat);
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  updateUrlParams({ categoryId: cat.id, page: 1 })
                }
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] whitespace-nowrap transition-colors",
                  active
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "border border-border bg-card font-medium text-foreground hover:border-primary/40",
                )}
              >
                <span>{cat.name}</span>
                <span
                  className={cn(
                    "font-mono text-[11px] font-medium tabular-nums",
                    active
                      ? "text-primary-foreground/85"
                      : "text-muted-foreground",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Meta Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <p className="text-muted-foreground tabular-nums">
            {coursesQuery.isLoading
              ? "Loading published courses..."
              : totalCourses === 0
                ? "0 published courses"
                : `Showing ${rangeStart} – ${rangeEnd} of ${totalCourses} published courses`}
          </p>
          <p className="font-medium text-primary">
            AI Tutor included on every cohort
          </p>
        </div>

        {/* Course Grid */}
        {coursesQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <PublicCourseCardSkeleton key={idx} />
            ))}
          </div>
        ) : coursesQuery.isError ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-[12px] border border-border bg-card px-6 py-16 text-center">
            <h2 className="font-heading text-[18px] font-semibold text-foreground">
              Could not load courses
            </h2>
            <p className="max-w-md text-[13.5px] text-muted-foreground">
              {getAdminApiError(
                coursesQuery.error,
                "Please check your connection and try again.",
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => coursesQuery.refetch()}
              className="mt-1 rounded-[8px]"
            >
              Try again
            </Button>
          </div>
        ) : courses.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-[12px] border border-border bg-card px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <BookOpen className="size-5" />
            </div>
            <h2 className="font-heading text-[18px] font-semibold text-foreground">
              No matching courses found
            </h2>
            <p className="max-w-md text-[13.5px] text-muted-foreground">
              {hasActiveFilters
                ? "Try broadening your search terms, price range, or selected category."
                : "Published courses will appear here as soon as instructors launch cohorts."}
            </p>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilters}
                className="mt-1 rounded-[8px]"
              >
                Reset all filters
              </Button>
            ) : null}
          </div>
        ) : (
          <div
            className={cn(
              "grid grid-cols-1 gap-6 transition-opacity md:grid-cols-2 lg:grid-cols-3",
              coursesQuery.isFetching && "opacity-75",
            )}
          >
            {courses.map((course) => (
              <PublicCourseCard key={course.id} course={course} />
            ))}
          </div>
        )}

        {/* Pagination Row */}
        {!coursesQuery.isLoading && !coursesQuery.isError && totalCourses > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 pb-3">
            <p className="text-[13px] text-muted-foreground tabular-nums">
              Showing {rangeStart} – {rangeEnd} of {totalCourses} courses
            </p>

            <nav
              aria-label="Course catalog pagination"
              className="flex items-center gap-1"
            >
              <button
                type="button"
                disabled={urlPage <= 1}
                onClick={() => updateUrlParams({ page: urlPage - 1 })}
                aria-label="Previous page"
                className="flex size-[34px] cursor-pointer items-center justify-center rounded-[8px] border border-border bg-card text-[13px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
              >
                <ArrowLeft className="size-3.5" />
              </button>

              {pageNumbers.map((p, idx) =>
                p === "..." ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="flex size-[34px] items-center justify-center rounded-[8px] border border-border bg-card text-[13px] text-muted-foreground"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    aria-current={p === urlPage ? "page" : undefined}
                    onClick={() => updateUrlParams({ page: p })}
                    className={cn(
                      "flex size-[34px] cursor-pointer items-center justify-center rounded-[8px] text-[13px] tabular-nums transition-colors",
                      p === urlPage
                        ? "bg-primary font-semibold text-primary-foreground"
                        : "border border-border bg-card font-medium text-foreground hover:bg-muted",
                    )}
                  >
                    {p}
                  </button>
                ),
              )}

              <button
                type="button"
                disabled={urlPage >= totalPages}
                onClick={() => updateUrlParams({ page: urlPage + 1 })}
                aria-label="Next page"
                className="flex size-[34px] cursor-pointer items-center justify-center rounded-[8px] border border-border bg-card text-[13px] font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
              >
                <ArrowRight className="size-3.5" />
              </button>
            </nav>

            <p className="font-mono text-[12px] font-medium text-muted-foreground">
              {PAGE_LIMIT} per page
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

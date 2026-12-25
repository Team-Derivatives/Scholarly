import type { CoursePlateKey } from "@/components/modules/home/home.data";
import type {
  CourseSortOption,
  PriceRangePreset,
  PriceTierFilter,
  PublicCategory,
} from "@/types/courses.types";

const COURSE_PLATE_KEYS: CoursePlateKey[] = [
  "ts-401",
  "ai-502",
  "da-304",
  "ux-210",
  "ops-412",
  "ts-208",
];

export function formatLessonDuration(seconds?: number | null): string | null {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return null;
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

export function formatTotalDuration(totalSeconds: number): string | null {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return null;
  const totalMinutes = Math.round(totalSeconds / 60);
  if (totalMinutes <= 0) return null;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

export function getCoursePlateKey(seed: string): CoursePlateKey {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return COURSE_PLATE_KEYS[Math.abs(hash) % COURSE_PLATE_KEYS.length];
}

export function resolvePriceFilters(
  tier: PriceTierFilter,
  range: PriceRangePreset,
): { minPrice?: number; maxPrice?: number } {
  if (tier === "free") {
    return { minPrice: 0, maxPrice: 0 };
  }

  const baseMin = tier === "paid" ? 0.01 : undefined;

  if (range === "0-3000") return { minPrice: baseMin ?? 0, maxPrice: 3000 };
  if (range === "0-6000") return { minPrice: baseMin ?? 0, maxPrice: 6000 };
  if (range === "0-12000") return { minPrice: baseMin ?? 0, maxPrice: 12000 };
  if (range === "12000+") return { minPrice: 12000 };

  return baseMin !== undefined ? { minPrice: baseMin } : {};
}

export function resolveSortParams(sort: CourseSortOption): {
  sortBy: string;
  sortOrder: "asc" | "desc";
} {
  switch (sort) {
    case "popular":
      return { sortBy: "popularity", sortOrder: "desc" };
    case "price_asc":
      return { sortBy: "price", sortOrder: "asc" };
    case "price_desc":
      return { sortBy: "price", sortOrder: "desc" };
    case "newest":
    default:
      return { sortBy: "createdAt", sortOrder: "desc" };
  }
}

export function getCategoryCourseCount(cat: PublicCategory): number {
  return cat._count?.courses ?? cat.courseCount ?? 0;
}

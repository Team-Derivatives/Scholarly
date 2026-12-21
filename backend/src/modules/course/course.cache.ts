import { createHash } from "node:crypto";
import { redis } from "../../config/redis.js";
import type { ListCoursesQueryInput } from "./course.validation.js";

const VERSION_KEY = "courses:list:version";
const CACHE_TTL_SECONDS = 120;
const REDIS_OP_TIMEOUT_MS = 300;

export type CachedCourseList = {
	data: unknown[];
	meta: {
		page: number;
		limit: number;
		total: number;
		totalPages: number;
	};
};

const withTimeout = async <T>(promise: Promise<T>): Promise<T> => {
	let timer: NodeJS.Timeout | undefined;
	try {
		return await Promise.race([
			promise,
			new Promise<never>((_, reject) => {
				timer = setTimeout(() => {
					reject(new Error("Redis operation timed out"));
				}, REDIS_OP_TIMEOUT_MS);
			}),
		]);
	} finally {
		if (timer) {
			clearTimeout(timer);
		}
	}
};

const hashQuery = (query: ListCoursesQueryInput): string => {
	const normalized: Record<string, string | number> = {
		page: query.page,
		limit: query.limit,
		sortBy: query.sortBy,
		sortOrder: query.sortOrder,
	};

	if (query.categoryId !== undefined) {
		normalized.categoryId = query.categoryId;
	}
	if (query.minPrice !== undefined) {
		normalized.minPrice = query.minPrice;
	}
	if (query.maxPrice !== undefined) {
		normalized.maxPrice = query.maxPrice;
	}
	if (query.search !== undefined && query.search.length > 0) {
		normalized.search = query.search.toLowerCase();
	}

	const sortedEntries = Object.keys(normalized)
		.sort()
		.map((key) => [key, normalized[key]]);

	return createHash("sha256")
		.update(JSON.stringify(Object.fromEntries(sortedEntries)))
		.digest("hex");
};

const getListVersion = async (): Promise<number> => {
	const raw = await withTimeout(redis.get(VERSION_KEY));
	if (!raw) {
		return 0;
	}
	const parsed = Number.parseInt(raw, 10);
	return Number.isNaN(parsed) ? 0 : parsed;
};

const buildCacheKey = async (
	query: ListCoursesQueryInput,
): Promise<string> => {
	const version = await getListVersion();
	return `courses:list:v${version}:${hashQuery(query)}`;
};

export const getCachedCourseList = async (
	query: ListCoursesQueryInput,
): Promise<CachedCourseList | null> => {
	try {
		const key = await buildCacheKey(query);
		const cached = await withTimeout(redis.get(key));
		if (!cached) {
			return null;
		}
		return JSON.parse(cached) as CachedCourseList;
	} catch (error) {
		console.warn(
			"[course.cache] Redis read skipped:",
			error instanceof Error ? error.message : error,
		);
		return null;
	}
};

export const setCachedCourseList = async (
	query: ListCoursesQueryInput,
	payload: CachedCourseList,
): Promise<void> => {
	try {
		const key = await buildCacheKey(query);
		await withTimeout(
			redis.set(key, JSON.stringify(payload), "EX", CACHE_TTL_SECONDS),
		);
	} catch (error) {
		console.warn(
			"[course.cache] Redis write skipped:",
			error instanceof Error ? error.message : error,
		);
	}
};

export const invalidateCourseListCache = async (): Promise<void> => {
	try {
		await withTimeout(redis.incr(VERSION_KEY));
	} catch (error) {
		console.warn(
			"[course.cache] Redis invalidation skipped:",
			error instanceof Error ? error.message : error,
		);
	}
};

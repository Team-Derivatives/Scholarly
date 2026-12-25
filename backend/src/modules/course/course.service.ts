import httpStatus from "http-status";
import { z } from "zod";
import { Prisma, type course_status } from "../../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import {
	getCachedCourseList,
	invalidateCourseListCache,
	setCachedCourseList,
} from "./course.cache.js";
import type {
	CreateCourseInput,
	InstructorMyCoursesQueryInput,
	ListCoursesQueryInput,
	UpdateCourseInput,
	UpdateCourseStatusInput,
} from "./course.validation.js";

export type CourseActor = {
	id: string;
	role: string;
};

const ALLOWED_STATUS_TRANSITIONS: Record<course_status, course_status[]> = {
	DRAFT: ["PUBLISHED"],
	PUBLISHED: ["ARCHIVED", "DRAFT"],
	ARCHIVED: ["PUBLISHED"],
};

const generateBaseSlug = (title: string): string => {
	const slug = title
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9\s-]/g, "")
		.replace(/\s+/g, "-")
		.replace(/-+/g, "-")
		.replace(/^-|-$/g, "");

	return slug || "course";
};

const findNextAvailableSlug = async (
	baseSlug: string,
	startSuffix = 1,
): Promise<string> => {
	const existing = await prisma.course.findMany({
		where: {
			slug: { startsWith: baseSlug },
		},
		select: { slug: true },
	});

	const taken = new Set(existing.map((c) => c.slug));

	if (startSuffix <= 1 && !taken.has(baseSlug)) {
		return baseSlug;
	}

	let suffix = Math.max(2, startSuffix);
	while (taken.has(`${baseSlug}-${suffix}`)) {
		suffix += 1;
	}
	return `${baseSlug}-${suffix}`;
};

export const verifyCourseOwnership = async (
	courseId: string,
	user: CourseActor,
) => {
	const course = await prisma.course.findUnique({
		where: { id: courseId },
		select: {
			id: true,
			instructorId: true,
			status: true,
		},
	});

	if (!course) {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	if (user.role !== "ADMIN" && course.instructorId !== user.id) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"You do not have permission to modify this course",
		);
	}

	return course;
};

const listPublicCourses = async (query: ListCoursesQueryInput) => {
	const cached = await getCachedCourseList(query);
	if (cached) {
		return {
			...cached,
			cacheHit: true,
		};
	}

	const {
		categoryId,
		minPrice,
		maxPrice,
		search,
		sortBy,
		sortOrder,
		page,
		limit,
	} = query;

	const where: Prisma.CourseWhereInput = {
		status: "PUBLISHED",
		...(categoryId && { categoryId }),
		...((minPrice !== undefined || maxPrice !== undefined) && {
			price: {
				...(minPrice !== undefined && { gte: minPrice }),
				...(maxPrice !== undefined && { lte: maxPrice }),
			},
		}),
		...(search && {
			OR: [
				{ title: { contains: search, mode: "insensitive" } },
				{ description: { contains: search, mode: "insensitive" } },
			],
		}),
	};

	const skip = (page - 1) * limit;

	const courseInclude = {
		category: {
			select: { id: true, name: true },
		},
		instructor: {
			select: { id: true, name: true, image: true },
		},
		_count: {
			select: {
				modules: true,
				enrollments: {
					where: {
						status: { in: ["ACTIVE" as const, "COMPLETED" as const] },
					},
				},
			},
		},
	} satisfies Prisma.CourseInclude;

	type CourseListItem = Prisma.CourseGetPayload<{
		include: typeof courseInclude;
	}>;

	let courses: CourseListItem[];
	let total: number;

	if (sortBy === "popularity") {
		const conditions: Prisma.Sql[] = [
			Prisma.sql`c.status = 'PUBLISHED'::course_status`,
		];

		if (categoryId) {
			conditions.push(Prisma.sql`c."categoryId" = ${categoryId}::uuid`);
		}
		if (minPrice !== undefined) {
			conditions.push(Prisma.sql`c.price >= ${minPrice}`);
		}
		if (maxPrice !== undefined) {
			conditions.push(Prisma.sql`c.price <= ${maxPrice}`);
		}
		if (search) {
			const pattern = `%${search}%`;
			conditions.push(
				Prisma.sql`(c.title ILIKE ${pattern} OR c.description ILIKE ${pattern})`,
			);
		}

		const whereSql = Prisma.join(conditions, " AND ");
		const directionSql =
			sortOrder === "asc" ? Prisma.sql`ASC` : Prisma.sql`DESC`;

		const [idRows, countResult] = await Promise.all([
			prisma.$queryRaw<{ id: string }[]>`
				SELECT c.id
				FROM "courses" c
				LEFT JOIN "enrollments" e
					ON e."courseId" = c.id
					AND e.status IN ('ACTIVE'::enrollment_status, 'COMPLETED'::enrollment_status)
				WHERE ${whereSql}
				GROUP BY c.id, c."createdAt"
				ORDER BY COUNT(e.id) ${directionSql}, c."createdAt" DESC
				LIMIT ${limit} OFFSET ${skip}
			`,
			prisma.course.count({ where }),
		]);

		total = countResult;
		const orderedIds = idRows.map((r) => r.id);

		if (orderedIds.length === 0) {
			courses = [];
		} else {
			const fetched = await prisma.course.findMany({
				where: { id: { in: orderedIds } },
				include: courseInclude,
			});
			const byId = new Map(fetched.map((c) => [c.id, c]));
			courses = orderedIds
				.map((id) => byId.get(id))
				.filter((c): c is NonNullable<typeof c> => Boolean(c));
		}
	} else {
		const orderBy: Prisma.CourseOrderByWithRelationInput =
			sortBy === "price"
				? { price: sortOrder }
				: sortBy === "title"
					? { title: sortOrder }
					: { createdAt: sortOrder };

		const [fetched, countResult] = await Promise.all([
			prisma.course.findMany({
				where,
				orderBy,
				skip,
				take: limit,
				include: courseInclude,
			}),
			prisma.course.count({ where }),
		]);

		courses = fetched;
		total = countResult;
	}

	const courseIds = courses.map((c) => c.id);
	const statsMap = new Map<
		string,
		{ lessonsCount: number; totalDuration: number }
	>();

	if (courseIds.length > 0) {
		const statsRows = await prisma.$queryRaw<
			{ courseId: string; lessonsCount: number; totalDuration: number }[]
		>`
			SELECT
				m."courseId" AS "courseId",
				COUNT(l.id)::int AS "lessonsCount",
				COALESCE(SUM(l.duration), 0)::int AS "totalDuration"
			FROM "modules" m
			INNER JOIN "lessons" l ON l."moduleId" = m.id
			WHERE m."courseId" = ANY(${courseIds}::uuid[])
				AND l."isPublished" = true
			GROUP BY m."courseId"
		`;

		for (const row of statsRows) {
			statsMap.set(row.courseId, {
				lessonsCount: Number(row.lessonsCount),
				totalDuration: Number(row.totalDuration),
			});
		}
	}

	const enrichedCourses = courses.map((course) => {
		const stats = statsMap.get(course.id);
		return {
			...course,
			lessonsCount: stats?.lessonsCount ?? 0,
			totalDuration: stats?.totalDuration ?? 0,
		};
	});

	const payload = {
		data: enrichedCourses,
		meta: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	};

	await setCachedCourseList(query, payload);

	return {
		...payload,
		cacheHit: false,
	};
};

const listInstructorCourses = async (
	instructorId: string,
	query: InstructorMyCoursesQueryInput,
) => {
	const { status, categoryId, search, page, limit } = query;

	const where: Prisma.CourseWhereInput = {
		instructorId,
		...(status && { status }),
		...(categoryId && { categoryId }),
		...(search && {
			title: { contains: search, mode: "insensitive" },
		}),
	};

	const skip = (page - 1) * limit;

	const [courses, total] = await Promise.all([
		prisma.course.findMany({
			where,
			orderBy: { createdAt: "desc" },
			skip,
			take: limit,
			include: {
				category: {
					select: { id: true, name: true },
				},
				_count: {
					select: {
						modules: true,
						enrollments: {
							where: {
								status: { in: ["ACTIVE", "COMPLETED"] },
							},
						},
					},
				},
			},
		}),
		prisma.course.count({ where }),
	]);

	const courseIds = courses.map((c) => c.id);
	const lessonsCountMap = new Map<string, number>();
	const revenueMap = new Map<string, number>();

	if (courseIds.length > 0) {
		const [lessonRows, revenueRows] = await Promise.all([
			prisma.$queryRaw<{ courseId: string; lessonsCount: number }[]>`
				SELECT
					m."courseId" AS "courseId",
					COUNT(l.id)::int AS "lessonsCount"
				FROM "modules" m
				INNER JOIN "lessons" l ON l."moduleId" = m.id
				WHERE m."courseId" = ANY(${courseIds}::uuid[])
				GROUP BY m."courseId"
			`,
			prisma.$queryRaw<{ courseId: string; grossRevenue: number }[]>`
				SELECT
					oi."courseId" AS "courseId",
					COALESCE(SUM(oi.price), 0)::float8 AS "grossRevenue"
				FROM "order_items" oi
				INNER JOIN "orders" o ON o.id = oi."orderId"
				WHERE oi."courseId" = ANY(${courseIds}::uuid[])
					AND o.status = 'PAID'::order_status
					AND EXISTS (
						SELECT 1 FROM "payments" p
						WHERE p."orderId" = oi."orderId"
							AND p.status = 'SUCCESS'::payment_status
					)
				GROUP BY oi."courseId"
			`,
		]);

		for (const row of lessonRows) {
			lessonsCountMap.set(row.courseId, Number(row.lessonsCount));
		}

		for (const row of revenueRows) {
			revenueMap.set(row.courseId, Number(row.grossRevenue));
		}
	}

	const enrichedCourses = courses.map((course) => ({
		...course,
		lessonsCount: lessonsCountMap.get(course.id) ?? 0,
		grossRevenue: revenueMap.get(course.id) ?? 0,
	}));

	return {
		data: enrichedCourses,
		meta: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	};
};

const getCourseBySlugOrId = async (slugOrId: string, user?: CourseActor) => {
	const isUuid = z.uuid().safeParse(slugOrId).success;

	const course = await prisma.course.findFirst({
		where: isUuid ? { id: slugOrId } : { slug: slugOrId },
		include: {
			category: {
				select: { id: true, name: true },
			},
			instructor: {
				select: {
					id: true,
					name: true,
					image: true,
					headline: true,
					bio: true,
				},
			},
			_count: {
				select: {
					enrollments: {
						where: {
							status: { in: ["ACTIVE", "COMPLETED"] },
						},
					},
				},
			},
		},
	});

	if (!course) {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	const isOwnerOrAdmin =
		Boolean(user) &&
		(user?.role === "ADMIN" || course.instructorId === user?.id);

	if (!isOwnerOrAdmin && course.status !== "PUBLISHED") {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	const [modules, coursesCount, studentRows] = await Promise.all([
		prisma.module.findMany({
			where: { courseId: course.id },
			orderBy: { orderIndex: "asc" },
			select: {
				id: true,
				title: true,
				description: true,
				orderIndex: true,
				lessons: isOwnerOrAdmin
					? {
							orderBy: { orderIndex: "asc" },
							select: {
								id: true,
								title: true,
								duration: true,
								orderIndex: true,
								isPublished: true,
								isPreview: true,
							},
						}
					: {
							where: { isPublished: true },
							orderBy: { orderIndex: "asc" },
							select: {
								id: true,
								title: true,
								duration: true,
								orderIndex: true,
								isPreview: true,
								videoUrl: true,
							},
						},
			},
		}),
		prisma.course.count({
			where: {
				instructorId: course.instructorId,
				status: "PUBLISHED",
			},
		}),
		prisma.$queryRaw<{ studentsCount: number }[]>`
			SELECT COUNT(DISTINCT e."studentId")::int AS "studentsCount"
			FROM "enrollments" e
			INNER JOIN "courses" c ON c.id = e."courseId"
			WHERE c."instructorId" = ${course.instructorId}::uuid
				AND c.status = 'PUBLISHED'::course_status
				AND e.status IN ('ACTIVE'::enrollment_status, 'COMPLETED'::enrollment_status)
		`,
	]);

	const studentsCount = Number(studentRows[0]?.studentsCount ?? 0);

	const formattedModules = isOwnerOrAdmin
		? modules
		: modules.map((mod) => ({
				...mod,
				lessons: mod.lessons.map((lesson) => {
					const { videoUrl, ...rest } = lesson as typeof lesson & {
						videoUrl?: string | null;
					};
					return lesson.isPreview ? { ...rest, videoUrl } : rest;
				}),
			}));

	return {
		...course,
		instructor: {
			...course.instructor,
			coursesCount,
			studentsCount,
		},
		modules: formattedModules,
	};
};

const createCourse = async (
	instructorId: string,
	payload: CreateCourseInput,
) => {
	if (payload.categoryId) {
		const category = await prisma.category.findUnique({
			where: { id: payload.categoryId },
			select: { id: true },
		});

		if (!category) {
			throw new AppError(httpStatus.NOT_FOUND, "Category not found");
		}
	}

	const baseSlug = generateBaseSlug(payload.title);
	const maxRetries = 5;

	for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
		const slug = await findNextAvailableSlug(baseSlug, attempt);

		try {
			const created = await prisma.course.create({
				data: {
					instructorId,
					title: payload.title,
					slug,
					price: new Prisma.Decimal(payload.price),
					status: "DRAFT",
					...(payload.categoryId !== undefined && {
						categoryId: payload.categoryId,
					}),
					...(payload.description !== undefined && {
						description: payload.description,
					}),
					...(payload.thumbnail !== undefined && {
						thumbnail: payload.thumbnail,
					}),
					...(payload.learningOutcomes !== undefined && {
						learningOutcomes: payload.learningOutcomes,
					}),
				},
				include: {
					category: {
						select: { id: true, name: true },
					},
					instructor: {
						select: { id: true, name: true },
					},
				},
			});

			await invalidateCourseListCache();
			return created;
		} catch (error) {
			if (
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === "P2002" &&
				attempt < maxRetries
			) {
				continue;
			}
			throw error;
		}
	}

	throw new AppError(
		httpStatus.CONFLICT,
		"Could not generate a unique slug for this course",
	);
};

const updateCourse = async (
	courseId: string,
	user: CourseActor,
	payload: UpdateCourseInput,
) => {
	await verifyCourseOwnership(courseId, user);

	if (payload.categoryId) {
		const category = await prisma.category.findUnique({
			where: { id: payload.categoryId },
			select: { id: true },
		});

		if (!category) {
			throw new AppError(httpStatus.NOT_FOUND, "Category not found");
		}
	}

	const updated = await prisma.course.update({
		where: { id: courseId },
		data: {
			...(payload.title !== undefined && { title: payload.title }),
			...(payload.categoryId !== undefined && {
				categoryId: payload.categoryId,
			}),
			...(payload.description !== undefined && {
				description: payload.description,
			}),
			...(payload.thumbnail !== undefined && {
				thumbnail: payload.thumbnail,
			}),
			...(payload.price !== undefined && {
				price: new Prisma.Decimal(payload.price),
			}),
			...(payload.learningOutcomes !== undefined && {
				learningOutcomes: payload.learningOutcomes,
			}),
		},
		include: {
			category: {
				select: { id: true, name: true },
			},
			instructor: {
				select: { id: true, name: true },
			},
		},
	});

	await invalidateCourseListCache();

	return updated;
};

const updateCourseStatus = async (
	courseId: string,
	user: CourseActor,
	payload: UpdateCourseStatusInput,
) => {
	const course = await verifyCourseOwnership(courseId, user);
	const allowedNext = ALLOWED_STATUS_TRANSITIONS[course.status];

	if (!allowedNext.includes(payload.status)) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			`Cannot transition course status from ${course.status} to ${payload.status}`,
		);
	}

	if (payload.status === "PUBLISHED") {
		const publishedLesson = await prisma.lesson.findFirst({
			where: {
				isPublished: true,
				module: { courseId },
			},
			select: { id: true },
		});

		if (!publishedLesson) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Cannot publish a course without at least one module containing a published lesson",
			);
		}
	}

	const updated = await prisma.course.update({
		where: { id: courseId },
		data: { status: payload.status },
	});

	await invalidateCourseListCache();

	return updated;
};

const deleteCourse = async (courseId: string, user: CourseActor) => {
	const course = await verifyCourseOwnership(courseId, user);

	const enrollmentCount = await prisma.enrollment.count({
		where: { courseId },
	});

	if (course.status === "DRAFT" && enrollmentCount === 0) {
		const deleted = await prisma.course.delete({
			where: { id: courseId },
		});

		await invalidateCourseListCache();

		return {
			action: "deleted" as const,
			message: "Draft course deleted permanently",
			course: deleted,
		};
	}

	const archived = await prisma.course.update({
		where: { id: courseId },
		data: { status: "ARCHIVED" },
	});

	await invalidateCourseListCache();

	return {
		action: "archived" as const,
		message: "Course archived successfully",
		course: archived,
	};
};

export const CourseService = {
	listPublicCourses,
	listInstructorCourses,
	getCourseBySlugOrId,
	createCourse,
	updateCourse,
	updateCourseStatus,
	deleteCourse,
};

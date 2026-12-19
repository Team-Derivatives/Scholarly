import httpStatus from "http-status";
import { z } from "zod";
import { prisma } from "../../app/lib/prisma.js";
import { AppError } from "../../app/utils/AppError.js";
import type {
	InstructorMyCoursesQueryInput,
	ListCoursesQueryInput,
} from "./course.validation.js";

const listPublicCourses = async (query: ListCoursesQueryInput) => {
	const { categoryId, minPrice, maxPrice, search, page, limit } = query;

	const where = {
		status: "PUBLISHED" as const,
		...(categoryId && { categoryId }),
		...((minPrice !== undefined || maxPrice !== undefined) && {
			price: {
				...(minPrice !== undefined && { gte: minPrice }),
				...(maxPrice !== undefined && { lte: maxPrice }),
			},
		}),
		...(search && {
			OR: [
				{ title: { contains: search, mode: "insensitive" as const } },
				{ description: { contains: search, mode: "insensitive" as const } },
			],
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
				instructor: {
					select: { id: true, name: true },
				},
			},
		}),
		prisma.course.count({ where }),
	]);

	return {
		data: courses,
		meta: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	};
};

const listInstructorCourses = async (
	instructorId: string,
	query: InstructorMyCoursesQueryInput,
) => {
	const { status, page, limit } = query;

	const where = {
		instructorId,
		...(status && { status }),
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
			},
		}),
		prisma.course.count({ where }),
	]);

	return {
		data: courses,
		meta: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	};
};

const getCourseBySlugOrId = async (slugOrId: string) => {
	const isUuid = z.uuid().safeParse(slugOrId).success;

	const course = await prisma.course.findFirst({
		where: {
			...(isUuid ? { id: slugOrId } : { slug: slugOrId }),
			status: "PUBLISHED",
		},
		include: {
			category: {
				select: { id: true, name: true },
			},
			instructor: {
				select: { id: true, name: true, image: true },
			},
			modules: {
				orderBy: { orderIndex: "asc" },
				select: {
					id: true,
					title: true,
					description: true,
					orderIndex: true,
					lessons: {
						where: { isPublished: true },
						orderBy: { orderIndex: "asc" },
						select: {
							id: true,
							title: true,
							duration: true,
							orderIndex: true,
						},
					},
				},
			},
		},
	});

	if (!course) {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	return course;
};

export const CourseService = {
	listPublicCourses,
	listInstructorCourses,
	getCourseBySlugOrId,
};

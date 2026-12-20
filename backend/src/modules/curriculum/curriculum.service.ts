import httpStatus from "http-status";
import { prisma } from "../../app/lib/prisma.js";
import { AppError } from "../../app/utils/AppError.js";
import {
	type CourseActor,
	verifyCourseOwnership,
} from "../course/course.service.js";
import type {
	CreateModuleInput,
	ReorderModulesInput,
	UpdateModuleInput,
} from "./curriculum.validation.js";

const createModule = async (
	courseId: string,
	user: CourseActor,
	payload: CreateModuleInput,
) => {
	await verifyCourseOwnership(courseId, user);

	let orderIndex = payload.orderIndex;
	if (orderIndex === undefined) {
		const maxResult = await prisma.module.aggregate({
			where: { courseId },
			_max: { orderIndex: true },
		});
		orderIndex = (maxResult._max.orderIndex ?? 0) + 1;
	}

	return prisma.module.create({
		data: {
			courseId,
			title: payload.title,
			orderIndex,
			...(payload.description !== undefined && {
				description: payload.description,
			}),
		},
	});
};

const listCourseModules = async (courseId: string, user?: CourseActor) => {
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

	const isOwnerOrAdmin =
		Boolean(user) &&
		(user?.role === "ADMIN" || course.instructorId === user?.id);

	if (isOwnerOrAdmin) {
		return prisma.module.findMany({
			where: { courseId },
			orderBy: { orderIndex: "asc" },
			include: {
				lessons: {
					orderBy: { orderIndex: "asc" },
				},
			},
		});
	}

	if (course.status !== "PUBLISHED") {
		throw new AppError(httpStatus.NOT_FOUND, "Course not found");
	}

	return prisma.module.findMany({
		where: { courseId },
		orderBy: { orderIndex: "asc" },
		select: {
			id: true,
			courseId: true,
			title: true,
			description: true,
			orderIndex: true,
			createdAt: true,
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
	});
};

const updateModule = async (
	moduleId: string,
	user: CourseActor,
	payload: UpdateModuleInput,
) => {
	const existing = await prisma.module.findUnique({
		where: { id: moduleId },
		select: { id: true, courseId: true },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Module not found");
	}

	await verifyCourseOwnership(existing.courseId, user);

	return prisma.module.update({
		where: { id: moduleId },
		data: {
			...(payload.title !== undefined && { title: payload.title }),
			...(payload.description !== undefined && {
				description: payload.description,
			}),
			...(payload.orderIndex !== undefined && {
				orderIndex: payload.orderIndex,
			}),
		},
	});
};

const reorderModules = async (
	courseId: string,
	user: CourseActor,
	payload: ReorderModulesInput,
) => {
	await verifyCourseOwnership(courseId, user);

	const ids = payload.items.map((item) => item.id);
	const existingModules = await prisma.module.findMany({
		where: {
			courseId,
			id: { in: ids },
		},
		select: { id: true },
	});

	if (existingModules.length !== ids.length) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"One or more module IDs do not belong to this course",
		);
	}

	await prisma.$transaction(
		payload.items.map((item) =>
			prisma.module.update({
				where: { id: item.id },
				data: { orderIndex: item.orderIndex },
			}),
		),
	);

	return prisma.module.findMany({
		where: { courseId },
		orderBy: { orderIndex: "asc" },
	});
};

const deleteModule = async (moduleId: string, user: CourseActor) => {
	const existing = await prisma.module.findUnique({
		where: { id: moduleId },
		select: { id: true, courseId: true },
	});

	if (!existing) {
		throw new AppError(httpStatus.NOT_FOUND, "Module not found");
	}

	await verifyCourseOwnership(existing.courseId, user);

	return prisma.module.delete({
		where: { id: moduleId },
	});
};

export const CurriculumService = {
	createModule,
	listCourseModules,
	updateModule,
	reorderModules,
	deleteModule,
};

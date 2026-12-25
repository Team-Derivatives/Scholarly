import "dotenv/config";
import { hash } from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import {
	MODEL_NAME,
	SAMPLE_PDF_URL,
	daysAgo,
	demoPasswords,
	seedAIEvaluations,
	seedAIGenerations,
	seedAssignments,
	seedAttendanceSessions,
	seedCategories,
	seedCertificates,
	seedChatSessions,
	seedCourses,
	seedEnrollments,
	seedLearningGaps,
	seedLessonSummaries,
	seedNotifications,
	seedOrders,
	seedQuizAttempts,
	seedQuizzes,
	seedRecommendations,
	seedRefunds,
	seedSubmissions,
	seedUsers,
	seedUuid,
} from "./data.js";

async function upsertCredentialAccount(userId: string, passwordHash: string) {
	const existing = await prisma.account.findFirst({
		where: { userId, providerId: "credential" },
	});
	if (existing) {
		await prisma.account.update({
			where: { id: existing.id },
			data: { password: passwordHash },
		});
		return;
	}
	await prisma.account.create({
		data: {
			userId,
			accountId: userId,
			providerId: "credential",
			password: passwordHash,
		},
	});
}

async function main() {
	console.log("Starting Scholarly database seeding...");

	// 1. Users & credential accounts (16 users)
	const passwordHashes = {
		ADMIN: await hash(demoPasswords.admin, 12),
		INSTRUCTOR: await hash(demoPasswords.instructor, 12),
		STUDENT: await hash(demoPasswords.student, 12),
	};

	const userMap = new Map<string, { id: string; email: string }>();
	for (const spec of seedUsers) {
		const user = await prisma.user.upsert({
			where: { email: spec.email },
			update: {
				name: spec.name,
				role: spec.role,
				headline: spec.headline ?? null,
				bio: spec.bio ?? null,
				image: spec.image ?? null,
				isActive: spec.isActive,
				emailVerified: spec.emailVerified,
				createdAt: spec.createdAt,
			},
			create: {
				name: spec.name,
				email: spec.email,
				role: spec.role,
				headline: spec.headline ?? null,
				bio: spec.bio ?? null,
				image: spec.image ?? null,
				isActive: spec.isActive,
				emailVerified: spec.emailVerified,
				createdAt: spec.createdAt,
			},
		});
		await upsertCredentialAccount(user.id, passwordHashes[spec.role]);
		userMap.set(spec.key, { id: user.id, email: user.email });
	}
	const uid = (key: string) => {
		const u = userMap.get(key);
		if (!u) throw new Error(`Unknown seed user key: ${key}`);
		return u.id;
	};

	// 2. Categories (6 categories)
	const categoryMap = new Map<string, string>();
	for (const cat of seedCategories) {
		let row = await prisma.category.findFirst({ where: { name: cat.name } });
		if (row) {
			row = await prisma.category.update({
				where: { id: row.id },
				data: { description: cat.description },
			});
		} else {
			row = await prisma.category.create({
				data: { name: cat.name, description: cat.description },
			});
		}
		categoryMap.set(cat.key, row.id);
	}

	// 3. Courses, modules, lessons (16 courses)
	const courseMap = new Map<
		string,
		{ id: string; slug: string; price: number; instructorId: string; lessonIds: string[]; publishedLessonIds: string[] }
	>();
	for (const spec of seedCourses) {
		const instructorId = uid(spec.instructorKey);
		const categoryId = categoryMap.get(spec.categoryKey)!;
		const course = await prisma.course.upsert({
			where: { slug: spec.slug },
			update: {
				title: spec.title,
				description: spec.description,
				thumbnail: spec.thumbnail,
				price: spec.price,
				status: spec.status,
				learningOutcomes: spec.learningOutcomes,
				instructorId,
				categoryId,
				updatedAt: spec.updatedAt,
			},
			create: {
				title: spec.title,
				slug: spec.slug,
				description: spec.description,
				thumbnail: spec.thumbnail,
				price: spec.price,
				status: spec.status,
				learningOutcomes: spec.learningOutcomes,
				instructorId,
				categoryId,
				updatedAt: spec.updatedAt,
			},
		});

		const lessonIds: string[] = [];
		const publishedLessonIds: string[] = [];

		for (let mIdx = 0; mIdx < spec.modules.length; mIdx += 1) {
			const modSpec = spec.modules[mIdx];
			let mod = await prisma.module.findFirst({
				where: { courseId: course.id, title: modSpec.title },
			});
			mod = mod
				? await prisma.module.update({
						where: { id: mod.id },
						data: { description: modSpec.description, orderIndex: mIdx },
					})
				: await prisma.module.create({
						data: {
							courseId: course.id,
							title: modSpec.title,
							description: modSpec.description,
							orderIndex: mIdx,
						},
					});

			for (let lIdx = 0; lIdx < modSpec.lessons.length; lIdx += 1) {
				const lSpec = modSpec.lessons[lIdx];
				let lesson = await prisma.lesson.findFirst({
					where: { moduleId: mod.id, title: lSpec.title },
				});
				const lessonData = {
					duration: lSpec.duration,
					isPublished: lSpec.isPublished,
					isPreview: Boolean(lSpec.isPreview),
					content: lSpec.content,
					orderIndex: lIdx,
					...(lSpec.videoUrl !== undefined ? { videoUrl: lSpec.videoUrl } : {}),
				};
				lesson = lesson
					? await prisma.lesson.update({ where: { id: lesson.id }, data: lessonData })
					: await prisma.lesson.create({
							data: { moduleId: mod.id, title: lSpec.title, ...lessonData },
						});
				lessonIds.push(lesson.id);
				if (lSpec.isPublished) publishedLessonIds.push(lesson.id);
			}
		}

		courseMap.set(spec.key, {
			id: course.id,
			slug: course.slug,
			price: spec.price,
			instructorId,
			lessonIds,
			publishedLessonIds,
		});
	}
	const courseOf = (key: string) => {
		const c = courseMap.get(key);
		if (!c) throw new Error(`Unknown seed course key: ${key}`);
		return c;
	};
	const lessonIdOf = (courseKey: string, idx: number) => {
		const c = courseOf(courseKey);
		const id = c.lessonIds[idx];
		if (!id) throw new Error(`Missing lesson index ${idx} in course ${courseKey}`);
		return id;
	};

	// 4. Enrollments & lesson progress (24 enrollments)
	for (const enr of seedEnrollments) {
		const studentId = uid(enr.studentKey);
		const course = courseOf(enr.courseKey);
		const completedAt = enr.status === "COMPLETED" ? new Date(enr.enrolledAt.getTime() + 14 * 86_400_000) : null;

		await prisma.enrollment.upsert({
			where: { studentId_courseId: { studentId, courseId: course.id } },
			update: { status: enr.status, enrolledAt: enr.enrolledAt, completedAt },
			create: {
				studentId,
				courseId: course.id,
				status: enr.status,
				enrolledAt: enr.enrolledAt,
				completedAt,
			},
		});

		const completedIds =
			enr.completedCount === "ALL"
				? course.publishedLessonIds
				: course.publishedLessonIds.slice(0, enr.completedCount);
		const now = new Date();
		for (const lessonId of completedIds) {
			await prisma.lessonProgress.upsert({
				where: { studentId_lessonId: { studentId, lessonId } },
				update: { isCompleted: true, progressPercentage: 100, lastWatchedAt: now, completedAt: now },
				create: { studentId, lessonId, isCompleted: true, progressPercentage: 100, lastWatchedAt: now, completedAt: now },
			});
		}
		if (enr.inProgressIndex !== undefined && enr.inProgressPct !== undefined) {
			const lessonId = course.publishedLessonIds[enr.inProgressIndex];
			if (lessonId) {
				await prisma.lessonProgress.upsert({
					where: { studentId_lessonId: { studentId, lessonId } },
					update: { isCompleted: false, progressPercentage: enr.inProgressPct, lastWatchedAt: now, completedAt: null },
					create: { studentId, lessonId, isCompleted: false, progressPercentage: enr.inProgressPct, lastWatchedAt: now, completedAt: null },
				});
			}
		}
	}

	// 5. Orders, OrderItems, Payments, Refunds (16 orders, 16 payments, 4 refunds)
	const paymentIdByOrderKey = new Map<string, string>();
	for (const ord of seedOrders) {
		const idempotencyKey = `seed-order-${ord.key}`;
		const items = ord.courseKeys.map((ck) => {
			const c = courseOf(ck);
			return { courseKey: ck, courseId: c.id, price: c.price };
		});
		const totalAmount = Math.round(items.reduce((sum, item) => sum + item.price, 0) * 100) / 100;

		const order = await prisma.order.upsert({
			where: { idempotencyKey },
			update: {
				studentId: uid(ord.studentKey),
				totalAmount,
				status: ord.status,
				createdAt: ord.createdAt,
			},
			create: {
				studentId: uid(ord.studentKey),
				totalAmount,
				status: ord.status,
				idempotencyKey,
				createdAt: ord.createdAt,
			},
		});

		const itemIds: string[] = [];
		for (const item of items) {
			const itemId = seedUuid(`order-item-${ord.key}-${item.courseKey}`);
			itemIds.push(itemId);
			await prisma.orderItem.upsert({
				where: { id: itemId },
				update: { orderId: order.id, courseId: item.courseId, price: item.price },
				create: { id: itemId, orderId: order.id, courseId: item.courseId, price: item.price },
			});
		}
		await prisma.orderItem.deleteMany({
			where: { orderId: order.id, id: { notIn: itemIds } },
		});

		const paidAt =
			ord.paymentStatus === "SUCCESS" || ord.paymentStatus === "REFUNDED"
				? new Date(ord.createdAt.getTime() + 60_000)
				: null;
		const payment = await prisma.payment.upsert({
			where: { transactionId: ord.transactionId },
			update: {
				orderId: order.id,
				gateway: ord.gateway,
				amount: totalAmount,
				status: ord.paymentStatus,
				paidAt,
				createdAt: ord.createdAt,
			},
			create: {
				orderId: order.id,
				transactionId: ord.transactionId,
				gateway: ord.gateway,
				amount: totalAmount,
				status: ord.paymentStatus,
				paidAt,
				createdAt: ord.createdAt,
			},
		});
		paymentIdByOrderKey.set(ord.key, payment.id);
	}

	for (const ref of seedRefunds) {
		const id = seedUuid(ref.key);
		const paymentId = paymentIdByOrderKey.get(ref.orderKey)!;
		await prisma.refund.upsert({
			where: { id },
			update: { paymentId, amount: ref.amount, reason: ref.reason, status: ref.status, refundedAt: ref.refundedAt },
			create: { id, paymentId, amount: ref.amount, reason: ref.reason, status: ref.status, refundedAt: ref.refundedAt },
		});
	}

	// 6. Attendance sessions & records (12 sessions)
	for (const sess of seedAttendanceSessions) {
		const course = courseOf(sess.courseKey);
		const sessionDate = daysAgo(sess.daysAgo);
		const lessonId = lessonIdOf(sess.courseKey, sess.lessonIndex);
		let session = await prisma.attendanceSession.findFirst({
			where: { courseId: course.id, title: sess.title },
		});
		session = session
			? await prisma.attendanceSession.update({
					where: { id: session.id },
					data: { sessionDate, lessonId, instructorId: course.instructorId },
				})
			: await prisma.attendanceSession.create({
					data: {
						courseId: course.id,
						instructorId: course.instructorId,
						lessonId,
						title: sess.title,
						sessionDate,
					},
				});

		for (const rec of sess.records) {
			const studentId = uid(rec.studentKey);
			await prisma.attendanceRecord.upsert({
				where: { attendanceSessionId_studentId: { attendanceSessionId: session.id, studentId } },
				update: { status: rec.status },
				create: { attendanceSessionId: session.id, studentId, status: rec.status },
			});
		}
	}

	// 7. Quizzes, questions, options (12 quizzes)
	const quizMetaMap = new Map<
		string,
		{
			id: string;
			instructorId: string;
			questions: Array<{ id: string; type: string; marks: number; correctOptionId?: string; wrongOptionId?: string }>;
		}
	>();
	for (const qz of seedQuizzes) {
		const course = courseOf(qz.courseKey);
		const quizId = seedUuid(`quiz-${qz.key}`);
		const totalMarks = qz.questions.reduce((s, q) => s + q.marks, 0);
		await prisma.quiz.upsert({
			where: { id: quizId },
			update: {
				lessonId: lessonIdOf(qz.courseKey, qz.lessonIndex),
				title: qz.title,
				description: qz.description,
				totalMarks,
				passingMarks: qz.passingMarks,
				timeLimit: qz.timeLimit,
			},
			create: {
				id: quizId,
				lessonId: lessonIdOf(qz.courseKey, qz.lessonIndex),
				title: qz.title,
				description: qz.description,
				totalMarks,
				passingMarks: qz.passingMarks,
				timeLimit: qz.timeLimit,
			},
		});

		const qMeta: Array<{ id: string; type: string; marks: number; correctOptionId?: string; wrongOptionId?: string }> = [];
		for (let i = 0; i < qz.questions.length; i += 1) {
			const q = qz.questions[i];
			const questionId = seedUuid(`question-${qz.key}-${q.key}`);
			await prisma.question.upsert({
				where: { id: questionId },
				update: {
					quizId,
					questionText: q.questionText,
					questionType: q.questionType,
					marks: q.marks,
					orderIndex: i,
				},
				create: {
					id: questionId,
					quizId,
					questionText: q.questionText,
					questionType: q.questionType,
					marks: q.marks,
					orderIndex: i,
				},
			});

			let correctOptionId: string | undefined;
			let wrongOptionId: string | undefined;
			if (q.options && (q.questionType === "MCQ" || q.questionType === "TRUE_FALSE")) {
				for (let oIdx = 0; oIdx < q.options.length; oIdx += 1) {
					const opt = q.options[oIdx];
					const optionId = seedUuid(`option-${qz.key}-${q.key}-${oIdx}`);
					await prisma.questionOption.upsert({
						where: { id: optionId },
						update: { questionId, optionText: opt.text, isCorrect: opt.isCorrect },
						create: { id: optionId, questionId, optionText: opt.text, isCorrect: opt.isCorrect },
					});
					if (opt.isCorrect) correctOptionId = optionId;
					else if (!wrongOptionId) wrongOptionId = optionId;
				}
			}
			qMeta.push({ id: questionId, type: q.questionType, marks: q.marks, correctOptionId, wrongOptionId });
		}

		quizMetaMap.set(qz.key, { id: quizId, instructorId: course.instructorId, questions: qMeta });
	}

	// 8. Quiz attempts, answers, and quiz grades (16 attempts)
	const attemptIdByKey = new Map<string, string>();
	for (const att of seedQuizAttempts) {
		const meta = quizMetaMap.get(att.quizKey)!;
		const attemptId = seedUuid(`attempt-${att.key}`);
		const studentId = uid(att.studentKey);
		const submittedAt = daysAgo(att.daysAgo);
		const startedAt = new Date(submittedAt.getTime() - 8 * 60_000);

		let scoreSum = 0;
		const pendingAnswers: Array<{
			id: string;
			questionId: string;
			selectedOptionId: string | null;
			answerText: string | null;
			marksAwarded: number | null;
			isCorrect: boolean | null;
		}> = [];

		for (let i = 0; i < meta.questions.length; i += 1) {
			const q = meta.questions[i];
			const ans = att.answers[i];
			const answerId = seedUuid(`answer-${att.key}-${i}`);
			if ("correct" in ans) {
				const awarded = ans.correct ? q.marks : 0;
				scoreSum += awarded;
				pendingAnswers.push({
					id: answerId,
					questionId: q.id,
					selectedOptionId: ans.correct ? (q.correctOptionId ?? null) : (q.wrongOptionId ?? null),
					answerText: null,
					marksAwarded: awarded,
					isCorrect: ans.correct,
				});
			} else {
				if (ans.marksAwarded !== null) scoreSum += ans.marksAwarded;
				pendingAnswers.push({
					id: answerId,
					questionId: q.id,
					selectedOptionId: null,
					answerText: ans.text,
					marksAwarded: ans.marksAwarded,
					isCorrect: ans.marksAwarded === null ? null : ans.marksAwarded > 0,
				});
			}
		}

		await prisma.quizAttempt.upsert({
			where: { id: attemptId },
			update: {
				quizId: meta.id,
				studentId,
				score: att.isGraded ? scoreSum : null,
				startedAt,
				submittedAt,
				isGraded: att.isGraded,
			},
			create: {
				id: attemptId,
				quizId: meta.id,
				studentId,
				score: att.isGraded ? scoreSum : null,
				startedAt,
				submittedAt,
				isGraded: att.isGraded,
			},
		});
		attemptIdByKey.set(att.key, attemptId);

		for (const ans of pendingAnswers) {
			await prisma.quizAnswer.upsert({
				where: { id: ans.id },
				update: {
					attemptId,
					questionId: ans.questionId,
					selectedOptionId: ans.selectedOptionId,
					answerText: ans.answerText,
					marksAwarded: ans.marksAwarded,
					isCorrect: ans.isCorrect,
				},
				create: {
					id: ans.id,
					attemptId,
					questionId: ans.questionId,
					selectedOptionId: ans.selectedOptionId,
					answerText: ans.answerText,
					marksAwarded: ans.marksAwarded,
					isCorrect: ans.isCorrect,
				},
			});
		}

		if (att.isGraded) {
			const gradeId = seedUuid(`grade-attempt-${att.key}`);
			await prisma.grade.upsert({
				where: { id: gradeId },
				update: {
					studentId,
					quizAttemptId: attemptId,
					submissionId: null,
					marksObtained: scoreSum,
					feedback: att.feedback ?? null,
					gradedBy: meta.instructorId,
					isPublished: Boolean(att.publishGrade),
				},
				create: {
					id: gradeId,
					studentId,
					quizAttemptId: attemptId,
					marksObtained: scoreSum,
					feedback: att.feedback ?? null,
					gradedBy: meta.instructorId,
					isPublished: Boolean(att.publishGrade),
					createdAt: submittedAt,
				},
			});
		}
	}

	// 9. Assignments, submissions, and assignment grades (12 assignments, 15 submissions)
	const assignmentMetaMap = new Map<string, { id: string; instructorId: string }>();
	for (const asg of seedAssignments) {
		const course = courseOf(asg.courseKey);
		const id = seedUuid(`assignment-${asg.key}`);
		await prisma.assignment.upsert({
			where: { id },
			update: {
				lessonId: lessonIdOf(asg.courseKey, asg.lessonIndex),
				title: asg.title,
				description: asg.description,
				totalMarks: asg.totalMarks,
				deadline: asg.deadline,
			},
			create: {
				id,
				lessonId: lessonIdOf(asg.courseKey, asg.lessonIndex),
				title: asg.title,
				description: asg.description,
				totalMarks: asg.totalMarks,
				deadline: asg.deadline,
			},
		});
		assignmentMetaMap.set(asg.key, { id, instructorId: course.instructorId });
	}

	const submissionIdByKey = new Map<string, string>();
	for (const sub of seedSubmissions) {
		const meta = assignmentMetaMap.get(sub.assignmentKey)!;
		const studentId = uid(sub.studentKey);
		const submittedAt = daysAgo(sub.daysAgo);

		const row = await prisma.assignmentSubmission.upsert({
			where: { assignmentId_studentId: { assignmentId: meta.id, studentId } },
			update: {
				submissionText: sub.submissionText,
				fileUrl: SAMPLE_PDF_URL,
				status: sub.status,
				submittedAt,
			},
			create: {
				assignmentId: meta.id,
				studentId,
				submissionText: sub.submissionText,
				fileUrl: SAMPLE_PDF_URL,
				status: sub.status,
				submittedAt,
			},
		});
		submissionIdByKey.set(sub.key, row.id);

		if (sub.grade) {
			const gradeId = seedUuid(`grade-submission-${sub.key}`);
			await prisma.grade.upsert({
				where: { id: gradeId },
				update: {
					studentId,
					submissionId: row.id,
					quizAttemptId: null,
					marksObtained: sub.grade.marks,
					feedback: sub.grade.feedback,
					gradedBy: meta.instructorId,
					isPublished: sub.grade.isPublished,
				},
				create: {
					id: gradeId,
					studentId,
					submissionId: row.id,
					marksObtained: sub.grade.marks,
					feedback: sub.grade.feedback,
					gradedBy: meta.instructorId,
					isPublished: sub.grade.isPublished,
					createdAt: submittedAt,
				},
			});
		}
	}

	// 10. Certificates (6 certificates)
	const seededCertCodes: string[] = [];
	for (const cert of seedCertificates) {
		const verificationCode = seedUuid(`cert-code-${cert.key}`);
		seededCertCodes.push(verificationCode);
		const studentId = uid(cert.studentKey);
		const courseId = courseOf(cert.courseKey).id;
		const issuedAt = daysAgo(cert.issuedDaysAgo);

		await prisma.certificate.upsert({
			where: { verificationCode },
			update: { studentId, courseId, certificateUrl: SAMPLE_PDF_URL, issuedAt },
			create: { studentId, courseId, certificateUrl: SAMPLE_PDF_URL, verificationCode, issuedAt },
		});
	}

	// 11. Notifications (18 notifications)
	for (const n of seedNotifications) {
		const id = seedUuid(`notification-${n.key}`);
		await prisma.notification.upsert({
			where: { id },
			update: {
				userId: uid(n.userKey),
				title: n.title,
				message: n.message,
				type: n.type,
				isRead: n.isRead,
				createdAt: daysAgo(n.daysAgo),
			},
			create: {
				id,
				userId: uid(n.userKey),
				title: n.title,
				message: n.message,
				type: n.type,
				isRead: n.isRead,
				createdAt: daysAgo(n.daysAgo),
			},
		});
	}

	// 12. Lesson summaries (10 summaries)
	for (const s of seedLessonSummaries) {
		const lessonId = lessonIdOf(s.courseKey, s.lessonIndex);
		const existing = await prisma.lessonSummary.findFirst({ where: { lessonId } });
		if (existing) {
			await prisma.lessonSummary.update({
				where: { id: existing.id },
				data: { summary: s.summary, generatedBy: MODEL_NAME },
			});
		} else {
			await prisma.lessonSummary.create({
				data: { lessonId, summary: s.summary, generatedBy: MODEL_NAME },
			});
		}
	}

	// 13. AI Generations (12 records)
	for (const g of seedAIGenerations) {
		const id = seedUuid(`ai-gen-${g.key}`);
		const lessonId = lessonIdOf(g.courseKey, g.lessonIndex);
		await prisma.aIGeneration.upsert({
			where: { id },
			update: {
				userId: uid(g.userKey),
				lessonId,
				type: g.type,
				prompt: g.prompt,
				generatedContent: g.generatedContent,
				modelName: MODEL_NAME,
				createdAt: daysAgo(g.daysAgo),
			},
			create: {
				id,
				userId: uid(g.userKey),
				lessonId,
				type: g.type,
				prompt: g.prompt,
				generatedContent: g.generatedContent,
				modelName: MODEL_NAME,
				createdAt: daysAgo(g.daysAgo),
			},
		});
	}

	// 14. AI Evaluations (12 records)
	for (const e of seedAIEvaluations) {
		const id = seedUuid(`ai-eval-${e.key}`);
		const submissionId = e.targetType === "submission" ? (submissionIdByKey.get(e.targetKey) ?? null) : null;
		const attemptId = e.targetType === "attempt" ? (attemptIdByKey.get(e.targetKey) ?? null) : null;
		const reviewedBy = e.reviewerKey ? uid(e.reviewerKey) : null;
		const reviewedAt = e.reviewerKey ? daysAgo(e.daysAgo) : null;

		await prisma.aIEvaluation.upsert({
			where: { id },
			update: {
				studentId: uid(e.studentKey),
				submissionId,
				attemptId,
				suggestedScore: e.suggestedScore,
				feedback: e.feedback,
				modelName: MODEL_NAME,
				status: e.status,
				reviewedBy,
				reviewedAt,
				createdAt: daysAgo(e.daysAgo + 1),
			},
			create: {
				id,
				studentId: uid(e.studentKey),
				submissionId,
				attemptId,
				suggestedScore: e.suggestedScore,
				feedback: e.feedback,
				modelName: MODEL_NAME,
				status: e.status,
				reviewedBy,
				reviewedAt,
				createdAt: daysAgo(e.daysAgo + 1),
			},
		});
	}

	// 15. Learning gaps (12 records)
	for (const gap of seedLearningGaps) {
		const id = seedUuid(`learning-gap-${gap.key}`);
		const courseId = courseOf(gap.courseKey).id;
		const lessonId = lessonIdOf(gap.courseKey, gap.lessonIndex);
		await prisma.learningGap.upsert({
			where: { id },
			update: {
				studentId: uid(gap.studentKey),
				courseId,
				lessonId,
				topic: gap.topic,
				description: gap.description,
				masteryScore: gap.masteryScore,
				detectedAt: daysAgo(gap.daysAgo),
			},
			create: {
				id,
				studentId: uid(gap.studentKey),
				courseId,
				lessonId,
				topic: gap.topic,
				description: gap.description,
				masteryScore: gap.masteryScore,
				detectedAt: daysAgo(gap.daysAgo),
			},
		});
	}

	// 16. Recommendations (12 records)
	for (const rec of seedRecommendations) {
		const id = seedUuid(`recommendation-${rec.key}`);
		const courseId = courseOf(rec.courseKey).id;
		const lessonId = lessonIdOf(rec.courseKey, rec.lessonIndex);
		await prisma.recommendation.upsert({
			where: { id },
			update: {
				studentId: uid(rec.studentKey),
				courseId,
				lessonId,
				title: rec.title,
				reason: rec.reason,
				isCompleted: rec.isCompleted,
				createdAt: daysAgo(rec.daysAgo),
			},
			create: {
				id,
				studentId: uid(rec.studentKey),
				courseId,
				lessonId,
				title: rec.title,
				reason: rec.reason,
				isCompleted: rec.isCompleted,
				createdAt: daysAgo(rec.daysAgo),
			},
		});
	}

	// 17. Chat sessions & messages (10 sessions, strictly ascending timestamps)
	for (const session of seedChatSessions) {
		const sessionId = seedUuid(`chat-session-${session.key}`);
		const courseId = courseOf(session.courseKey).id;
		const baseTime = daysAgo(session.daysAgo).getTime();

		await prisma.chatSession.upsert({
			where: { id: sessionId },
			update: {
				studentId: uid(session.studentKey),
				courseId,
				title: session.title,
			},
			create: {
				id: sessionId,
				studentId: uid(session.studentKey),
				courseId,
				title: session.title,
				createdAt: new Date(baseTime),
			},
		});

		for (let i = 0; i < session.messages.length; i += 1) {
			const msg = session.messages[i];
			const msgId = seedUuid(`chat-msg-${session.key}-${i}`);
			const msgTime = new Date(baseTime + i * 30_000);
			await prisma.chatMessage.upsert({
				where: { id: msgId },
				update: {
					chatSessionId: sessionId,
					sender: msg.sender,
					message: msg.message,
					createdAt: msgTime,
				},
				create: {
					id: msgId,
					chatSessionId: sessionId,
					sender: msg.sender,
					message: msg.message,
					createdAt: msgTime,
				},
			});
		}
	}

	// 18. Optional pgvector embeddings (only when API key & embedding model are configured)
	let embeddingStatus = "skipped (OPENROUTER_API_KEY or OPENROUTER_EMBEDDING_MODEL not set)";
	if (process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_EMBEDDING_MODEL) {
		const { vectorStore } = await import("../lib/vectorStore.js");
		try {
			const { reindexAllLessons } = await import("../modules/chat/chat.indexer.js");
			const indexed = await reindexAllLessons();
			embeddingStatus = `indexed ${indexed} published lessons`;
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			console.warn(`Warning: failed to generate lesson embeddings (${message}). Continuing.`);
			embeddingStatus = `failed gracefully (${message.slice(0, 80)})`;
		} finally {
			await vectorStore.end();
		}
	}

	// Self-check summary counts
	const [
		users,
		categories,
		courses,
		modules,
		lessons,
		summaries,
		enrollments,
		progress,
		orders,
		orderItems,
		payments,
		refunds,
		attendanceSessions,
		attendanceRecords,
		quizzes,
		questions,
		quizAttempts,
		assignments,
		submissions,
		grades,
		certificates,
		notifications,
		aiGenerations,
		aiEvaluations,
		learningGaps,
		recommendations,
		chatSessions,
		chatMessages,
		embeddings,
	] = await Promise.all([
		prisma.user.count(),
		prisma.category.count(),
		prisma.course.count(),
		prisma.module.count(),
		prisma.lesson.count(),
		prisma.lessonSummary.count(),
		prisma.enrollment.count(),
		prisma.lessonProgress.count(),
		prisma.order.count(),
		prisma.orderItem.count(),
		prisma.payment.count(),
		prisma.refund.count(),
		prisma.attendanceSession.count(),
		prisma.attendanceRecord.count(),
		prisma.quiz.count(),
		prisma.question.count(),
		prisma.quizAttempt.count(),
		prisma.assignment.count(),
		prisma.assignmentSubmission.count(),
		prisma.grade.count(),
		prisma.certificate.count(),
		prisma.notification.count(),
		prisma.aIGeneration.count(),
		prisma.aIEvaluation.count(),
		prisma.learningGap.count(),
		prisma.recommendation.count(),
		prisma.chatSession.count(),
		prisma.chatMessage.count(),
		prisma.lessonEmbedding.count(),
	]);

	console.log("\nSeed completed! Current DB row counts:");
	console.table({
		users,
		categories,
		courses,
		modules,
		lessons,
		summaries,
		enrollments,
		progress,
		orders,
		orderItems,
		payments,
		refunds,
		attendanceSessions,
		attendanceRecords,
		quizzes,
		questions,
		quizAttempts,
		assignments,
		submissions,
		grades,
		certificates,
		notifications,
		aiGenerations,
		aiEvaluations,
		learningGaps,
		recommendations,
		chatSessions,
		chatMessages,
		embeddings,
	});

	console.log(`Embeddings: ${embeddingStatus}`);
	console.log("\nDemo Credentials:");
	console.log(`  Admin:      ${userMap.get("admin")?.email} / ${demoPasswords.admin}`);
	console.log(`  Instructor: ${userMap.get("instructor")?.email} / ${demoPasswords.instructor}`);
	console.log(`  Student:    ${userMap.get("student")?.email} / ${demoPasswords.student}`);
	console.log(`  Sample Certificate Verify Code: ${seededCertCodes[0]}`);
}

main()
	.catch((error) => {
		console.error("Seeding failed:", error);
		process.exitCode = 1;
	})
	.finally(async () => {
		await prisma.$disconnect();
	});

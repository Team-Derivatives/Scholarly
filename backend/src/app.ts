import cookieParser from "cookie-parser";
import cors from "cors";
import type { Application, Request, Response, NextFunction } from "express";
import express from "express";
import helmet from "helmet";
import httpStatus from "http-status";
import config from "./config/index.js";
// import { globalRateLimiter } from "./app/middlewares/rateLimiter";
// import { getBkashIdToken } from "./app/lib/bkash";
import { globalErrorHandler } from "./middlewares/globalErrorHandler.js";
import { notFound } from "./middlewares/notFound.js";
// import { requestContextMiddleware } from "./app/middlewares/requestContext";
// import { AuthRoutes } from "./app/modules/auth/auth.route";
import categoryRoutes from "./modules/category/category.route";
import authRoutes from "./modules/routes/auth.routes";
import { orderRoutes } from "./modules/orders/order.routes";
import { paymentRoutes } from "./modules/payment/payment.route";
import categoryRoutes from "./modules/category/category.route.js";
import authRoutes from "./modules/auth/auth.routes.js";

import courseRoutes from "./modules/course/course.route.js";
import curriculumRoutes from "./modules/curriculum/curriculum.route.js";
import enrollmentRoutes from "./modules/enrollment/enrollment.route.js";
import progressRoutes from "./modules/progress/progress.route.js";
import attendanceRoutes from "./modules/attendance/attendance.route.js";
import uploadRoutes from "./modules/upload/upload.route.js";
import { ChatRoutes } from "./modules/chat/chat.route";
import { AIRoutes } from "./modules/ai/ai.route";
import notificationRoutes from "./modules/notification/notification.route.js";
import { auth } from "./lib/better-auth.js";
import { toNodeHandler } from "better-auth/node";
import userRoutes from "./modules/users/users.route.js";
import { AssignmentRoutes } from "./modules/assignment/assignment.route.js";
import { QuizRoutes } from "./modules/quiz/quiz.route.js";
import { GradingRoutes } from "./modules/grading/grading.route.js";


const app: Application = express();

// app.use(requestContextMiddleware);
// app.set("trust proxy", 1);

app.use(
	helmet({
		crossOriginResourcePolicy: { policy: "cross-origin" },
		crossOriginEmbedderPolicy: false,
		crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
	}),
);

const frontendUrl = config.frontend_url
// 	? config.frontend_url.replace(/\/$/, "")
// 	: "";

app.use(
	cors({
		origin: (origin, callback) => {
			if (!origin || origin.replace(/\/$/, "") === frontendUrl) {
				callback(null, true);
			} else {
				callback(null, true); // Alternatively: callback(new Error("Not allowed by CORS"))
			}
		},
		credentials: true,
	}),
);
app.all("/auth/*", toNodeHandler(auth));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

// app.use(globalRateLimiter);

app.get("/", async (req: Request, res: Response) => {
	res.status(httpStatus.OK).json({
		success: true,
		message: "Welcome to Scholarly backend",
	});
});


// app.use("/api/v1/auth", AuthRoutes);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/webhooks", paymentRoutes);

app.use("/api/v1/courses", courseRoutes);
app.use("/api/v1", curriculumRoutes);
app.use("/api/v1/uploads", uploadRoutes);
app.use("/api/v1", enrollmentRoutes);
app.use("/api/v1", progressRoutes);
app.use("/api/v1", attendanceRoutes);
app.use("/api/v1/chat", ChatRoutes);
app.use("/api/v1/ai", AIRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/assignments", AssignmentRoutes);
app.use("/api/v1/quizzes", QuizRoutes);
app.use("/api/v1/grades", GradingRoutes);



app.use(globalErrorHandler);
app.use(notFound);

export default app;
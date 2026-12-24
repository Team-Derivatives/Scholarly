import cookieParser from "cookie-parser";
import cors from "cors";
import type { Application, Request, Response, NextFunction } from "express";
import express from "express";
import helmet from "helmet";
import httpStatus from "http-status";
import config from "./app/config";
// import { globalRateLimiter } from "./app/middlewares/rateLimiter";
// import { getBkashIdToken } from "./app/lib/bkash";
import { globalErrorHandler } from "./app/middlewares/globalErrorHandler";
import { notFound } from "./app/middlewares/notFound";
// import { requestContextMiddleware } from "./app/middlewares/requestContext";
// import { AuthRoutes } from "./app/modules/auth/auth.route";
import categoryRoutes from "./modules/category/category.route";
import authRoutes from "./modules/routes/auth.routes";
import { orderRoutes } from "./modules/orders/order.routes";
import { paymentRoutes } from "./modules/payment/payment.route";
import { refundRoutes } from "./modules/refund/refund.route";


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
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/webhooks", paymentRoutes);
app.use("/api/v1", refundRoutes);




app.use(globalErrorHandler);
app.use(notFound);

export default app;
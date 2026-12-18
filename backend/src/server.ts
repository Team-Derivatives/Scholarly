
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { redis } from "./config/redis.js";
import router from "./modules/routes/index.js";


const app = express();

const PORT = Number(process.env.PORT) || 5000;

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Security
app.use(helmet());

// CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: false,
  }),
);

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Scholarly API is running",
  });
});

// Health check
app.get("/health", async (_req, res) => {
  try {
    await redis.ping();

    res.status(200).json({
      success: true,
      server: "running",
      redis: "connected",
      database: "configured",
    });
  } catch {
    res.status(503).json({
      success: false,
      redis: "disconnected",
    });
  }
});

// Central API Routes
app.use("/api", router);

// Start server
app.listen(PORT, () => {
  console.log(`Scholarly server running on port ${PORT}`);
});

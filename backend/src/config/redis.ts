
import { Redis } from "ioredis";

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  throw new Error("REDIS_URL is missing from .env");
}

export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 3,

  retryStrategy: (times: number) => {
    return Math.min(times * 500, 5000);
  },

  lazyConnect: false,
});

let connectionLogged = false;

redis.on("ready", () => {
  if (!connectionLogged) {
    console.log("Redis connected successfully");
    connectionLogged = true;
  }
});

redis.on("error", (error: Error) => {
  console.error("Redis connection error:", error.message);
});

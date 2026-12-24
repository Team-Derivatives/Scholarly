import { Redis } from "ioredis";

type FailOpenRedis = Pick<Redis, "get" | "set" | "del" | "incr">;

const redisUrl = process.env.REDIS_URL;

const createRedisClient = (): FailOpenRedis => {
  if (!redisUrl) {
    console.warn("REDIS_URL is missing from .env — Redis caching disabled (fail-open).");
    return {
      get: async () => null,
      set: async () => "OK",
      del: async () => 0,
      incr: async () => 0,
    } as unknown as FailOpenRedis;
  }

  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: 3,
    retryStrategy: (times: number) => Math.min(times * 500, 5000),
    lazyConnect: false,
  });

  let connectionLogged = false;

  client.on("ready", () => {
    if (!connectionLogged) {
      console.log("Redis connected successfully");
      connectionLogged = true;
    }
  });

  client.on("error", (error: Error) => {
    console.error("Redis connection error:", error.message);
  });

  return client;
};

export const redis = createRedisClient();

import { createClient } from "redis";

import logger from "@src/utils/logger";

const REDIS_HOST = process.env.REDIS_HOST || "localhost";
const REDIS_PORT = Number(process.env.REDIS_PORT || 6379);
const REDIS_PASS = process.env.REDIS_PASS || "";

export const redis = createClient({
  url: `redis://:${REDIS_PASS}@${REDIS_HOST}:${REDIS_PORT}`,
});

redis.on("error", (err) => {
  logger.error("Redis error:");
  logger.error(err);
});

redis.on("connect", () => {
  logger.info("Redis connecting...");
});

redis.on("ready", () => {
  logger.info("Redis connected");
});

redis.on("end", () => {
  logger.warn("Redis disconnected");
});

export async function connectRedis() {
  try {
    if (!redis.isOpen) {
      await redis.connect();
    }

    return redis;
  } catch (err) {
    logger.error("Failed to connect Redis");
    logger.error(err);

    throw err;
  }
}
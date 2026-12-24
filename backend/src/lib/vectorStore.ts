import pg from "pg";
import { PGVectorStore } from "@langchain/pgvector";
import config from "../config/index.js";
import { embeddings } from "./llm.js";

const vectorPool = new pg.Pool({
  connectionString: config.database_url,
  idleTimeoutMillis: 10_000,
  keepAlive: true,
});

vectorPool.on("error", (error) => {
  console.error("Vector store: idle database connection error", error.message);
});

export const vectorStore = new PGVectorStore(embeddings, {
  pool: vectorPool,
  tableName: "lesson_embeddings",
  columns: {
    idColumnName: "id",
    vectorColumnName: "embedding",
    contentColumnName: "content",
    metadataColumnName: "metadata",
  },
  distanceStrategy: "cosine",
});
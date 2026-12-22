// src/lib/prisma.ts
import net from "node:net";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import config from "../config/index.js";
import "dotenv/config";
import { PrismaClient } from "../../../generated/prisma/client.js";

// Neon RTT can exceed Node's default 250ms Happy Eyeballs attempt timeout.
net.setDefaultAutoSelectFamilyAttemptTimeout(5000);

const connectionString = config.database_url;

const pool = new Pool({
	connectionString,
	max: 20,
	idleTimeoutMillis: 30000,
	connectionTimeoutMillis: 10000,
	keepAlive: true,
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
	adapter,
	transactionOptions: {
		maxWait: 5000,
		timeout: 60000,
	},
});

export { prisma };
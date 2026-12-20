// src/server.ts
import app from "./app.js";
import config from "./app/config/index.js";
// import { transporter } from "./app/lib/nodemailer";
import { prisma } from "./app/lib/prisma.js";
// import { redisClient } from "./app/lib/redis";

const PORT = config.port;

const main = async () => {
	try {
		await prisma.$connect();
		console.log("Connected to the database successfully.");

		// await redisClient.connect();
		// console.log("Redis Connected Successfully.");

		// await transporter.verify();
		// console.log("Nodemailer Connected Successfully.");

		// Check if AI API Keys are loaded properly
		// console.log("Groq Key Present:", Boolean(process.env.GROQ_API_KEY));
		// console.log("Gemini Key Present:", Boolean(process.env.GEMINI_API_KEY));
		// console.log("Deepseek Key Present:", Boolean(process.env.DEEPSEEK_API_KEY));
		// console.log("Open ai Key Present:", Boolean(process.env.OPENAI_API_KEY));

		app.listen(PORT, () => {
			console.log(`Server is running on port ${PORT}`);
		});
	} catch (error) {
		console.error("Error starting the server:", error);
		await prisma.$disconnect();
		process.exit(1);
	}
};

main();

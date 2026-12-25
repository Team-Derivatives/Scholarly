
import { randomUUID } from "node:crypto";
import PDFDocument from "pdfkit";
import { v2 as cloudinary } from "cloudinary";
import httpStatus from "http-status";

import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";

const generatePdfBuffer = async (data: {
	studentName: string;
	courseName: string;
	verificationCode: string;
	issuedAt: Date;
}): Promise<Buffer> => {
	return new Promise((resolve, reject) => {
		const doc = new PDFDocument({
			size: "A4",
			layout: "landscape",
			margin: 50,
		});

		const chunks: Buffer[] = [];

		doc.on("data", (chunk: Buffer) => chunks.push(chunk));
		doc.on("end", () => resolve(Buffer.concat(chunks)));
		doc.on("error", reject);

		doc.fontSize(30).text("CERTIFICATE OF COMPLETION", {
			align: "center",
		});

		doc.moveDown(2);

		doc.fontSize(18).text("This is to certify that", {
			align: "center",
		});

		doc.moveDown();

		doc.fontSize(28).text(data.studentName, {
			align: "center",
			underline: true,
		});

		doc.moveDown();

		doc.fontSize(18).text("has successfully completed the course", {
			align: "center",
		});

		doc.moveDown();

		doc.fontSize(24).text(data.courseName, {
			align: "center",
		});

		doc.moveDown(2);

		doc.fontSize(12).text(
			`Issued on: ${data.issuedAt.toDateString()}`,
			{ align: "center" },
		);

		doc.moveDown();

		doc.fontSize(10).text(
			`Verification Code: ${data.verificationCode}`,
			{ align: "center" },
		);

		doc.end();
	});
};

const uploadCertificatePdf = async (
	buffer: Buffer,
	verificationCode: string,
): Promise<string> => {
	const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
	const apiKey = process.env.CLOUDINARY_API_KEY;
	const apiSecret = process.env.CLOUDINARY_API_SECRET;

	if (!cloudName || !apiKey || !apiSecret) {
		throw new AppError(
			httpStatus.INTERNAL_SERVER_ERROR,
			"Cloudinary is not configured",
		);
	}

	cloudinary.config({
		cloud_name: cloudName,
		api_key: apiKey,
		api_secret: apiSecret,
	});

	return new Promise((resolve, reject) => {
		const stream = cloudinary.uploader.upload_stream(
			{
				resource_type: "raw",
				folder: "scholarly/certificates",
				public_id: `certificate-${verificationCode}.pdf`,
			},
			(error, result) => {
				if (error) {
					console.log("========== CLOUDINARY ERROR ==========");
					console.log("Message:", error.message);
					console.log("HTTP Code:", error.http_code);
					console.log("Full Error:", error);
					console.log("======================================");

					reject(
						new AppError(
							httpStatus.INTERNAL_SERVER_ERROR,
							error.message || "Certificate PDF upload failed",
						),
					);
					return;
				}

				if (!result?.secure_url) {
					console.error(
						"Cloudinary response missing secure_url:",
						result,
					);

					reject(
						new AppError(
							httpStatus.INTERNAL_SERVER_ERROR,
							"Cloudinary did not return a secure URL",
						),
					);
					return;
				}

				resolve(result.secure_url);
			},
		);

		stream.end(buffer);
	});
};

const generateCertificate = async (
	studentId: string,
	courseId: string,
) => {
	const enrollment = await prisma.enrollment.findUnique({
		where: {
			studentId_courseId: {
				studentId,
				courseId,
			},
		},
		include: {
			student: {
				select: {
					id: true,
					name: true,
					email: true,
				},
			},
			course: {
				select: {
					id: true,
					title: true,
					status: true,
				},
			},
		},
	});

	if (!enrollment || enrollment.status !== "COMPLETED") {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"Complete the course before requesting a certificate",
		);
	}

	const existing = await prisma.certificate.findFirst({
		where: {
			studentId,
			courseId,
		},
		include: {
			course: {
				select: {
					id: true,
					title: true,
					instructor: {
						select: {
							name: true,
						},
					},
				},
			},
		},
	});

	if (existing) {
		return existing;
	}

	const verificationCode = randomUUID();
	const issuedAt = new Date();

	const pdfBuffer = await generatePdfBuffer({
		studentName: enrollment.student.name,
		courseName: enrollment.course.title,
		verificationCode,
		issuedAt,
	});

	const certificateUrl = await uploadCertificatePdf(
		pdfBuffer,
		verificationCode,
	);

	return prisma.certificate.create({
		data: {
			studentId,
			courseId,
			certificateUrl,
			verificationCode,
			issuedAt,
		},
		include: {
			course: {
				select: {
					id: true,
					title: true,
					instructor: {
						select: {
							name: true,
						},
					},
				},
			},
		},
	});
};

const getMyCertificates = async (studentId: string) => {
	return prisma.certificate.findMany({
		where: {
			studentId,
		},
		include: {
			course: {
				select: {
					id: true,
					title: true,
					instructor: {
						select: {
							name: true,
						},
					},
				},
			},
		},
		orderBy: {
			issuedAt: "desc",
		},
	});
};

const verifyCertificate = async (verificationCode: string) => {
	const certificate = await prisma.certificate.findUnique({
		where: {
			verificationCode,
		},
		select: {
			id: true,
			verificationCode: true,
			issuedAt: true,
			certificateUrl: true,
			student: {
				select: {
					name: true,
				},
			},
			course: {
				select: {
					title: true,
					instructor: {
						select: {
							name: true,
						},
					},
				},
			},
		},
	});

	if (!certificate) {
		throw new AppError(
			httpStatus.NOT_FOUND,
			"Certificate not found or invalid verification code",
		);
	}

	return certificate;
};

export const CertificateService = {
	generateCertificate,
	getMyCertificates,
	verifyCertificate,
};


import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { hash } from "bcryptjs";
import { PrismaClient } from "../../generated/prisma/client";

// ========================================
// Environment Variables
// ========================================

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing from .env");
}

const demoAccounts = {
  admin: {
    email: process.env.SEED_ADMIN_EMAIL,
    password: process.env.SEED_ADMIN_PASSWORD,
    name: "Scholarly Admin",
    role: "ADMIN" as const,
  },
  instructor: {
    email: process.env.SEED_INSTRUCTOR_EMAIL,
    password: process.env.SEED_INSTRUCTOR_PASSWORD,
    name: "Demo Instructor",
    role: "INSTRUCTOR" as const,
  },
  student: {
    email: process.env.SEED_STUDENT_EMAIL,
    password: process.env.SEED_STUDENT_PASSWORD,
    name: "Demo Student",
    role: "STUDENT" as const,
  },
};

// Validate credentials
for (const [role, account] of Object.entries(demoAccounts)) {
  if (!account.email || !account.password) {
    throw new Error(`${role} email or password is missing from .env`);
  }
}

// ========================================
// Prisma 7 Database Connection
// ========================================

const adapter = new PrismaPg({
  connectionString,
});

const prisma = new PrismaClient({
  adapter,
});

// ========================================
// Main Seed Function
// ========================================

async function main() {
  console.log("Starting Scholarly database seeding...");

  // Hash all passwords
  const hashedPasswords = {
    admin: await hash(demoAccounts.admin.password!, 12),
    instructor: await hash(demoAccounts.instructor.password!, 12),
    student: await hash(demoAccounts.student.password!, 12),
  };

  // ========================================
  // Create Admin
  // ========================================

  const admin = await prisma.user.upsert({
    where: { email: demoAccounts.admin.email! },
    update: {
      password: hashedPasswords.admin,
    },
    create: {
      name: demoAccounts.admin.name,
      email: demoAccounts.admin.email!,
      password: hashedPasswords.admin,
      role: demoAccounts.admin.role,
      isActive: true,
      emailVerified: true,
    },
  });

  console.log("Admin created:", admin.email);

  // ========================================
  // Create Instructor
  // ========================================

  const instructor = await prisma.user.upsert({
    where: { email: demoAccounts.instructor.email! },
    update: {
      password: hashedPasswords.instructor,
    },
    create: {
      name: demoAccounts.instructor.name,
      email: demoAccounts.instructor.email!,
      password: hashedPasswords.instructor,
      role: demoAccounts.instructor.role,
      isActive: true,
      emailVerified: true,
    },
  });

  console.log("Instructor created:", instructor.email);

  // ========================================
  // Create Student
  // ========================================

  const student = await prisma.user.upsert({
    where: { email: demoAccounts.student.email! },
    update: {
      password: hashedPasswords.student,
    },
    create: {
      name: demoAccounts.student.name,
      email: demoAccounts.student.email!,
      password: hashedPasswords.student,
      role: demoAccounts.student.role,
      isActive: true,
      emailVerified: true,
    },
  });

  console.log("Student created:", student.email);

  // ========================================
  // Create Course Category
  // ========================================

  let category = await prisma.category.findFirst({
    where: { name: "Web Development" },
  });

  if (!category) {
    category = await prisma.category.create({
      data: {
        name: "Web Development",
        description: "Learn modern web development technologies.",
      },
    });
  }

  console.log("Category created:", category.name);

  // ========================================
  // Create Sample Course
  // ========================================

  const course = await prisma.course.upsert({
    where: { slug: "full-stack-web-development" },
    update: {},
    create: {
      title: "Full Stack Web Development",
      slug: "full-stack-web-development",
      description:
        "Learn frontend and backend development with modern technologies.",
      instructorId: instructor.id,
      categoryId: category.id,
      status: "PUBLISHED",
    },
  });

  console.log("Course created:", course.title);

  // ========================================
  // Completed
  // ========================================

  console.log("\nScholarly database seeding completed!");

  console.log("\nDemo Accounts:");
  console.log("Admin:", admin.email);
  console.log("Instructor:", instructor.email);
  console.log("Student:", student.email);
}

// ========================================
// Execute Seed
// ========================================

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

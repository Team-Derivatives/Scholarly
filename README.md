# Scholarly — Learning Management & Assessment Platform

Scholarly is a full-stack Learning Management and Assessment Platform designed to support online learning, course management, student progress tracking, assessments, and communication between students and instructors.

The platform provides separate experiences for **Administrators, Instructors, and Students**, with a Next.js frontend and an Express.js backend.

## Live Demo

| Resource | Link |
|---|---|
| Live Frontend | [Scholarly Web App](https://scholarly-frontend-iota.vercel.app/) |
| Live Backend API | [Scholarly Backend](https://scholarly-backend.vercel.app/) |
| GitHub Repository | [Team Derivatives / Scholarly](https://github.com/Team-Derivatives/Scholarly) |
| API Design Documentation | `doc/api-design/overview.md` |
| Postman Collection | `backend/postman/Scholarly.postman_collection_sadiq.json` |

## Table of Contents

- [Live Demo](#live-demo)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [Available Scripts](#available-scripts)
- [API Overview](#api-overview)
- [Authentication](#authentication)
- [Documentation](#documentation)
- [Production Deployment](#production-deployment)
- [Development Notes](#development-notes)
- [Contributors](#contributors)
- [License](#license)

## Features

### User Roles

- **Admin:** Platform administration, user management, and course moderation.
- **Instructor:** Course management, student monitoring, attendance, and grading.
- **Student:** Course access, learning progress, attendance, assessments, and grades.

### Learning Management

- Course and category management.
- Curriculum, modules, and lesson management.
- Student enrollment and learning progress tracking.
- Course attendance management.
- Course certificate generation and verification.

### Assessment

- Quiz and question management.
- Assignment creation and submission.
- Grading management.
- Student assessment workflows.
- Automated grading for supported question types.

### AI-Powered Features

- AI-assisted learning functionality.
- Course-related AI tutoring and chat.
- AI-generated learning content.
- AI-assisted assessment evaluation.
- Personalized learning insights and recommendations.

### Communication & Notifications

- Real-time notifications.
- Student and instructor communication.
- Socket.IO-based real-time events.
- Chat functionality.

### Additional Features

- Authentication and user management.
- Role-based access control (RBAC).
- File uploads and media management.
- Redis-based caching and supporting services.
- Payment and external service integrations where configured.

*Note: Feature availability depends on implemented backend endpoints and correctly configured external services.*

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| Next.js 16 | React framework |
| React 19 | User interface |
| TypeScript | Type safety |
| Tailwind CSS 4 | Styling |
| TanStack Query | Server-state management |
| TanStack Form | Form management |
| Zustand | Client-state management |
| Better Auth | Authentication integration |
| Zod | Schema validation |
| Recharts | Data visualization |
| Socket.IO Client | Real-time communication |
| Lucide React | Icons |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | Runtime environment |
| Express 5 | REST API |
| TypeScript | Type safety |
| Prisma 7 | ORM |
| PostgreSQL / Neon | Database |
| Better Auth | Authentication |
| JWT | Token-based authentication |
| Zod | Request validation |
| Redis / ioredis | Caching and supporting services |
| Cloudinary | Media management |
| Socket.IO | Real-time communication |
| Nodemailer | Email delivery |
| Vitest | Testing |

## Project Structure

```text
Scholarly/
│
├── backend/
│   ├── prisma/
│   ├── src/
│   │   ├── config/
│   │   ├── lib/
│   │   ├── middlewares/
│   │   ├── modules/
│   │   │   ├── ai/
│   │   │   ├── assignment/
│   │   │   ├── attendance/
│   │   │   ├── auth/
│   │   │   ├── category/
│   │   │   ├── certificate/
│   │   │   ├── chat/
│   │   │   ├── course/
│   │   │   ├── curriculum/
│   │   │   ├── enrollment/
│   │   │   ├── grading/
│   │   │   ├── notification/
│   │   │   ├── progress/
│   │   │   ├── quiz/
│   │   │   ├── upload/
│   │   │   └── users/
│   │   ├── seed/
│   │   └── server.ts
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   └── README.md
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── app/
│   │   │   ├── (dashboard)/
│   │   │   │   ├── admin/
│   │   │   │   ├── instructor/
│   │   │   │   └── student/
│   │   │   ├── (public)/
│   │   │   │   ├── (authentication)/
│   │   │   │   └── (marketing)/
│   │   │   └── unauthorized/
│   │   ├── asset/
│   │   ├── components/
│   │   ├── constants/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── providers/
│   │   ├── types/
│   │   └── validation/
│   ├── next.config.ts
│   ├── package.json
│   └── README.md
│
├── doc/
│   └── api-design/
│       └── overview.md
│
├── .gitignore
├── package-lock.json
└── README.md
```

## Prerequisites

Make sure the following tools are installed:

- Node.js 22 or later
- npm
- PostgreSQL database or Neon account
- Git

Some optional modules require external service credentials, such as Redis, Cloudinary, Google OAuth, OpenRouter, and SMTP.

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/Team-Derivatives/Scholarly.git
cd Scholarly
```

### 2. Install Frontend Dependencies

Open a terminal:

```bash
cd frontend
npm install
```

### 3. Install Backend Dependencies

Open another terminal from the project root:

```bash
cd backend
npm install
```

## Environment Variables

Frontend and backend use separate environment configuration files.

### Backend Configuration

Navigate to the backend directory:

```bash
cd backend
```

Create your environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the required values in `backend/.env`.

Common backend environment variables include:

| Variable | Description |
|---|---|
| `NODE_ENV` | Application environment |
| `DATABASE_URL` | Database connection URL |
| `DIRECT_URL` | Direct database connection URL |
| `PORT` | Backend server port |
| `FRONTEND_URL` | Frontend application URL |
| `BACKEND_URL` | Backend application URL, if used by the configuration |
| `BCRYPT_SALT_ROUNDS` | Password hashing rounds |
| `JWT_SECRET` | JWT secret, if used by the configuration |
| `JWT_REFRESH_SECRET` | Refresh-token secret, if used by the configuration |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `REDIS_HOST` | Redis host |
| `REDIS_PORT` | Redis port |
| `REDIS_USER` | Redis username |
| `REDIS_PASSWORD` | Redis password |
| `SMTP_USER` | SMTP account |
| `SMTP_PASS` | SMTP password |
| `SMTP_FROM` | Sender email address |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

Additional integration variables may be required depending on the enabled features. Always check the actual backend configuration and `.env.example` before deployment.

### Frontend Configuration

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
BACKEND_INTERNAL_URL=http://localhost:5000
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

- `NEXT_PUBLIC_API_BASE_URL` is used by the frontend API client.
- `BACKEND_INTERNAL_URL` is used by Next.js rewrites to forward API requests to the backend.
- `NEXT_PUBLIC_SOCKET_URL` is used for direct Socket.IO connections.

For deployment, configure these variables with the appropriate production backend URL.

**Important:** Never commit your actual `.env` files or expose API keys, passwords, database URLs, or authentication secrets.

## Database Setup

After configuring the backend environment variables, run the following commands from the `backend` directory.

### Generate Prisma Client

```bash
npm run prisma:generate
```

### Run Database Migrations

```bash
npm run prisma:migrate
```

### Seed the Database

```bash
npm run seed
```

Make sure the database is accessible before running migrations or seeding.

## Running the Application

Run the frontend and backend in separate terminals.

### Start Backend

```bash
cd backend
npm run dev
```

Backend default URL:

```text
http://localhost:5000
```

Backend health endpoint:

```http
GET http://localhost:5000/
```

### Start Frontend

```bash
cd frontend
npm run dev
```

Frontend default URL:

```text
http://localhost:3000
```

## Available Scripts

### Frontend Scripts

Run these commands inside `frontend/`.

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production application |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

### Backend Scripts

Run these commands inside `backend/`.

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Compile TypeScript |
| `npm run start` | Start production server |
| `npm run seed` | Seed database |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate` | Run database migrations |
| `npm run vercel-build` | Generate Prisma Client for Vercel build |
| `npm test` | Run tests |
| `npm run test:watch` | Run tests in watch mode |

*Check the respective `package.json` files for the currently available scripts.*

## API Overview

The backend exposes REST API routes under:

```text
/api/v1
```

Local API base URL:

```text
http://localhost:5000/api/v1
```

Production API base URL:

```text
https://scholarly-backend.vercel.app/api/v1
```

### Available Route Groups

| Module | Base Route |
|---|---|
| Authentication | `/api/v1/auth` |
| Users | `/api/v1/users` |
| Categories | `/api/v1/categories` |
| Courses | `/api/v1/courses` |
| Curriculum | `/api/v1` |
| Enrollment | `/api/v1` |
| Progress | `/api/v1` |
| Attendance | `/api/v1` |
| Uploads | `/api/v1/uploads` |
| Chat | `/api/v1/chat` |
| AI | `/api/v1/ai` |
| Notifications | `/api/v1/notifications` |
| Assignments | `/api/v1/assignments` |
| Quizzes | `/api/v1/quizzes` |
| Grading | `/api/v1/grades` |
| Certificates | `/api/v1` |

The exact endpoint paths, HTTP methods, request payloads, and response formats are defined in the backend route files and API documentation.

## Authentication

Scholarly uses Better Auth and custom authentication functionality.

Authentication-related functionality includes:

- Email and password authentication.
- Email OTP verification.
- Password reset workflows.
- JWT access and refresh tokens.
- Session cookie handling.
- Google OAuth configuration.

Protected backend endpoints use authentication middleware to validate credentials and authorize access according to user roles.

## Documentation

Additional project documentation is available in the `doc/` directory.

| Documentation | Location |
|---|---|
| API Design | `doc/api-design/overview.md` |
| Postman Collection | `backend/postman/Scholarly.postman_collection_sadiq.json` |
| Backend Instructions | `backend/README.md` |
| Frontend Instructions | `frontend/README.md` |

Refer to the actual backend route files and Postman collection for currently mounted and testable endpoints.

## Production Deployment

Scholarly is deployed using separate frontend and backend applications.

| Service | Production URL |
|---|---|
| Frontend | https://scholarly-frontend-iota.vercel.app/ |
| Backend | https://scholarly-backend.vercel.app/ |

### Deployment Configuration

For production deployment:

1. Configure the production database connection.
2. Set the required backend environment variables.
3. Set the frontend backend-origin variables.
4. Configure CORS and trusted origins for the production frontend.
5. Configure Redis, Cloudinary, SMTP, and other required integrations.
6. Apply database migrations before using the deployed application.
7. Verify authentication, API requests, and real-time connections after deployment.

**Note:** Persistent Socket.IO connections may require a hosting environment that supports long-lived connections. Verify WebSocket support on the deployed backend platform.

## Development Notes

- Keep frontend and backend environment variables separate.
- Do not commit secrets or generated build files.
- Run database migrations after schema changes.
- Test backend API changes before integrating them with the frontend.
- Keep API validation and error handling consistent across modules.
- Keep API documentation synchronized with implemented endpoints.

## Contributors

Built by **Team Derivatives**:

- Md. Asif Shahriar Tauhid
- Md. Abdul Hai Fahim
- Md. Sadiq Ibn Mas-Ud
- Rehena Begum
- Golam Kibria
- mdtahsinislam

## License

No root `LICENSE` file is currently listed in the repository. Please contact the repository maintainers regarding licensing and redistribution permissions.

---

**Scholarly — Learning Management & Assessment Platform**

[Live Frontend](https://scholarly-frontend-iota.vercel.app/) · [Live Backend](https://scholarly-backend.vercel.app/) · [GitHub Repository](https://github.com/Team-Derivatives/Scholarly)

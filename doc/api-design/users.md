
### 2.2 Users (`/users`)

Manages user profiles and Role-Based Access Control (`STUDENT`, `INSTRUCTOR`, `ADMIN`).

| CRUD | Method | Endpoint | Access | Request Body / Query | Response / Behavior |
| --- | --- | --- | --- | --- | --- |
| **Read** | `GET` | `/users/me` | Auth | — | Returns current authenticated user profile (`200`) |
| **Update** | `PATCH` | `/users/me` | Auth | `{ name?, bio?, image? }` | Updates own profile metadata (`200`) |
| **Read** | `GET` | `/users` | `ADMIN` | `?role=&search=&page=&limit=` | Paginated list of all platform users (`200`) |
| **Read** | `GET` | `/users/:userId` | `ADMIN` | — | Detailed user record, enrollments & stats (`200`) |
| **Update** | `PATCH` | `/users/:userId/role` | `ADMIN` | `{ role: "STUDENT" | "INSTRUCTOR" | "ADMIN" }` | Updates user RBAC role (`200`) |
| **Delete** | `DELETE` | `/users/:userId` | `ADMIN` | — | Soft-deletes or bans user account (`200`) |

#### Request & Response Examples

**1. Get Own Profile (`GET /api/v1/users/me`)**

```json
// Response (200 OK)
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "id": "usr_98123",
    "name": "Amina Rahman",
    "email": "student@scholarly.edu",
    "role": "STUDENT",
    "bio": "Computer Science undergraduate learning full-stack TypeScript.",
    "image": "https://res.cloudinary.com/scholarly/image/upload/avatars/usr_98123.jpg",
    "emailVerified": true,
    "createdAt": "2026-12-17T01:30:00.000Z"
  }
}

```

**2. Update Own Profile (`PATCH /api/v1/users/me`)**

```json
// Request
{
  "name": "Amina Rahman",
  "bio": "Full-stack developer & TypeScript enthusiast."
}

// Response (200 OK)
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "id": "usr_98123",
    "name": "Amina Rahman",
    "bio": "Full-stack developer & TypeScript enthusiast.",
    "updatedAt": "2026-12-17T01:35:00.000Z"
  }
}

```

**3. List All Users (`GET /api/v1/users?role=STUDENT&page=1&limit=10`)**

```json
// Response (200 OK)
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": [
    {
      "id": "usr_98123",
      "name": "Amina Rahman",
      "email": "student@scholarly.edu",
      "role": "STUDENT",
      "emailVerified": true,
      "createdAt": "2026-12-17T01:30:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 48,
    "totalPages": 5
  }
}

```

**4. Get User Details (`GET /api/v1/users/:userId`)**

```json
// Response (200 OK)
{
  "success": true,
  "message": "User details retrieved successfully",
  "data": {
    "id": "usr_98123",
    "name": "Amina Rahman",
    "email": "student@scholarly.edu",
    "role": "STUDENT",
    "emailVerified": true,
    "stats": {
      "enrolledCourses": 4,
      "completedCourses": 1,
      "certificatesEarned": 1
    },
    "createdAt": "2026-12-17T01:30:00.000Z"
  }
}

```

**5. Update User Role (`PATCH /api/v1/users/:userId/role`)**

```json
// Request
{
  "role": "INSTRUCTOR"
}

// Response (200 OK)
{
  "success": true,
  "message": "User role updated successfully",
  "data": {
    "id": "usr_98123",
    "role": "INSTRUCTOR",
    "updatedAt": "2026-12-17T01:40:00.000Z"
  }
}

```

**6. Delete / Ban User (`DELETE /api/v1/users/:userId`)**

```json
// Response (200 OK)
{
  "success": true,
  "message": "User account deactivated successfully",
  "data": {
    "id": "usr_98123",
    "isDeleted": true,
    "deletedAt": "2026-12-17T01:45:00.000Z"
  }
}

```
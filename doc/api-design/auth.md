
---

### 2.1 Authentication (`/auth`)

Powered by BetterAuth + Bcrypt, Redis-backed OTP/session management, and Google OAuth 2.0.

| CRUD | Method | Endpoint | Access | Request Body / Query | Response / Behavior |
| --- | --- | --- | --- | --- | --- |
| **Create** | `POST` | `/auth/sign-up/email` | Public | `{ name, email, password, role }` | Registers user with hashed password (`emailVerified: false`); generates & emails 6-digit OTP stored in Redis (`201`) |
| **Create** | `POST` | `/auth/verify-email-otp` | Public | `{ email, otp }` | Validates OTP against Redis; marks email verified & issues session/tokens (`200`) |
| **Create** | `POST` | `/auth/sign-in/email` | Public | `{ email, password }` | Validates credentials; returns user, access/refresh tokens & sets HTTP-only cookie (`200`) |
| **create** | `POST` | `/auth/sign-out` | Auth | — | Revokes session & refresh token in Redis/DB; clears HTTP-only cookie (`200`) |
| **Create** | `POST` | `/auth/refresh-token` | Public (Cookie / Token) | `{ refreshToken? }` (or HTTP-only cookie) | Validates refresh token, rotates token pair, and issues new access token (`200`) |
| **Create** | `POST` | `/auth/google` | Public | `{ idToken }` | Verifies Google OAuth ID token; signs in or auto-provisions user account & sets session (`200`) |
| **Create** | `POST` | `/auth/forgot-password` | Public | `{ email }` | Generates time-limited reset token/OTP in Redis and sends password reset email (`200`) |
| **Update** | `POST` | `/auth/reset-password` | Public | `{ email, token, newPassword }` | Verifies reset token/OTP, updates hashed password, and revokes existing sessions (`200`) |

#### Request & Response Examples

**1. User Registration (`POST /api/v1/auth/sign-up/email`)**

```json
// Request
{
  "name": "Amina Rahman",
  "email": "student@scholarly.edu",
  "password": "StrongPassword!2026",
  "role": "STUDENT"
}

// Response (201 Created)
{
  "success": true,
  "message": "Registration successful. Please verify your email using the OTP sent.",
  "data": {
    "id": "usr_98123",
    "name": "Amina Rahman",
    "email": "student@scholarly.edu",
    "role": "STUDENT",
    "emailVerified": false,
    "createdAt": "2026-12-17T01:30:00.000Z"
  }
}

```

**2. Verify Email OTP (`POST /api/v1/auth/verify-email-otp`)**

```json
// Request
{
  "email": "student@scholarly.edu",
  "otp": "482910"
}

// Response (200 OK)
{
  "success": true,
  "message": "Email verified successfully",
  "data": {
    "user": {
      "id": "usr_98123",
      "name": "Amina Rahman",
      "email": "student@scholarly.edu",
      "role": "STUDENT",
      "emailVerified": true
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}

```

**3. User Login (`POST /api/v1/auth/sign-in/email`)**

```json
// Request
{
  "email": "student@scholarly.edu",
  "password": "StrongPassword!2026"
}

// Response (200 OK)
// Sets Cookie: better-auth.session_token=...; HttpOnly; Secure; SameSite=Lax
{
  "success": true,
  "message": "Signed in successfully",
  "data": {
    "user": {
      "id": "usr_98123",
      "name": "Amina Rahman",
      "email": "student@scholarly.edu",
      "role": "STUDENT",
      "image": null
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "rft_9a8b7c6d5e..."
  }
}

```

**4. Logout (`POST /api/v1/auth/sign-out`)**

```json
// Response (200 OK)
// Clears Cookie: better-auth.session_token
{
  "success": true,
  "message": "Signed out successfully",
  "data": null
}

```

**5. Refresh Token (`POST /api/v1/auth/refresh-token`)**

```json
// Request (Optional if sent via HTTP-only cookie)
{
  "refreshToken": "rft_9a8b7c6d5e..."
}

// Response (200 OK)
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsNew...",
    "refreshToken": "rft_1x2y3z4w5v..."
  }
}

```

**6. Google Login (`POST /api/v1/auth/google`)**

```json
// Request
{
  "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6..."
}

// Response (200 OK)
{
  "success": true,
  "message": "Authenticated with Google successfully",
  "data": {
    "user": {
      "id": "usr_98124",
      "name": "Amina Rahman",
      "email": "student@scholarly.edu",
      "role": "STUDENT",
      "emailVerified": true,
      "provider": "GOOGLE"
    },
    "isNewUser": false,
    "accessToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}

```

**7. Forgot Password (`POST /api/v1/auth/forgot-password`)**

```json
// Request
{
  "email": "student@scholarly.edu"
}

// Response (200 OK)
{
  "success": true,
  "message": "If an account exists for this email, a reset link or OTP has been sent.",
  "data": null
}

```

**8. Reset Password (`POST /api/v1/auth/reset-password`)**

```json
// Request
{
  "email": "student@scholarly.edu",
  "token": "rst_8f92a1c4e7...",
  "newPassword": "NewStrongPassword!2026"
}

// Response (200 OK)
{
  "success": true,
  "message": "Password reset successfully. Please sign in with your new password.",
  "data": null
}

```

---

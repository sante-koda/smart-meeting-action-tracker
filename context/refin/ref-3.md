# Unit 32 — Authentication & Identity Management (Clerk Integration)

read `context/AGENTS.md` before starting
---

# Goal

Replace the custom authentication implementation with Clerk while preserving SMAT's existing multi-tenant authorization, Role-Based Access Control (RBAC), audit logging, invitation workflow, and workspace isolation. Clerk will become the single source of truth for user identity, while Django REST Framework remains the authoritative source for permissions, project membership, and business logic.

---

# Design

## Architectural Responsibilities

The authentication architecture is intentionally divided into two independent layers.

### Identity Layer (Clerk)

Responsible for:

* User registration
* User login
* Email verification
* Password management
* Session management
* JWT generation
* OAuth providers (future)
* Multi-factor authentication (future)
* Account recovery
* Device/session management

Clerk must never make authorization decisions regarding SMAT resources.

---

### Authorization Layer (Django)

Responsible for:

* Project membership
* Workspace isolation
* Project invitations
* Role-Based Access Control (RBAC)
* Leader permissions
* Member permissions
* Audit logging
* Tenant validation
* API authorization
* Resource ownership

The backend must never trust frontend role information and must validate every request using the authenticated Clerk identity combined with internal project membership records.

---

## Authentication Flow

```text
User

↓

Visits SMAT

↓

Clerk Sign In / Sign Up

↓

Email Verification

↓

Authenticated Session

↓

Next.js retrieves Clerk JWT

↓

Authorization: Bearer <JWT>

↓

Django Authentication Middleware

↓

Verify Clerk JWT

↓

Locate Local User

↓

Validate Workspace Membership

↓

RBAC Authorization

↓

Business Logic Execution
```

---

## Invitation Flow

The invitation system remains an internal SMAT feature.

```text
Leader

↓

Invite User

↓

ProjectInvitation Created

↓

Invitation Email

↓

User Registers with Clerk

↓

Email Verified

↓

Backend compares Clerk Email
against Invitation Email

↓

Membership Created

↓

Invitation Marked Accepted

↓

Workspace Access Granted
```

No password or email verification logic should exist inside Django.

---

## Local User Model

The existing custom authentication fields are removed.

The local User model becomes an identity mapping table.

Required fields:

```text
id

clerk_user_id

email

display_name

avatar_url

is_active

created_at

updated_at
```

The following fields must be removed if present:

* password
* password hash
* refresh token
* access token
* verification token
* reset token
* login attempt counters
* authentication sessions

Authentication credentials exist exclusively inside Clerk.

---

## Backend Authentication Principle

Every API request must follow this sequence:

1. Receive Clerk JWT
2. Verify JWT signature
3. Validate issuer
4. Validate audience
5. Extract Clerk User ID (`sub`)
6. Locate local User record
7. Attach User to `request.user`
8. Continue through RBAC and permission middleware

No endpoint may trust frontend-provided user identifiers.

---
# Implementation

## 1. Clerk Project Initialization

### Objective

Replace the custom authentication system with Clerk while preserving the existing authorization architecture.

### Implementation

* Install the latest Clerk CLI.
* Authenticate using `clerk auth login`.
* Initialize the existing Next.js project using:

```bash
clerk init --app app_3FrJFSix5E2pF4OkWVbVCNi3qR5
```

The CLI must:

* Detect Next.js automatically.
* Install `@clerk/nextjs`.
* Configure ClerkProvider.
* Create middleware.
* Configure environment variables.
* Configure authentication routes.

After initialization:

```bash
clerk doctor
```

must complete successfully.

---

## 2. Environment Configuration

Create the following environment files

```
.env.local

.env.development

.env.staging

.env.production
```

Each contains

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=

CLERK_SECRET_KEY=

CLERK_WEBHOOK_SECRET=

NEXT_PUBLIC_API_URL=

NEXT_PUBLIC_SUPABASE_URL=

NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

The following rules are mandatory:

* Never expose `CLERK_SECRET_KEY`
* Only `NEXT_PUBLIC_*` variables may reach the browser.
* Production secrets are injected by the deployment platform.

---

## 3. Next.js Integration

Verify

```
middleware.ts
```

contains

```ts
export const config = {
 matcher: [
   "/((?!.*\\..*|_next).*)",
   "/",
   "/(api|trpc)(.*)",
   "/__clerk/:path*",
 ]
}
```

Requirements

* `ClerkProvider` must be inside `<body>`.
* `auth()` must always be awaited.
* Never use `@clerk/clerk-react`.
* Only use `@clerk/nextjs`.

---

## 4. Authentication Pages

Replace the existing authentication implementation with Clerk.

The following routes become Clerk powered:

```
/sign-in

/sign-up

/sso

/forgot-password

/verify-email
```

The application's existing design system must remain unchanged.

Only the authentication engine changes.

---

## 5. Navigation Integration

Landing page

When signed out show

```
Sign In

Register
```

When signed in show

```
Dashboard

Projects

Notifications

User Avatar
```

The User Avatar uses

```
<UserButton />
```

---

## 6. Django Integration

This is where our spec differs from Clerk's.

Django no longer authenticates users.

Instead it validates Clerk JWTs.

Authentication flow

```
Browser

↓

Clerk

↓

JWT

↓

Next.js

↓

Authorization Header

↓

Django

↓

Verify JWT

↓

Load User

↓

RBAC

↓

API
```

Django owns

* permissions
* RBAC
* workspace membership
* project roles
* audit logs
* task permissions

Clerk owns

* login
* registration
* password reset
* MFA
* sessions
* email verification

---

## 7. User Synchronization

Whenever

```
user.created

user.updated

user.deleted
```

fires inside Clerk

a webhook updates

```
users_user
```

table.

Fields

```
clerk_user_id

email

first_name

last_name

avatar_url

status

last_login
```

The Clerk User ID becomes the permanent identity key.

---

## 8. Invitation Flow

This section completely replaces your old UUID invitation system.

Leader

↓

Invite member

↓

Store pending invitation

↓

Email sent

↓

Member creates Clerk account

↓

Webhook verifies email

↓

Pending invitation found

↓

Member automatically joins workspace

↓

Role assigned

↓

Audit Log created

Unlike the old design, invitations are linked to the Clerk identity after signup rather than before account creation.

---

## 9. Authorization

Clerk NEVER determines permissions.

Only Django decides

```
Leader

Member

Admin
```

Every API request performs

```
JWT Verification

↓

Workspace Membership

↓

Role Check

↓

Permission Check

↓

Endpoint
```

---

## 10. Audit Logging

Every authentication event creates immutable audit records.

Events include

* Login
* Logout
* Registration
* Password Reset
* MFA Enabled
* Session Revoked
* Invitation Accepted
* Organization Joined

---

## 11. Security Requirements

Mandatory

* HttpOnly cookies
* HTTPS only
* CSRF enabled
* SameSite=Lax
* Session expiration
* JWT verification
* Webhook signature verification
* Replay attack prevention
* Secure logout

---

## 12. Testing

The Clerk CLI verification

```
clerk doctor
```

must pass.

Automated integration tests verify

* Registration
* Login
* Logout
* Expired JWT
* Invalid JWT
* Revoked Session
* Protected API
* Invitation acceptance
* RBAC
* Multi-tenancy
* Webhook synchronization

---

## Verification Checklist

✓ Clerk CLI initialized successfully

✓ `clerk doctor` passes

✓ Authentication pages use Clerk

✓ Existing UI preserved

✓ Django validates Clerk JWTs

✓ Webhooks synchronize users

✓ Invitations work correctly

✓ RBAC enforced by Django

✓ Audit logs generated

✓ Multi-tenant isolation preserved

✓ Session revocation works

✓ Protected APIs reject invalid tokens

---
# Dependencies (Packages to Install)

## Frontend

```bash
npm install @clerk/nextjs
```

Optional (future):

```bash
npm install @clerk/themes
```

---

## Backend

```bash
pip install PyJWT cryptography requests cachetools svix
```

Where:

* **PyJWT** — JWT decoding and validation
* **cryptography** — Signature verification
* **requests** — Fetch Clerk JWKS
* **cachetools** — Cache public keys to reduce network calls
* **svix** — Verify Clerk webhook signatures

---

# Verification Checklist

## Authentication

* [ ] Users can register using Clerk.
* [ ] Users can sign in using Clerk.
* [ ] Email verification is enforced before protected access.
* [ ] Clerk sessions persist correctly across page refreshes.
* [ ] Users can securely sign out.

---

## Backend Identity

* [ ] Every authenticated request verifies the Clerk JWT.
* [ ] Invalid or expired JWTs return `401 Unauthorized`.
* [ ] Local User records are automatically created on first login.
* [ ] Local User records synchronize profile changes from Clerk.
* [ ] Webhook signatures are verified before processing.

---

## Authorization

* [ ] Project membership is validated for every protected request.
* [ ] RBAC restrictions remain fully enforced.
* [ ] Cross-workspace access is blocked with `403 Forbidden`.
* [ ] Resource ownership checks remain unchanged.

---

## Invitations

* [ ] Invitation emails must exactly match the authenticated Clerk email.
* [ ] Accepted invitations create ProjectMember records.
* [ ] Expired invitations return `410 Gone`.
* [ ] Invitations cannot be reused after acceptance.

---

## Security

* [ ] JWT signature validation succeeds.
* [ ] JWT issuer and audience are validated.
* [ ] Backend never trusts frontend user or role information.
* [ ] Webhook verification rejects invalid signatures.
* [ ] Authentication and authorization responsibilities remain clearly separated.

---

## Integration

* [ ] Existing dashboard pages render correctly after authentication.
* [ ] All protected frontend routes require a valid Clerk session.
* [ ] All DRF endpoints accept Clerk Bearer tokens.
* [ ] Existing Celery workers, audit logs, AI processing, and workspace isolation continue to function without modification.
* [ ] End-to-end tests in **Unit 31** pass using Clerk-based authentication.

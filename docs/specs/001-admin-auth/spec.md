# Spec 001: Admin auth

- **Status**: in-progress
- **Date**: 2026-12-02
- **Owner**: Kidplanner
- **Requirements**: FR-G01, Q-10, NFR-06, NFR-07
- **ADRs**: D-09, D-18, D-23, D-29

## Problem and context

Admins need to manage groups, children and tasks, so they must sign in before using the admin area. The app is an installed PWA that talks to an API on a different origin, so authentication must work with an `Authorization: Bearer` header and without cross-site cookies (D-23). Sign-in must stay portable, keep minors' and admins' data in the EU (NFR-06, NFR-07) and avoid passwords (FR-G01, Q-10).

## Objective

An admin can sign in with Google (one tap through Google Identity Services) or with a 6-digit email one-time code, receive a revocable session, keep it for the browser session and sign out.

## User stories

- As an admin, I want to sign in with my Google account without leaving the PWA, so that access is fast and passwordless.
- As an admin without Google, I want to receive a 6-digit code by email, so that I can sign in without a password.
- As an admin, I want my session to survive a page reload, so that I do not sign in again while the browser stays open.
- As an admin, I want to sign out, so that the session is revoked on the device.

## Scope

### In scope

- Google sign-in with a Google ID Token obtained through Google Identity Services (no redirect).
- Email sign-in with a 6-digit one-time code valid for 5 minutes (Q-10).
- Server-side sessions stored in PostgreSQL, returned as a bearer token.
- Session persistence in memory or `sessionStorage`; never `localStorage`.
- Sign-out that revokes the current session.
- CORS for the frontend origin with `Authorization` and `Content-Type`.
- Transactional email through Scaleway TEM (D-29).

### Out of scope

- Groups, memberships and their permissions (FR-G02 to FR-G07).
- Child authentication with a login code (D-10).
- Password or magic-link sign-in.
- Account profile editing and account deletion.
- Native Google sign-in SDKs; only the web Google Identity Services flow.

## Acceptance criteria

All scenarios reference FR-G01 unless stated otherwise.

### Scenario 1: Google sign-in

- **Given** an admin with a valid Google account and the frontend origin registered as an authorized JavaScript origin
- **When** the admin completes Google Identity Services and sends the ID Token to the API
- **Then** the API verifies the token, creates or finds the `user` row and returns a session token in the `set-auth-token` header
- **And** the SPA stores the token in memory or `sessionStorage` and sends it as `Authorization: Bearer ...`

### Scenario 2: Invalid Google token

- **Given** an expired or tampered Google ID Token
- **When** the admin submits it to the API
- **Then** the API rejects the request with `401` and does not create a session

### Scenario 3: Email one-time code request

- **Given** an admin that enters an email address
- **When** the admin requests a code
- **Then** the API sends a 6-digit code by email through Scaleway TEM (D-29)
- **And** the code expires after 5 minutes and can be used once (Q-10)

### Scenario 4: Email sign-in with a valid code

- **Given** a valid, unexpired and unused code for the email
- **When** the admin submits the code
- **Then** the API creates or finds the `user` row and returns a session token
- **And** the code is marked as used

### Scenario 5: Email sign-in with an invalid code

- **Given** an expired, already used or wrong code
- **When** the admin submits it
- **Then** the API rejects the request with `401` and no session is created

### Scenario 6: Session persistence

- **Given** a signed-in admin on the PWA
- **When** the admin reloads the page while the browser stays open
- **Then** the SPA restores the token from `sessionStorage` and the admin area loads
- **And** the token is never written to `localStorage` (D-09)

### Scenario 7: Sign-out

- **Given** a signed-in admin
- **When** the admin signs out
- **Then** the API deletes the session row
- **And** the SPA clears the token and redirects to sign-in
- **And** a later request with the old token returns `401`

### Scenario 8: Unauthenticated request

- **Given** no session token or an expired session token
- **When** the admin requests a protected admin endpoint
- **Then** the API returns `401` and the SPA redirects to sign-in

## Design

- Screens: `docs/designs/001-admin-auth/` (sign-in, responsive). The screen has a switch between admin and kid sign-in (see FR-K01).
- Scope here: the admin path only. The kid path stays disabled until spec 009 (`kids-app`) enables it.

## Documentation impact

- `requirements.md`: no change; FR-G01 and Q-10 already cover the flow.
- `domain-model.md`: no change; the Better Auth tables (`user`, `session`, `account`, `verification`) are already documented.
- `decisions.md`: no change; D-09, D-23 and D-29 already cover the choices. Add a new ADR only if implementation reveals a new technical decision.

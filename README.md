# MERN App

A full-stack MERN application featuring user onboarding (email/password and OTP), 2FA, KYC, tasks with proof review, in-app wallet with token rewards, withdrawals, admin panel, and real-time notifications.

## Setup

1. Backend
- Copy `server/.env.example` to `server/.env` and fill values.
- Install deps and run dev:
  ```bash
  cd server
  npm install
  npm run dev
  ```

2. Frontend
- Copy `client/.env.example` to `client/.env` and adjust API URL.
- Install deps and run dev:
  ```bash
  cd client
  npm install
  npm run dev
  ```

MongoDB must be reachable via `MONGO_URI`.

## Scripts
- `server`: `npm run dev`, `npm run build`, `npm start`, `npm run lint`
- `server`: `npm run ts-node src/scripts/seedAdmin.ts` to create a superadmin
- `client`: `npm run dev`, `npm run build`, `npm run preview`

## API
Swagger-style docs not included; key endpoints are grouped under:
- `/api/auth` (signup, signin, otp, 2fa, refresh, logout, password reset)
- `/api/users` (profile, KYC upload)
- `/api/tasks` (list, submit, my submissions)
- `/api/wallet` (balance, transactions, withdraw)
- `/api/tickets` (list/create/message)
- `/api/notifications` (list, mark read)
- `/api/payments` (packages, checkout, webhooks)
- `/api/admin` (users, kyc, packages, tasks, submissions, withdrawals, analytics, broadcast)

## Security
- JWT access/refresh with rotation and revoke, rate limiting, helmet, input validation via zod.
- File uploads via multer with MIME filtering.
- Socket.io for notifications.

## Notes
- Stripe webhook is simplified; add signature verification for production.
- Replace the token economy logic as needed.
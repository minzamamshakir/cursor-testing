# Server API

Base URL: `/api`

- Auth: `/auth/signup`, `/auth/signin`, `/auth/request-otp`, `/auth/verify-otp`, `/auth/enable-2fa`, `/auth/verify-2fa`, `/auth/refresh`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/logout`
- Users: `/users/me` (GET, PUT), `/users/me/kyc` (POST multipart field `docs`)
- Tasks: `/tasks` (GET), `/tasks/:taskId/submit` (POST multipart field `proofs`), `/tasks/submissions/me` (GET)
- Wallet: `/wallet/balance` (GET), `/wallet/transactions` (GET), `/wallet/withdraw` (POST)
- Notifications: `/notifications` (GET), `/notifications/mark-read` (POST)
- Tickets: `/tickets` (GET, POST), `/tickets/:id/message` (POST)
- Payments: `/payments/packages` (GET), `/payments/create-checkout-session` (POST), `/payments/stripe/webhook` (POST), `/payments/crypto/manual-intent` (POST)
- Leaderboard: `/leaderboard/top` (GET)
- Admin: `/admin/users` (GET), `/admin/kyc/:userId/verify` (POST), `/admin/kyc/:userId/reject` (POST), `/admin/packages` (GET, POST), `/admin/packages/:id` (PUT), `/admin/tasks` (POST), `/admin/tasks/submissions` (GET), `/admin/tasks/submissions/:id/approve` (POST), `/admin/tasks/submissions/:id/reject` (POST), `/admin/withdrawals` (GET), `/admin/withdrawals/:id/approve` (POST), `/admin/withdrawals/:id/reject` (POST), `/admin/analytics/summary` (GET), `/admin/broadcast` (POST)

Auth headers: `Authorization: Bearer <accessToken>` for protected routes.

Multipart uploads use field names `docs` for KYC and `proofs` for submissions.
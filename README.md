Short Demo video:
https://www.loom.com/share/0e4e43e4ed0c4cbebb617df185a33456

# PaySplit Web

PaySplit is a salary management web app for planning how income is divided between savings wallets and external bank beneficiaries. Users can set up salary details, create split rules, and review wallet balances and transaction activity.

## Features

- Account creation, email verification, sign-in, and identity verification
- Salary and payday setup
- Wallets for organizing savings, including optional target amounts
- Bank beneficiary management
- Fixed-amount and percentage-based split rules with allocation checks
- Dashboard, transaction history, statement export, and printable receipts
- Notification preferences and profile settings
- Responsive desktop and mobile navigation

## Requirements

- Node.js and npm
- Access to a PaySplit API server

This repository contains the frontend. It expects a compatible API server for authentication, onboarding, wallets, beneficiaries, split rules, transactions, and account data.

## Setup

1. Clone the repository and enter the project directory:

   ```bash
   git clone https://github.com/mstandfo/paysplit-web.git
   cd paysplit-web
   ```

2. Install dependencies:

   ```bash
   npm ci
   ```

3. Create a local environment file:

   ```bash
   cp .env.example .env.local
   ```

4. The checked-in example points to the development API. To use a local backend, set `VITE_API_URL` in `.env.local` to that server's base URL, including any API prefix it uses. The frontend appends paths such as `/auth/login` and `/wallets` to this value, so don't add a trailing slash.

   Use the URL and port configured by your API server. If the API runs on another origin, it must allow requests from the frontend origin through CORS.

## Run locally

Start the Vite development server:

```bash
npm run dev
```

Open the local URL printed by Vite, typically `http://localhost:5173`.

Useful project commands:

```bash
npm run build    # Type-check and create the production build in dist/
npm run preview  # Serve the production build locally
npm run lint     # Run ESLint
```

## Application overview

- `/` — public landing page
- `/login` and `/signup` — account access and registration
- `/kyc` — identity verification and liveness steps
- `/dashboard` — salary account, allocation overview, setup checklist, and recent activity
- `/transactions` — searchable transaction history, CSV export, and receipts
- `/wallets` and `/beneficiaries` — manage internal savings destinations and external bank accounts
- `/split-rules` — configure and manage salary allocation rules
- `/notifications` and `/settings` — notification preferences, profile, salary, and password settings
- `/admin` — standalone visual admin prototype with sample users, activity, wallets, and settings; controls do not connect to live admin or payment services

Authenticated routes are protected by the router. Users complete identity verification before entering the main app.

## Implementation approach

The app is a single-page React application written in TypeScript and bundled with Vite. React Router handles page navigation. TanStack Query loads server data, caches requests, and refreshes affected views after mutations. Forms use React Hook Form with Zod schemas for validation.

API calls are centralized in `src/api/client.ts`. It sends JSON or multipart form requests to `VITE_API_URL`, attaches the stored bearer token, and converts failed responses into user-facing errors. Tokens are kept in `sessionStorage` by default and in `localStorage` when a user chooses to be remembered.

Page components live in `src/pages`, shared layout and UI elements live in `src/components`, and API request and response types live in `src/api`. The app expects the backend to enforce authorization and validate all financial operations; frontend validation is for usability and does not replace server-side checks.

## Deployment

The project can be deployed to Vercel or another static hosting provider that supports Vite single-page applications. Configure `VITE_API_URL` in the deployment environment, build with `npm run build`, and publish the generated `dist/` directory. `vercel.json` rewrites application routes to `index.html` so direct links to frontend routes continue to work.

`VITE_*` values are embedded into the browser build. Store only public configuration such as the API base URL there; never put API secrets or private keys in frontend environment variables.

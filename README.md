# Horizon Bank

Horizon Bank is a personal banking dashboard built with Next.js. It lets users connect external bank accounts, view balances and transactions, and initiate account transfers from one place.

## Features

- Email-based sign up and sign in
- Dashboard with account balances and recent transactions
- Bank account linking through Plaid
- Linked-bank management
- Transaction history with category breakdowns
- Payment transfers powered by Dwolla
- Appwrite-backed user and account data
- Sentry error monitoring in production

## Tech stack

- Next.js 15 with the App Router
- React 19 and TypeScript
- Tailwind CSS 4
- Appwrite for application data and authentication support
- Plaid for bank connections
- Dwolla for transfers
- Radix UI, Recharts, React Hook Form, and Zod

## Requirements

- Node.js 20 or newer
- pnpm
- Appwrite, Plaid, and Dwolla credentials for connected-bank and transfer features

## Getting started

Install dependencies:

```bash
pnpm install
```

Create a local environment file:

```bash
cp .env.example .env
```

If `.env.example` is not present in your checkout, create `.env` manually with the variables listed below. Never commit secrets or your local `.env` file.

Start the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment variables

The application reads these values from `.env`:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APPWRITE_ENDPOINT` | Appwrite API endpoint |
| `NEXT_PUBLIC_APPWRITE_PROJECT` | Appwrite project ID |
| `NEXT_APPWRITE_KEY` | Appwrite server API key |
| `PLAID_CLIENT_ID` | Plaid client ID |
| `PLAID_SECRET` | Plaid secret |
| `SENTRY_AUTH_TOKEN` | Optional token used for Sentry build integration |

Configure the corresponding Appwrite database, collections, Plaid environment, and Dwolla settings before testing live bank linking or transfers. Keep all server-only credentials private.

## Available scripts

```bash
pnpm dev      # Start the development server
pnpm build    # Create a production build
pnpm start    # Run the production build
pnpm lint     # Run ESLint
```

## Application routes

- `/sign-in` — sign in
- `/sign-up` — create an account
- `/` — banking dashboard
- `/my-banks` — manage linked banks
- `/payment-transfer` — create a transfer
- `/transaction-history` — review transactions

## Project structure

```text
src/
├── app/       # Routes, layouts, global styles, and instrumentation
└── modules/   # Feature modules, server actions, components, schemas, and utilities
```

Feature code is organized by domain under `src/modules`, including authentication, bank connections, bank accounts, transactions, transfers, and shared core components.

## Deployment

Build and run the production application with:

```bash
pnpm build
pnpm start
```

Set the required environment variables in the deployment platform. For production deployments, also configure Sentry and use production credentials for each banking provider.

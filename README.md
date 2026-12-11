# Horizon Bank

Horizon Bank is a personal banking dashboard built with Next.js. It lets users connect external bank accounts, view balances and transactions, and initiate account transfers from one place.

## Features

- Email-based sign up and sign in
- Dashboard with account balances and recent transactions
- Bank account linking through Plaid
- Linked-bank management
- Transaction history with category breakdowns
- Instant account transfers backed by an Appwrite ledger (simulation)
- Appwrite-backed user and account data
- Sentry error monitoring in production

## Tech stack

- Next.js 15 with the App Router
- React 19 and TypeScript
- Tailwind CSS 4
- Appwrite for application data and authentication support
- Plaid for bank connections
- Dwolla for linked bank funding sources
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

| Variable                        | Purpose                                          |
| ------------------------------- | ------------------------------------------------ |
| `NEXT_PUBLIC_APPWRITE_ENDPOINT` | Appwrite API endpoint                            |
| `NEXT_PUBLIC_APPWRITE_PROJECT`  | Appwrite project ID                              |
| `NEXT_APPWRITE_KEY`             | Appwrite server API key                          |
| `PLAID_CLIENT_ID`               | Plaid client ID                                  |
| `PLAID_SECRET`                  | Plaid secret                                     |
| `SENTRY_AUTH_TOKEN`             | Optional token used for Sentry build integration |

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

## Transfer simulation

Transfer Funds simulates transfers entirely in Appwrite. No real money moves and the transfer action does not call Dwolla or Plaid payment APIs. It supports your own linked accounts and other registered recipients using their email and account shareable ID.

Each transfer atomically changes both accounts' local balance adjustments and writes a debit and credit linked to one transfer ID. Amounts are handled in cents, with a USD 5 minimum. Retrying the same request cannot apply it twice. Plaid balances remain the baseline; local adjustments are added for display and retained across synchronization. Imported history is preserved. Transfer notes appear in the history.

Set up optional columns and the private `local_transfers` table with `node --env-file=.env scripts/setup-local-transfers.cjs`. The setup command is idempotent and waits for columns to become available. The server key needs table/column management for setup, and row/transaction access at runtime. Existing account and transaction tables are preserved. Appwrite must support TablesDB atomic transactions; unsupported servers fail the transfer instead of writing partial results.

To verify: transfer USD 5 from checking to savings, check both balances and histories, reload, and verify again after Plaid synchronization. Repeat the same request ID to verify idempotency; reject insufficient funds, a mismatched recipient, and a source account not owned by the signed-in user.

The dashboard total sums the adjusted balances of the signed-in user's accounts in integer cents. Moving funds between their own accounts changes each account but preserves the total; sending to another user reduces it and receiving increases it. Imported transaction history is not added to the Plaid baseline again, avoiding double counting.

## Transfer verification

Run `pnpm test` for the unit, server-rendering and DOM interaction tests, and `pnpm run typecheck` for TypeScript checks. DOM tests exercise the real form controls, submission state, destination switching, retry keys and stale history responses.

The opt-in integration test connects those real React components and transfer actions to the Appwrite database configured in `.env`. It supplies the signed-in user context in the test harness, so it does not validate browser login or the Next.js server-action transport. It verifies a USD 5 transfer, both persisted balances, debit/credit rows in the history component, and persistence after remounting. A compensating transfer restores the starting balances in `finally`; the paired test movements remain in history. Run only against a development database with two linked accounts and sufficient funds.

In PowerShell:

```powershell
$env:RUN_TRANSFER_INTEGRATION = "1"
pnpm run test:transfers:integration
```

Without the opt-in variable the integration test is skipped. These DOM checks do not replace manual visual review in a connected browser.

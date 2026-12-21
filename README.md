# LearnLoop

LearnLoop is a small, extensible learning portal built with Next.js, Express,
PostgreSQL 16, and Prisma. Free and Pro remain free demo plans. Premium is a
**€1/month EUR subscription** processed through Stripe Billing.

## Deploy with Portainer

1. Put this repository in a Git repository that Portainer can access.
2. In Portainer, choose **Stacks → Add stack → Repository**, enter the Git
   repository URL and branch, and set `docker-compose.yml` as the Compose path.
   Portainer builds the frontend and backend images from the checked-out source;
   no separate image build or manual build step is needed.
3. Set the environment variables from `.env.example` in the Stack's environment
   variable editor. For public HTTPS deployment, set `NEXT_PUBLIC_API_URL` to
   your HTTPS API hostname and `FRONTEND_ORIGIN` to the exact HTTPS frontend
   origin. Route the API hostname to the backend with Cloudflare Tunnel or an
   HTTPS reverse proxy; do not point browser requests at the backend's plain
   HTTP port. Configure Clerk and set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and
   `CLERK_SECRET_KEY`. Set `DATABASE_URL` to use the same
   database name, user, and password as the `POSTGRES_*` variables (URL-encode
   any special characters in the password). Seed accounts now use email
   addresses rather than passwords; they are linked when the corresponding
   verified Clerk account signs in.
4. Deploy the stack. Compose waits for Postgres to become healthy, then the
   backend applies Prisma migrations, inserts the demo content if missing, and
   starts the API.

For example, with `learn.example.com` as the frontend and
`api-learn.example.com` as the API, use
`NEXT_PUBLIC_API_URL=https://api-learn.example.com` and
`FRONTEND_ORIGIN=https://learn.example.com`. PostgreSQL has no published host
port. 

> **Compose source requirement:** a Portainer stack pasted into the Web editor
> has no access to this project's Docker build contexts. Use Portainer's Git
> repository deployment so it can build the included Dockerfiles. The compose
> file is also suitable for `docker compose up --build` on a machine with the
> repository.

## Run locally

Requirements: Docker Compose (or Node.js 22+ and PostgreSQL 16).

```sh
cp .env.example .env
# Set Clerk, DATABASE_URL, NEXT_PUBLIC_API_URL and FRONTEND_ORIGIN in .env.
docker compose up --build
```

For local development, install dependencies with `npm install`. To use the
Compose-managed database without making it publicly reachable, run
`docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db`;
the development overlay binds PostgreSQL to loopback port `54329` only. In
`.env`, set `DATABASE_URL` to
`postgresql://learnloop:<your-db-password>@127.0.0.1:54329/learnloop?schema=public`,
`NEXT_PUBLIC_API_URL=http://localhost:4000`, and
`FRONTEND_ORIGIN=http://localhost:3000`. Then run `npm run db:migrate`,
`npm run db:seed`, and `npm run dev`. The frontend runs at
`http://localhost:3000` and the API at `http://localhost:4000`. The development
overlay is separate from the production stack, whose database has no published
host port. In the production Compose stack the backend applies migrations and
seeds automatically.

## Demo accounts

Seeded demo accounts use email addresses configured by the deployment. Users
create or sign in to those accounts through Clerk. Seed users are created only
when the corresponding email does not exist; the seed process does not overwrite
existing plans or roles. The first verified Clerk sign-in links the local
account by email. In production the Premium demo account is kept on the Free
plan; only a verified Stripe subscription grants Premium to regular users.

## Languages

The site supports English and Spanish at `/en` and `/es`. The first visit to
the root path uses the browser language when it is Spanish, otherwise English.
The language switcher saves your choice and keeps you on the same page. Interface
and legal-page text is translated; lesson content stored in the database
(including seeded lessons) remains in the language it was authored in.

## Plans and content gating

- **Free (€0):** three introductory lessons.
- **Pro (€0):** all nine lessons, quizzes, and lesson PDF downloads.
- **Premium (€1/month EUR):** everything available in Pro, plus workshops and
  a completion certificate.

The seed labels three lessons for each track using `requiredPlan`. Free accounts
can read the three Free lessons; Pro and Premium can read all nine. The API
checks the authenticated user's plan before returning lesson content, and the
dashboard hides locked lessons and offers an upgrade link. Quiz and PDF
endpoints require Pro or Premium, and workshops and certificates require
Premium. Selecting Free or Pro keeps the demo checkout. Premium uses Stripe
Checkout in subscription mode; a signed webhook updates local access only after
Stripe confirms an active or trialing subscription.

An admin can create lessons and select a track (`requiredPlan`) from `/admin`.
Clerk authenticates users and issues session tokens. The Express API verifies
the Clerk bearer token, then links the Clerk user to its Prisma record by a
verified email address. Existing plans, roles, progress, and Stripe billing
fields remain in PostgreSQL.

## Stripe Premium billing

1. Start in Stripe test mode. Create a **Premium** product with a recurring
   **€1.00 EUR monthly** price, then copy its `price_...` ID.
2. Set these server-side values in Portainer (never in frontend variables or
   committed files):
   - `STRIPE_SECRET_KEY`: a test secret key for testing; use a restricted key
     with Checkout Sessions write, Prices read, Subscriptions read, and Billing
     Portal Sessions write permissions.
   - `STRIPE_PREMIUM_PRICE_ID`: the recurring Premium price ID.
   - `STRIPE_WEBHOOK_SECRET`: the signing secret for the webhook endpoint below.
3. Add a Stripe webhook endpoint at
   `https://<api-host>/api/stripe/webhook`. Subscribe it to
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`,
   `customer.subscription.created`, `customer.subscription.updated`,
   `customer.subscription.deleted`, `customer.subscription.paused`,
   `customer.subscription.resumed`, `invoice.paid`, and
   `invoice.payment_failed`. Set its API version to
   `2026-12-16.endive`. Copy the endpoint's `whsec_...` signing secret
   into `STRIPE_WEBHOOK_SECRET`.
4. Enable the Stripe Customer Portal and allow customers to view/download
   invoices, update payment methods, and cancel subscriptions. LearnLoop's
   **Manage subscription and invoices** button opens that portal. Stripe
   Billing creates the recurring invoices for the subscription.
5. Redeploy and test with Stripe test-mode payment details before switching to
   live keys and a live-mode Price ID. The checkout success page does not grant
   access; webhook confirmation does.

The backend records processed webhook event IDs to make retries safe. Premium
access is removed when a subscription is no longer active or trialing. Before
launching live payments, also decide how the business will respond to refunds,
disputes, and early-fraud warnings; those need explicit operational handling.

Because the business is in the UK and expects EU customers, review VAT
registration and whether the €1 price is VAT-inclusive before going live.
Stripe Tax does not collect VAT merely because it is enabled; registrations
and product/price tax settings must also be configured. This starter does not
enable automatic tax by default.

## Environment variables

See [.env.example](./.env.example). Never commit a populated `.env` file.


--
Notes for future.
Since LearnLoop is a small Next.js app, a lightweight translation setup is enough now; consider next-intl if the number of pages or languages grows.

Next
-paddle integration .. https://sandbox-vendors.paddle.com/onboarding/get-started
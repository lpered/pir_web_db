# LearnLoop

LearnLoop is a small, extensible learning portal built with Next.js, Express,
PostgreSQL 16, and Prisma. The pricing page uses Paddle.js for localized price
previews and overlay checkout. The backend verifies Paddle notifications,
mirrors customer and subscription state, and exposes the Paddle customer portal.
Legacy Stripe routes and records are retained and are not used by the Paddle
pricing page.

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
plan; verified Paddle subscriptions grant paid plan access to regular users.

## Languages

The site supports English and Spanish at `/en` and `/es`. The first visit to
the root path uses the browser language when it is Spanish, otherwise English.
The language switcher saves your choice and keeps you on the same page. Interface
and legal-page text is translated; lesson content stored in the database
(including seeded lessons) remains in the language it was authored in.

## Plans and content gating

- **Starter (free):** three introductory lessons.
- **Pro:** €1/month or €10/year; all nine lessons, quizzes, and lesson PDF
  downloads.
- **Advanced:** €5/month or €50/year; everything available in Pro, plus
  workshops and a completion certificate.

Paid plans include a seven-day free trial. The UK prices use the same amounts
in GBP, Ireland uses EUR, and other countries use USD. Australia uses the
worldwide USD pricing rather than an AUD override.

The seed labels three lessons for each track using `requiredPlan`. Free accounts
can read the three Starter lessons; Pro and Advanced can read all nine. The API
checks the authenticated user's plan before returning lesson content, and the
dashboard hides locked lessons and offers an upgrade link. Quiz and PDF
endpoints require Pro or Advanced, and workshops and certificates require
Advanced. The pricing page offers monthly and annual billing for Pro and
Advanced, with a seven-day free trial configured on the Paddle prices.

An admin can create lessons and select a track (`requiredPlan`) from `/admin`.
Clerk authenticates users and issues session tokens. The Express API verifies
the Clerk bearer token, then links the Clerk user to its Prisma record by a
verified email address. Existing plans, roles, progress, and legacy Stripe
billing fields remain in PostgreSQL.

## Paddle pricing page

Set the following public Paddle.js configuration in `.env` before building the
frontend. These values are baked into the Next.js client bundle; the client-side
token and price IDs are intended for browser use. Never put a Paddle server API
key in a `NEXT_PUBLIC_` variable.

- `NEXT_PUBLIC_PADDLE_ENVIRONMENT=sandbox`
- `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`: a sandbox client-side token beginning with
  `test_`
- `NEXT_PUBLIC_PADDLE_PRICE_PRO_MONTH` and `NEXT_PUBLIC_PADDLE_PRICE_PRO_YEAR`
- `NEXT_PUBLIC_PADDLE_PRICE_ADVANCED_MONTH` and
  `NEXT_PUBLIC_PADDLE_PRICE_ADVANCED_YEAR`

The pricing page previews prices with Paddle and opens the exact selected price
in a one-page overlay. Starter links to free account creation. Set the default
payment link in **Paddle → Checkout → Checkout settings** to a checkout page on
your own domain. Sandbox checkout can use an unapproved domain; live checkout
requires an approved domain. Set the environment variable to `production` and
use a matching live client-side token only when intentionally switching to
live.

The backend requires server-only `PADDLE_API_KEY`,
`PADDLE_ENVIRONMENT` (`sandbox` or `production`), and
`PADDLE_WEBHOOK_SECRET` values. Configure all four server-side Paddle price IDs
for Pro and Advanced monthly/yearly plans; they map Paddle subscriptions to
LearnLoop plan access. The environment is intentionally not inferred at
runtime.

Create a notification destination in **Paddle → Events → Notifications** and
subscribe it to `customer.created`, `customer.updated`, `subscription.created`,
`subscription.updated`, `subscription.canceled`, and `transaction.completed`.
Set its signing secret as `PADDLE_WEBHOOK_SECRET`, and point the destination to
`https://<your-api-domain>/api/paddle/webhook`. The handler verifies the raw
request body before processing events. It upserts customer/subscription state,
ignores duplicate and out-of-order deliveries, and grants access for `active`,
`trialing`, `paused`, and `past_due` subscription statuses. A scheduled
cancellation or pause does not revoke access until the subscription status
changes.

Signed-in customers can open **Billing** from the site header to access the
Paddle-hosted portal. The API resolves the Paddle customer and subscriptions
from the authenticated account and database; it does not accept a customer ID
from the browser.

Sandbox account settings were not queried or changed here. Actual webhook
delivery, checkout, and portal behavior must be confirmed against your sandbox
after configuring the local environment and notification destination.

## Legacy Stripe backend billing

The backend retains the original Stripe checkout and webhook code and Stripe
database fields for legacy records. They are separate from Paddle fulfillment
and are not used by the new pricing page.

## Environment variables

See [.env.example](./.env.example). Never commit a populated `.env` file.


--
Notes for future.
Since LearnLoop is a small Next.js app, a lightweight translation setup is enough now; consider next-intl if the number of pages or languages grows.

Next
-paddle integration .. https://sandbox-vendors.paddle.com/onboarding/get-started
# LearnLoop

LearnLoop is a small, extensible learning portal built with Next.js, Express,
PostgreSQL 16, and Prisma. The checkout is a demonstration only: every plan
costs **€0** and no payment details are collected.

## Deploy with Portainer

1. Put this repository in a Git repository that Portainer can access.
2. In Portainer, choose **Stacks → Add stack → Repository**, enter the Git
   repository URL and branch, and set `docker-compose.yml` as the Compose path.
   Portainer builds the frontend and backend images from the checked-out source;
   no separate image build or manual build step is needed.
3. Set the environment variables from `.env.example` in the Stack's environment
   variable editor. Set `NEXT_PUBLIC_API_URL` to
   `http://<server-ip>:33009` and `FRONTEND_ORIGIN` to
   `http://<server-ip>:33007`. Use a long, random `JWT_SECRET` (at least 32
   characters) and unique database and seed passwords. Set `DATABASE_URL` to
   use the same database name, user, and password as the `POSTGRES_*` variables
   (URL-encode any special characters in the password).
4. Deploy the stack. Compose waits for Postgres to become healthy, then the
   backend applies Prisma migrations, inserts the demo content if missing, and
   starts the API.

The app is available at `http://<server-ip>:33007`; the API is at
`http://<server-ip>:33009`. PostgreSQL has no published host port. For a public
production deployment, terminate HTTPS at a reverse proxy, use HTTPS URLs for
both public origins, and set `COOKIE_SECURE=true`.

> **Compose source requirement:** a Portainer stack pasted into the Web editor
> has no access to this project's Docker build contexts. Use Portainer's Git
> repository deployment so it can build the included Dockerfiles. The compose
> file is also suitable for `docker compose up --build` on a machine with the
> repository.

## Run locally

Requirements: Docker Compose (or Node.js 22+ and PostgreSQL 16).

```sh
cp .env.example .env
# Set JWT_SECRET, DATABASE_URL, NEXT_PUBLIC_API_URL and FRONTEND_ORIGIN in .env.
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

Seeded accounts (passwords are configurable via environment variables):

| Role / plan | Email | Default password |
| --- | --- | --- |
| Admin | `admin@learnloop.test` | `Admin123!` |
| Free | `free@test.com` | `Demo123!` |
| Pro | `pro@test.com` | `Demo123!` |
| Premium | `premium@test.com` | `Demo123!` |

Change the seed password variables before deploying to a public environment.
Seed users are created only when the corresponding email does not exist; the
seed process does not overwrite existing user passwords or plans.

## Plans and content gating

- **Free (€0):** three introductory lessons.
- **Pro (€0):** all nine lessons, quizzes, and lesson PDF downloads.
- **Premium (€0):** everything available in Pro, plus workshops and a
  completion certificate.

The seed labels three lessons for each track using `requiredPlan`. Free accounts
can read the three Free lessons; Pro and Premium can read all nine. The API
checks the authenticated user's plan before returning lesson content, and the
dashboard hides locked lessons and offers an upgrade link. Quiz and PDF
endpoints require Pro or Premium, and workshops and certificates require
Premium. The dummy checkout immediately stores the selected plan on the user.

An admin can create lessons and select a track (`requiredPlan`) from `/admin`.
Authentication uses a signed, HTTP-only JWT cookie, so the API is stateless and
does not keep sessions in memory.

## Environment variables

See [.env.example](./.env.example). Never commit a populated `.env` file.

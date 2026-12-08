Build me a scalable hackathon starter project called LearnLoop,
a subscription learning portal. Deployable with Docker Compose
in Portainer.

STACK:
- Frontend: Next.js + TypeScript + Tailwind CSS
- Backend: Node.js + Express + TypeScript
- Database: PostgreSQL 16 with Prisma ORM
- Auth: JWT, bcrypt password hashing, email + password login/register
- No real payments: dummy checkout, all plans are 0 EUR

FEATURES:
1. Auth: register, login, logout, protected routes, persistent session.
2. 3 subscription plans, all 0 EUR dummy:
   - Free: access to 3 lessons
   - Pro: access to all lessons, quizzes, and PDF downloads
   - Premium: everything in Pro + workshops and certificates
   User picks a plan in a dummy checkout page, no card needed.
   Store plan on the user in the DB.
3. Content gating: backend middleware checks user.plan
   before serving a lesson. Frontend also hides locked content
   and shows an upgrade button.
4. Portal: dashboard showing only content for my plan,
   lesson viewer, progress tracking (completed lessons),
   quiz with score saved to DB.
5. Admin seed: admin@learnloop.test / Admin123!
   Admin can create lessons and set required_plan.
6. Seed data: 9 lessons about dental hygiene training
   (sterilisation, endodontic assisting, clinic safety),
   3 per plan, plus 3 demo users:
   free@test.com, pro@test.com, premium@test.com / Demo123!

ARCHITECTURE / SCALABILITY:
- Monorepo: /frontend, /backend, /prisma
- Stateless API, no sessions in memory
- Postgres in its own container with a named volume
- Health check endpoint GET /health
- Environment variables only, no secrets hardcoded
- .env.example for all services

DOCKER / PORTAINER:
- Provide a production-ready docker-compose.yml with 3 services:
  frontend (port 3000), backend (port 4000), db (Postgres, volume)
- It must deploy as a Portainer Stack with no manual build steps
  except pasting the compose file and setting env vars
- Add a README.md with: how to deploy in Portainer,
  how to run locally, demo accounts, and how the plan gating works

Keep the code clean, commented, and simple enough for a beginner
to learn from. Do not use Stripe or any real payment provider.
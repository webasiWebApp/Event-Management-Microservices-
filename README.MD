# EventLink LK

Microservices event-planning platform (NestJS, PostgreSQL, RabbitMQ, Docker).

See [PROJECT_SPEC.md](PROJECT_SPEC.md) for the service plan, delivery phases, shared conventions, and event contracts. The Vendor (Phase 1) and Payment (Phase 3) services are implemented; the other services and gateway remain planned.

## Quick start
Copy `.env.example` to `.env`, then run `docker compose up --build -d`. The Vendor API is at http://localhost:3001 (Swagger at /docs) and the Payment API at http://localhost:3003 (Swagger at /docs). RabbitMQ UI: http://localhost:15672 (guest / guest).

## Vendor service local development
From `services/vendor-service`, run `npm install` and `npm run start:dev`. The service uses localhost defaults for PostgreSQL and RabbitMQ; set `DB_HOST=localhost` and `RABBITMQ_URL=amqp://guest:guest@localhost:5672` in `.env.local` when running outside Docker. The required fake request headers are `x-user-id` and `x-user-role` (`CLIENT`, `VENDOR`, `PLANNER`, or `ADMIN`).


## Payment service local development
From `services/payment-service`, run `npm install` and `npm run start:dev`. It defaults to port 3003 and `payment_db`; payments are created from `booking.accepted` events, and `POST /payments/:id/pay` uses a mock gateway (`{ "simulateFailure": true }` makes it fail).

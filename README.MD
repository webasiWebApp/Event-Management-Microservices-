# EventLink LK

Microservices event-planning platform (NestJS, PostgreSQL, RabbitMQ, Docker).

## Quick start
Copy `.env.example` to `.env`, then run `docker compose up --build -d`. The Vendor API is at http://localhost:3001 and Swagger UI at http://localhost:3001/docs. RabbitMQ UI: http://localhost:15672 (guest / guest).

## Vendor service local development
From `services/vendor-service`, run `npm install` and `npm run start:dev`. The service uses localhost defaults for PostgreSQL and RabbitMQ; set `DB_HOST=localhost` and `RABBITMQ_URL=amqp://guest:guest@localhost:5672` in `.env.local` when running outside Docker. The required fake request headers are `x-user-id` and `x-user-role` (`CLIENT`, `VENDOR`, `PLANNER`, or `ADMIN`).

## Notification service
Runs on port 3005 with `notification_db` (Swagger at http://localhost:3005/docs). It consumes vendor, booking, payment and guest events, stores a notification for the right person, and "delivers" it by logging it (mock delivery). Users read their own notifications with `GET /notifications` and mark one read with `PATCH /notifications/:id/read`. Guests are not platform users, so their notifications are addressed to their email or phone.

Because booking and guest events carry a vendor or event ID rather than its owner, the service keeps two lookup tables: vendor owners (from `vendor.approved`/`vendor.rejected`) and event owners (from booking events and `event.updated`). `guest.invited` and `guest.rsvp.received` use assumed payloads, as the Guest service does not publish them yet.

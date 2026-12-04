# EventLink LK — Project Plan and Service Specification

This document is the shared working plan for the EventLink LK university project. Keep it in the repository root so contributors can check the agreed service boundaries, conventions, and delivery order before making changes. Update the status and decisions here when the plan changes.

## Project goal

Build a microservices-based event-planning platform for Sri Lankan users. Clients and planners can organize events, find vendors, book services, make payments, invite guests, and receive notifications.

## Architecture

- **Backend:** NestJS with TypeScript; each service has its own package and deployable container.
- **Persistence:** PostgreSQL, with a separate database per service. A service owns its schema and data.
- **Asynchronous communication:** RabbitMQ using the durable topic exchange `eventlink.events` and the shared routing keys below.
- **HTTP API:** JSON REST endpoints. Swagger is available at `/docs` for each service.
- **Local orchestration:** Docker Compose starts shared infrastructure and the services that have been implemented.
- **Gateway:** planned entry point for client-facing API routing. It is not implemented in Phase 1.

### Service map

| Service | Port | Database | Responsibility | Current state |
| --- | ---: | --- | --- | --- |
| Vendor | 3001 | `vendor_db` | Vendor profiles, packages, availability, public discovery, and Admin review | **Phase 1 complete; reference template** |
| Booking | 3002 | `booking_db` | Booking requests, vendor decisions, lifecycle, and booking events | Planned |
| Payment | 3003 | `payment_db` | Payment completion, failure, refund records, and payment events | **Phase 3 implemented** |
| Guest | 3004 | `guest_db` | Event guest invitations and RSVP tracking | Planned |
| Notification | 3005 | `notification_db` | Delivery of notifications from application events | Planned |
| API Gateway | TBD | None | Route client HTTP requests to backend services | Planned |

The service map is a plan, not a claim that the planned services already exist. Implement only the phase currently being worked on; do not create placeholder services unless the task asks for them.

## Delivery phases

### Phase 1 — Vendor service (complete)

Create the first working service and use its structure as the template for later services. It includes the vendor domain, HTTP API, database entities, fake role-header authorization, validation, exception formatting, Swagger, health endpoint, RabbitMQ publisher/consumer setup, Docker support, and unit tests.

### Phase 2 — Booking service (planned)

Implement booking requests against approved vendors and packages. Consume the vendor/package lookup API as needed, publish booking lifecycle events, and consume vendor availability changes through the shared event contracts. Keep booking data in `booking_db`.

### Phase 3 — Payment service (implemented)

Payment state lives in `payment_db` with statuses `PENDING`, `COMPLETED`, `FAILED`, `REFUNDED` and `CANCELLED`.

- `booking.accepted` creates one `PENDING` payment per booking, using the event's `price` as the amount (LKR). Clients never send the amount.
- `POST /payments/:id/pay` (CLIENT, owner) is a mock gateway: `{ simulateFailure: true }` fails the attempt. Allowed from `PENDING` or `FAILED` (retry); otherwise 409.
- `POST /payments/:id/refund` (ADMIN, `reason` required) refunds a `COMPLETED` payment; otherwise 409.
- `GET /payments` and `GET /payments/:id`: clients see only their own payments; admins see all.
- `booking.cancelled` cancels a `PENDING`/`FAILED` payment and automatically refunds a `COMPLETED` one.
- Publishes `payment.completed`, `payment.failed` (`+ reason`) and `payment.refunded` (`+ reason`) with `{ paymentId, bookingId, clientId, vendorId, amount, currency }`.

### Phase 4 — Guest and notification services (planned)

Implement invitations and RSVP state in `guest_db`. Build notification delivery as a separate consumer service using `notification_db`. Keep delivery providers simple or mocked unless specified by the assignment.

### Phase 5 — Gateway and end-to-end integration (planned)

Add the gateway after the underlying service APIs are stable. Connect the full event flow, update Compose and documentation, then verify the cross-service user journeys.

## Shared service conventions

Apply these conventions to each service unless a later project decision explicitly changes them:

1. Keep each service self-contained under `services/<name>-service/`, with its own `package.json`, `Dockerfile`, `src/`, and service-specific configuration.
2. Use environment variables for ports, database credentials, and broker URLs. Docker uses service DNS names; local development uses localhost values in an ignored `.env.local` file or documented defaults. Never put environment-specific URLs in application code.
3. Use a separate PostgreSQL database for each service. Keep TypeORM entities and repositories inside the service that owns the data. `synchronize: true` is acceptable for this coursework project.
4. Use the shared fake identity headers `x-user-id` and `x-user-role` with roles `CLIENT`, `VENDOR`, `PLANNER`, and `ADMIN`. Missing headers return 401; disallowed roles return 403. This is coursework scaffolding, not production authentication.
5. Validate request bodies and query parameters with DTOs, `class-validator`, and a global `ValidationPipe` configured with `whitelist` and `transform`.
6. Use a shared exception response shape: `{ statusCode, message, error, path, timestamp }`.
7. Document endpoints in Swagger at `/docs`, including the fake identity headers. Provide `GET /health` for process health checks.
8. Use `@golevelup/nestjs-rabbitmq` for RabbitMQ; do not use Nest's built-in RabbitMQ microservice transport. Publish through a small service wrapper, and log publish/consume activity.
9. Add tests for important service behavior and run them with the build before considering a service phase complete. Do not commit generated `node_modules`, `dist`, or local environment files.
10. Keep code readable and suitable for explaining in a university viva. Add comments only for behavior that is not obvious from the code.

## Shared RabbitMQ event contract

Exchange: `eventlink.events` (topic, durable).

| Routing key | Intended meaning |
| --- | --- |
| `vendor.approved` | Admin approved a vendor |
| `vendor.rejected` | Admin rejected a vendor |
| `booking.requested` | A client requested a booking |
| `booking.accepted` | A vendor accepted a booking |
| `booking.declined` | A vendor declined a booking |
| `booking.cancelled` | A booking was cancelled |
| `event.updated` | An event's details changed |
| `payment.completed` | A payment completed successfully |
| `payment.failed` | A payment failed |
| `payment.refunded` | A payment was refunded |
| `guest.invited` | A guest was invited to an event |
| `guest.rsvp.received` | A guest submitted an RSVP |
| `guest.reminder.requested` | A guest reminder should be sent |

The Vendor service's booking event payload currently uses `{ bookingId, eventId, vendorId, clientId, packageId, price, date }` for `booking.accepted` and `booking.cancelled`. Vendor review events carry `{ vendorId, ownerUserId, businessName, note? }`. Add or revise payload interfaces in the owning/shared event contract when other services are implemented; preserve routing key spelling.

## Phase 1 Vendor API baseline

- `POST /vendors`: create a pending vendor profile (VENDOR).
- `PATCH /vendors/:id`: update the caller's own profile (VENDOR, owner check).
- `POST /vendors/:id/packages`: add a package (VENDOR, owner check).
- `PATCH|DELETE /vendors/:id/packages/:packageId`: update or remove a package (VENDOR, owner check).
- `POST /vendors/:id/availability`: upsert one or more vendor/date availability entries (VENDOR, owner check).
- `GET /vendors`: list approved vendors, optionally filtered by category, district, and maximum package price.
- `GET /vendors/packages/:packageId`: return package information and its vendor status. Declare this static route before `GET /vendors/:id`.
- `GET /vendors/:id`: return vendor, packages, and availability.
- `GET /admin/vendors`: list vendors by status (ADMIN; defaults to PENDING).
- `PATCH /admin/vendors/:id/review`: approve, reject, or request information (ADMIN); rejection and information requests require a note.

## Repository workflow

- Read this spec before adding a service or changing shared conventions.
- Implement the smallest complete change for the active phase; avoid unrelated services and infrastructure.
- Update this document and the root README when a phase is completed or a shared decision changes.
- For review, summarize changed services, verification run, and any remaining assumptions or limitations.

## Current decisions and assumptions

- Phases 1 (Vendor) and 3 (Payment) are implemented; Booking, Guest, Notification, and Gateway remain planned. Payment depends on Booking publishing `booking.accepted` and `booking.cancelled` with the payload above.
- `vendor_db`, `booking_db`, `payment_db`, `guest_db`, and `notification_db` are initialized by the shared PostgreSQL init script for the planned service set.
- Fake headers are used only to exercise role-based endpoint behavior in the assignment.
- Vendor category and district filters currently use exact matches; prices are represented as decimal database values and converted to numbers at the API boundary.

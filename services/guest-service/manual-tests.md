# guest-service manual tests

Run the commands in **Git Bash** (not PowerShell), in one window, in order.
Postman: import `guest-service.postman_collection.json` and send the requests top to bottom.

## Before you start

From the repository root:

```sh
docker compose up -d
docker start booking-service-local
cd services/guest-service
docker rm -f guest-service-local
docker build -t guest-service .
docker run -d --name guest-service-local --network microservice_default -p 3004:3004 \
  -e DB_HOST=postgres -e RABBITMQ_URL=amqp://guest:guest@rabbitmq:5672 \
  -e BOOKING_SERVICE_URL=http://booking-service-local:3002 guest-service
docker logs guest-service-local   # wait for "successfully started"
```

Set the variables. Each run uses a new event ID, so old data does not affect the counts.

```bash
BASE=${BASE:-http://localhost:3004}
RABBIT=${RABBIT:-http://localhost:15672}
EVENT=$(node -p "require('crypto').randomUUID()")
CLIENT=(-H "x-user-id: 00000000-0000-4000-8000-000000000002" -H "x-user-role: CLIENT")
JSON=(-H "Content-Type: application/json")
W=(-s -w '\nHTTP %{http_code}\n')
```

## 1. Create 3 guests

```bash
CREATED=$(curl -s -X POST "$BASE/guests/events/$EVENT" "${CLIENT[@]}" "${JSON[@]}" -d '{"guests":[{"name":"Amal","phone":"0771234567"},{"name":"Nimali","email":"nimali@example.com"},{"name":"Kasun","email":"kasun@example.com","phone":"0719876543"}]}')
echo "$CREATED"
token() { echo "$CREATED" | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8'))[$1].inviteToken"; }
TOKEN1=$(token 0); TOKEN2=$(token 1)
```

Expected: 3 guests, each `"rsvpStatus":"PENDING"`, `"partySize":1`, with a different `inviteToken` and an `inviteLink`.

## 2. Guest with neither email nor phone

```bash
curl "${W[@]}" -X POST "$BASE/guests/events/$EVENT" "${CLIENT[@]}" "${JSON[@]}" -d '{"name":"Nobody"}'
```

Expected: `HTTP 400`, `message` contains `guests.0.email or phone is required`.

## 3. List guests

```bash
curl "${W[@]}" "$BASE/guests/events/$EVENT" "${CLIENT[@]}"
```

Expected: `HTTP 200`, the 3 guests (no `Nobody`). Guests added in one request may appear in any order.

## 4. Headcount, all pending

```bash
curl "${W[@]}" "$BASE/guests/events/$EVENT/headcount" "${CLIENT[@]}"
```

Expected: `HTTP 200`, `totalInvited` 3, `pending` 3, `yes`, `no`, `maybe` and `confirmedAttendees` 0.

## 5. Open an invitation as a guest (no headers)

```bash
curl "${W[@]}" "$BASE/invite/$TOKEN1"
```

Expected: `HTTP 200`, `"guestName":"Amal"`, `"rsvpStatus":"PENDING"`, `"eventDetails":null` and
`"message":"Event details are temporarily unavailable"`.

`eventDetails` is null even with booking-service running: this event ID does not exist there, and
booking-service currently rejects the call guest-service makes (see step 12).

## 6. Two replies: YES and NO

```bash
curl "${W[@]}" -X POST "$BASE/invite/$TOKEN1/rsvp" "${JSON[@]}" -d '{"rsvpStatus":"YES","partySize":3,"mealPreference":"vegetarian"}'
curl "${W[@]}" -X POST "$BASE/invite/$TOKEN2/rsvp" "${JSON[@]}" -d '{"rsvpStatus":"NO"}'
```

Expected: both `HTTP 200` with `respondedAt` set. First: `YES`, `partySize` 3, `vegetarian`. Second: `NO`, `partySize` 0.

## 7. Headcount again

```bash
curl "${W[@]}" "$BASE/guests/events/$EVENT/headcount" "${CLIENT[@]}"
```

Expected: `HTTP 200`, `totalInvited` 3, `pending` 1, `yes` 1, `no` 1, `maybe` 0, `confirmedAttendees` 3.

## 8. RSVP with PENDING

```bash
curl "${W[@]}" -X POST "$BASE/invite/$TOKEN1/rsvp" "${JSON[@]}" -d '{"rsvpStatus":"PENDING"}'
```

Expected: `HTTP 400`.

## 9. Wrong role, then no role

```bash
curl "${W[@]}" "$BASE/guests/events/$EVENT" -H "x-user-id: u1" -H "x-user-role: VENDOR"
curl "${W[@]}" "$BASE/guests/events/$EVENT" -H "x-user-id: u1"
```

Expected: `HTTP 403`, then `HTTP 401`.

## 10. Fake invitation token

```bash
curl "${W[@]}" "$BASE/invite/00000000-0000-4000-8000-0000000000ff"
```

Expected: `HTTP 404`, `"message":"Invitation not found"`.

## 11. Reminders and RabbitMQ

notification-service does not exist yet, so create a temporary queue **before** sending the reminder.
RabbitMQ discards a message that no queue is bound to.

```bash
curl "${W[@]}" -u guest:guest -X PUT "$RABBIT/api/queues/%2F/guest-manual-test" "${JSON[@]}" -d '{"durable":false}'
curl "${W[@]}" -u guest:guest -X POST "$RABBIT/api/bindings/%2F/e/eventlink.events/q/guest-manual-test" "${JSON[@]}" -d '{"routing_key":"guest.reminder.requested"}'
curl "${W[@]}" -X POST "$BASE/guests/events/$EVENT/remind" "${CLIENT[@]}"
curl "${W[@]}" -u guest:guest -X POST "$RABBIT/api/queues/%2F/guest-manual-test/get" "${JSON[@]}" -d '{"count":1,"ackmode":"ack_requeue_false","encoding":"auto"}'
curl "${W[@]}" -u guest:guest -X DELETE "$RABBIT/api/queues/%2F/guest-manual-test"
```

Expected: `201` (or `204` if the queue exists), `201`, then `HTTP 200` with `{"reminded":1}`.
The fourth shows `"routing_key":"guest.reminder.requested"` and a `payload` listing only `Kasun`.
The last is `204`. You can also watch the queue at http://localhost:15672 (guest / guest).

## 12. booking-service stopped

```sh
docker stop booking-service-local
```

```bash
curl "${W[@]}" "$BASE/invite/$TOKEN1"
```

Expected: `HTTP 200` with the guest's details, `"eventDetails":null` and the "temporarily unavailable" message.
`docker logs guest-service-local` shows `Could not read event ... from booking-service`.

```sh
docker start booking-service-local
```

**Known limitation:** this step cannot yet tell "stopped" from "running". booking-service rejects
guest-service's call (`x-user-id` is not a UUID, and `ADMIN` is not allowed on `GET /events/:id`),
so `eventDetails` stays null until booking-service is changed.

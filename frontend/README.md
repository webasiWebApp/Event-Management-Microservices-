# EventLink LK — Frontend

Vite + React + TypeScript + Tailwind CSS v4.

## Run

```bash
docker compose up        # from the repo root: databases, RabbitMQ and the services
cd frontend
npm install
npm run dev              # http://localhost:5173
```

The dev server forwards `/api/<service>/...` to that service (vendor 3001, booking 3002, payment 3003, guest 3004, notification 3005), so the services need no CORS setup. Call them with `api('vendor', '/vendors')` from `src/lib/api.ts`; it adds the `x-user-id` / `x-user-role` headers for the user picked in the top bar.

## Work plan

[PLAN.csv](PLAN.csv) splits the work into six phases of 12 points each, so the work can be shared equally. Put your name in **Owner** for a phase, and set **Status** as you go. Phase 1 (this base) is done.

Each page to build already has a route that shows a placeholder; replace its element in `src/App.tsx`.

## Style rules

- White (`surface`), near-black (`ink`), one red (`signal`); grey only for lines and muted text.
- Square corners only. Boxes use `.panel`: thin stroke with a heavy bottom stroke.
- `font-dot` for big headings, `font-mono` for labels and data, `font-sans` for body text.
- Reuse `src/components/ui.tsx` and the `.btn`, `.btn-signal`, `.field`, `.label` classes before adding new styles.

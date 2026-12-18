import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The browser only talks to Vite; /api/<service>/... is forwarded to that service, so no CORS setup is needed.
const services = { vendor: 3001, booking: 3002, payment: 3003, guest: 3004, notification: 3005 }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: Object.fromEntries(
      Object.entries(services).map(([name, port]) => [
        `/api/${name}`,
        { target: `http://localhost:${port}`, rewrite: (path: string) => path.replace(`/api/${name}`, '') },
      ]),
    ),
  },
})

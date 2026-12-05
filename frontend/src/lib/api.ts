import { currentUser } from './session'

export type Service = 'vendor' | 'booking' | 'payment' | 'guest' | 'notification'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Every call goes through the Vite proxy (/api/<service>) with the demo user's headers.
export async function api<T>(service: Service, path: string, init: RequestInit = {}): Promise<T> {
  const user = currentUser()
  const res = await fetch(`/api/${service}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      'x-user-id': user.id,
      'x-user-role': user.role,
      ...init.headers,
    },
  })
  const body = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    // Services answer errors as { statusCode, message, ... }; message may be a list from validation.
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message
    throw new ApiError(res.status, message ?? `Request failed (${res.status})`)
  }
  return body as T
}

export const send = (method: 'POST' | 'PATCH' | 'DELETE', data?: unknown): RequestInit => ({
  method,
  body: data === undefined ? undefined : JSON.stringify(data),
})

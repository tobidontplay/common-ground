import { getAuthToken } from 'deepspace'

export async function invokeAction<T>(name: string, params: Record<string, unknown>): Promise<T> {
  const token = await getAuthToken()
  if (!token) throw new Error('Sign in is required for this action')
  const response = await fetch(`/api/actions/${name}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  const payload = await response.json() as { success?: boolean; data?: T; error?: string }
  if (!response.ok || !payload.success) throw new Error(payload.error ?? 'The action could not be completed')
  return payload.data as T
}

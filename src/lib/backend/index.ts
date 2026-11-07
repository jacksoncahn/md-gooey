// Connection to the Neon Data API (data-api-dev). Frontend-owned: this file is
// not synced from the backend repo. Every Data API call must go through
// `backend` (it retries the cold-start failures and warms up the connection).
import { client } from '@/services/auth'
import { createDataApiClient } from './client/data-api'

export const backend = createDataApiClient({
  apiUrl: import.meta.env.VITE_NEON_DATA_API_URL,
  // The Neon Auth SDK keeps the Data API JWT in session.token and refreshes
  // it before it expires, so read it on every request instead of caching it.
  getToken: async () => {
    const { data } = await client.auth.getSession()
    const token = data?.session?.token
    if (!token) {
      throw new Error('Not signed in')
    }
    return token
  }
})

// Confirms the database sees the signed-in user. Call it after sign-in; it
// also warms up the Data API. Throws if the IDs differ or the request fails.
export async function verifyBackendIdentity(expectedUserId?: string): Promise<string> {
  const userId = await backend.currentUserId()
  if (expectedUserId !== undefined && userId !== expectedUserId) {
    throw new Error(`Backend sees user ${userId}, but the app is signed in as ${expectedUserId}`)
  }
  return userId
}

export { DataApiError } from './client/data-api'
export type { SimulationRecord, SimulationVersionRecord } from './client/mapping'

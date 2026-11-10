// Connection to the Neon Data API (data-api-dev). Frontend-owned: this file is
// not synced from the backend repo. Every Data API call must go through
// `backend` (it retries the cold-start failures and warms up the connection).
import { createDataApiClient } from './client/data-api'

export const backend = createDataApiClient({
  idleMs: 4 * 60 * 1000,
  warmUpBackoffMs: [200, 400, 800, 1600, 3200],
  retryBackoffMs: [300, 800, 1500]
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

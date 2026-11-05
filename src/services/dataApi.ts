import { client } from "@/services/auth"

export async function fetchSimulations() {
    const { data: simulations } = await client
    .from('simulations')
    .select('*')

    console.log(simulations)
}

export async function dataApiHealthCheck() {
  const { error } = await client
    .from('simulations')
    .select('*')

  if (error) {
    console.error('Data API health check failed:', error.message)
    return false
  }
  return true
}
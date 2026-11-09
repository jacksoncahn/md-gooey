import { client } from '@/services/auth'

export type SimulationSettings = Record<string, unknown>

export type SaveResult = { id: string; version: number; is_complete: boolean }

export type DataApiClient = {
  request<T>(method: string, path: string, body?: unknown): Promise<T>
  currentUserId(): Promise<string>
  listSimulations<T = Record<string, unknown>>(): Promise<T[]>
  getSimulation<T = Record<string, unknown>>(id: string): Promise<T | null>
  listVersions<T = Record<string, unknown>>(simulationId: string): Promise<T[]>
  createSimulation(input: {
    simName: string
    settings?: SimulationSettings
    scriptGeneratorVersion?: string
  }): Promise<SaveResult>
  updateSimulation(input: {
    simulationId: string
    expectedVersion: number
    changes: SimulationSettings
    scriptGeneratorVersion?: string
  }): Promise<SaveResult>
}

export class DataApiError extends Error {
  readonly status: number
  readonly code: string | null
  readonly body: unknown

  constructor(status: number, code: string | null, message: string, body: unknown) {
    super(message)
    this.name = 'DataApiError'
    this.status = status
    this.code = code
    this.body = body
  }
}

type DataApiResponse = {
  data: unknown
  error: unknown
  status: number
}

function getErrorDetails(error: unknown, status: number) {
  if (error && typeof error === 'object') {
    const details = error as Record<string, unknown>
    return {
      code: typeof details.code === 'string' ? details.code : null,
      message: typeof details.message === 'string' ? details.message : `HTTP ${status}`
    }
  }

  return { code: null, message: `HTTP ${status}` }
}

export function createDataApiClient(): DataApiClient {
  async function send<T>(operation: () => PromiseLike<DataApiResponse>): Promise<T> {
    const response = await operation()
    if (response.error) {
      const details = getErrorDetails(response.error, response.status)
      throw new DataApiError(response.status, details.code, details.message, response.error)
    }
    return response.data as T
  }

  async function execute<T>(method: string, path: string, body?: unknown): Promise<T> {
    const url = new URL(path, 'http://neon-data-api.local')
    const rpcName = url.pathname.match(/^\/rpc\/([^/]+)$/)?.[1]

    if (rpcName) {
      if (method !== 'GET' && method !== 'POST') {
        throw new Error(`Unsupported RPC method: ${method}`)
      }

      const args = method === 'POST' && body && typeof body === 'object'
        ? body as Record<string, unknown>
        : {}
      return send<T>(() => client.rpc(decodeURIComponent(rpcName), args))
    }

    if (method !== 'GET') {
      throw new Error(`Unsupported Data API method: ${method} ${path}`)
    }

    const table = decodeURIComponent(url.pathname.slice(1))
    if (!table || table.includes('/')) {
      throw new Error(`Unsupported Data API path: ${path}`)
    }

    const queryParams = url.searchParams
    let query = client.from(table).select(queryParams.get('select') ?? '*')

    for (const [column, expression] of queryParams.entries()) {
      if (column === 'select' || column === 'order') {
        continue
      }
      const [operator, ...valueParts] = expression.split('.')
      if (operator !== 'eq' || valueParts.length === 0) {
        throw new Error(`Unsupported Data API filter: ${column}=${expression}`)
      }
      query = query.eq(column, valueParts.join('.'))
    }

    const order = queryParams.get('order')
    if (order) {
      const [column, direction] = order.split('.')
      if (!column || (direction !== 'asc' && direction !== 'desc')) {
        throw new Error(`Unsupported Data API ordering: ${order}`)
      }
      query = query.order(column, { ascending: direction === 'asc' })
    }

    return send<T>(() => query)
  }

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    try {
      return await execute<T>(method, path, body)
    } catch (error) {
      let userId: string | null = null
      let sessionId: string | null = null

      try {
        const { data, error: sessionError } = await client.auth.getSession()
        if (sessionError) {
          console.error('Unable to read auth session while logging Data API failure:', sessionError)
        } else {
          userId = data?.user?.id ?? null
          sessionId = data?.session?.id ?? null
        }
      } catch (sessionError) {
        console.error('Unable to read auth session while logging Data API failure:', sessionError)
      }

      console.error('Data API operation failed:', {
        method,
        path,
        body,
        userId,
        sessionId,
        error
      })
      throw error
    }
  }

  return {
    request,
    currentUserId: () => request<string>('GET', '/rpc/current_user_id'),
    listSimulations: () => request('GET', '/simulations?select=*&order=updated_at.desc'),
    getSimulation: async <T,>(id: string) => {
      const rows = await request<T[]>(
        'GET',
        `/simulations?select=*&id=eq.${encodeURIComponent(id)}`
      )
      return rows[0] ?? null
    },
    listVersions: simulationId =>
      request(
        'GET',
        `/simulation_versions?select=*&simulation_id=eq.${encodeURIComponent(simulationId)}&order=version_number.desc`
      ),
    createSimulation: input =>
      request<SaveResult>('POST', '/rpc/create_simulation', {
        sim_name: input.simName,
        settings: input.settings ?? {},
        script_generator_version: input.scriptGeneratorVersion ?? null
      }),
    updateSimulation: input =>
      request<SaveResult>('POST', '/rpc/update_simulation', {
        simulation_id: input.simulationId,
        expected_version: input.expectedVersion,
        changes: input.changes,
        script_generator_version: input.scriptGeneratorVersion ?? null
      })
  }
}

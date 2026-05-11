const prefix = import.meta.env.VITE_API_URL ?? ''

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T
  const text = await res.text()
  if (!text) return undefined as T
  return JSON.parse(text) as T
}

export async function apiGet<T>(path: string, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${prefix}${path}`, { headers })
  if (!res.ok) throw new Error((await parse<{ detail?: string }>(res))?.detail || res.statusText)
  return parse<T>(res)
}

export async function apiSend<T>(
  path: string,
  method: string,
  body?: unknown,
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${prefix}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) {
    let msg = res.statusText
    try {
      const j = await parse<{ detail?: string | string[] }>(res)
      if (typeof j?.detail === 'string') msg = j.detail
      else if (Array.isArray(j?.detail)) msg = j.detail.map(String).join(', ')
    } catch {
      /* ignore */
    }
    throw new Error(msg)
  }
  return parse<T>(res)
}

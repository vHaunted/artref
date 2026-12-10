// Маленька обгортка над fetch: усі запити йдуть на /api (Vite пересилає їх на сервер)
export async function api(path, { method = 'GET', body, form } = {}) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: form ?? (body ? JSON.stringify(body) : undefined),
    })
  } catch {
    throw new Error('Server is not reachable. Is it running?')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw Object.assign(new Error(data?.error || 'Something went wrong'), { status: res.status })
  return data
}
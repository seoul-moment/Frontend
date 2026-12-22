export const demo = import.meta.env.MODE === 'demo'
export const base =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? 'https://api.momentseoul.site/api/v1' : '/api/v1')
let tokens,
  refreshing,
  epoch = 0
export function session(value) {
  tokens = value
  epoch++
  refreshing = null
}
export const expire = () => {
  session(null)
  window.dispatchEvent(new Event('auth-ended'))
}
export async function api(
  path,
  { method = 'GET', body, coords, signal, guest = false } = {},
  retry = true,
) {
  const version = epoch,
    access = tokens?.accessToken,
    headers = {}
  if (!guest && access) headers.Authorization = 'Bearer ' + access
  if (coords) {
    headers['X-Latitude'] = String(coords.latitude)
    headers['X-Longitude'] = String(coords.longitude)
  }
  const form = body instanceof FormData
  if (body && !form) headers['Content-Type'] = 'application/json'
  const r = await fetch(base + path, {
    method,
    body: form ? body : JSON.stringify(body),
    headers,
    cache: 'no-store',
    signal: AbortSignal.any([AbortSignal.timeout(16000), ...(signal ? [signal] : [])]),
  })
  if (epoch !== version) throw new DOMException('세션이 바뀌었어요.', 'AbortError')
  if (r.status === 401 && !guest && access && retry && path !== '/auth/logout') {
    if (access === tokens?.accessToken) {
      if (!refreshing)
        refreshing = api(
          '/auth/reissue',
          { method: 'POST', guest: true, body: { refreshToken: tokens.refreshToken } },
          false,
        )
          .then((t) => {
            if (epoch === version) tokens = t
          })
          .catch((e) => {
            if (epoch === version) expire()
            throw e
          })
          .finally(() => {
            if (epoch === version) refreshing = null
          })
      await refreshing
    }
    if (version !== epoch) throw new DOMException('', 'AbortError')
    return api(path, { method, body, coords, signal, guest }, false)
  }
  if (r.status === 401 && !guest && access && !retry && version === epoch) expire()
  const result = await r.json().catch(() => null)
  if (!r.ok || result?.result !== 'SUCCESS')
    throw Object.assign(
      new Error(result?.error?.message || '요청을 처리하지 못했어요.'),
      result?.error || {},
      { status: r.status },
    )
  if (version !== epoch) throw new DOMException('', 'AbortError')
  return result.data
}
export function message(e) {
  if (e.name === 'AbortError') return ''
  return (
    {
      P_003: '삭제되었거나 찾을 수 없는 글이에요.',
      P_005: '현재 위치에서는 이 글을 볼 수 없어요.',
      Z_003: '서울 자치구를 확인할 수 없어요. 위치를 다시 확인해 주세요.',
      Z_001: '위치를 다시 확인해 주세요.',
      Z_002: '위치를 다시 확인해 주세요.',
    }[e.code] ||
    (e instanceof TypeError || e.name === 'TimeoutError'
      ? '서버 연결을 확인한 후 다시 시도해 주세요.'
      : e.message)
  )
}
export function time(value, day = false) {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    ...(day ? { month: 'numeric', day: 'numeric' } : {}),
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value))
}

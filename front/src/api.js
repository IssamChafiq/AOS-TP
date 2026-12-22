const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'
const TOKEN_KEY = 'polyvian_token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

async function request(method, path, body) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const options = { method, headers }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  const res = await fetch(BASE_URL + path, options)
  const text = await res.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    if (res.status === 401) clearToken()
    throw new Error((data && (data.detail || data.title)) || `Erreur ${res.status}`)
  }
  return data
}

function query(params) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') p.set(k, v)
  }
  const s = p.toString()
  return s ? `?${s}` : ''
}

// auth
export const register = (email, password) => request('POST', '/auth/register', { email, password })
export async function login(email, password) {
  const data = await request('POST', '/auth/login', { email, password })
  setToken(data.accessToken)
  return data
}
export const getMe = () => request('GET', '/auth/me')

// armory
export const getUnits = (params = {}) => request('GET', `/units${query(params)}`)

// cart
export const getCart = () => request('GET', '/cart')
export const addToCart = (unitId, qty) => request('POST', '/cart/items', { unitId, qty })
export const removeFromCart = (unitId) => request('DELETE', `/cart/items/${encodeURIComponent(unitId)}`)
export const checkout = (simulate) => request('POST', '/cart/checkout', simulate ? { simulate } : {})

// inventory
export const getInventory = () => request('GET', '/inventory/me')
export const getOrders = (params = {}) => request('GET', `/orders${query(params)}`)
export const getOrdersSummary = () => request('GET', '/orders/me/summary')

// mission
export const getTerritories = () => request('GET', '/territories?pageSize=100')
export const attack = (territoryId) => request('POST', '/missions', { territoryId })
export const getMissions = (params = {}) => request('GET', `/missions${query(params)}`)
export const getPlayer = () => request('GET', '/players/me')
export const endTurn = () => request('POST', '/turns/end')

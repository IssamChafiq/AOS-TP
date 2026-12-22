import { reactive } from 'vue'
import { getToken, getMe, getPlayer, getInventory, getTerritories, getCart, getOrders } from './api.js'

// Etat partagé du jeu
export const game = reactive({ user: null, player: null, inventory: null, territories: [], cart: null, toasts: [] })

export const reasonLabels = {
  INSUFFICIENT_GOLD: 'Or insuffisant',
  PAYMENT_FAILED: 'Paiement refusé',
  PRICE_MISMATCH: 'Prix modifié',
  UNKNOWN_UNIT: 'Unité inconnue',
}

export async function refreshPlayer() { game.player = await getPlayer() }
export async function refreshInventory() { game.inventory = await getInventory() }
export async function refreshTerritories() { game.territories = (await getTerritories()).items }
export async function refreshCart() { game.cart = await getCart() }

// Ne lève jamais d'erreur
export async function refreshAll() {
  if (!getToken()) return
  const tasks = [refreshPlayer(), refreshInventory(), refreshTerritories(), refreshCart()]
  if (!game.user) tasks.push(getMe().then((u) => { game.user = u }))
  await Promise.allSettled(tasks)
}

let toastId = 0
export function toast(message, kind = 'info') {
  const id = ++toastId
  game.toasts.push({ id, message, kind })
  setTimeout(() => {
    const i = game.toasts.findIndex((t) => t.id === id)
    if (i >= 0) game.toasts.splice(i, 1)
  }, 4500)
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Attend que la dernière commande soit traitée (saga asynchrone)
export async function waitForLatestOrder(previousOrderId) {
  for (let i = 0; i < 20; i++) {
    try {
      const res = await getOrders({ pageSize: 1, sort: 'createdAt' })
      const o = res.items && res.items[0]
      if (o && o.id !== previousOrderId && o.status !== 'PENDING' && o.status !== 'PAID') {
        await refreshInventory().catch(() => {})
        return o
      }
    } catch { /* on réessaie */ }
    await sleep(500)
  }
  return null
}

export function resetGame() {
  game.user = null
  game.player = null
  game.inventory = null
  game.territories = []
  game.cart = null
  game.toasts = []
}

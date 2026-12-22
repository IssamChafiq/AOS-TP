<script setup>
import { ref, computed } from 'vue'
import UnitIcon from '../UnitIcon.vue'
import { game, refreshCart, refreshAll, toast, waitForLatestOrder, reasonLabels } from '../../store.js'
import { checkout, getOrders, removeFromCart } from '../../api.js'

const props = defineProps({ units: { type: Array, default: () => [] } })

const simulate = ref(false)
const phase = ref('idle') // idle | sending | done
const stamp = ref(null) // 'ok' | 'ko'
const removing = ref('')

const items = computed(() => (game.cart && game.cart.items) || [])
const total = computed(() => items.value.reduce((s, i) => s + i.qty * i.price, 0))
const gold = computed(() => (game.inventory ? game.inventory.gold : 0))
const rest = computed(() => gold.value - total.value)
const count = computed(() => items.value.reduce((s, i) => s + i.qty, 0))

function categoryOf(unitId) {
  const u = props.units.find((x) => x.id === unitId)
  return u ? u.category : 'infanterie'
}

async function remove(unitId) {
  removing.value = unitId
  try {
    await removeFromCart(unitId)
    await refreshCart()
  } catch (e) {
    toast(e.message || 'Retrait impossible', 'error')
  } finally {
    removing.value = ''
  }
}

async function sign() {
  if (!items.value.length || phase.value !== 'idle') return
  const n = count.value
  phase.value = 'sending'
  try {
    let prevId = null
    try {
      const prev = await getOrders({ pageSize: 1, sort: 'createdAt' })
      prevId = prev.items && prev.items[0] ? prev.items[0].id : null
    } catch { /* pas de commande précédente */ }
    await checkout(simulate.value ? 'fail' : undefined)
    await refreshCart()
    const order = await waitForLatestOrder(prevId)
    if (!order) {
      toast('Commande toujours en cours', 'info')
    } else if (order.status === 'DELIVERED') {
      toast(`Renforts arrivés : ${n} unités`, 'success')
      stamp.value = 'ok'
    } else {
      toast(reasonLabels[order.reason] || 'Commande refusée', 'error')
      stamp.value = 'ko'
    }
    await refreshAll()
  } catch (e) {
    toast(e.message || 'Échec de la transmission', 'error')
    await refreshCart().catch(() => {})
  } finally {
    phase.value = 'idle'
    if (stamp.value) setTimeout(() => { stamp.value = null }, 2000)
  }
}
</script>

<template>
  <section class="form">
    <h2 class="title">Ordre de réquisition</h2>
    <div class="sub">Quartier général - Service des renforts</div>

    <div v-if="phase === 'sending'" class="sending">
      <svg viewBox="0 0 200 60" width="200" height="60">
        <path class="road" d="M0 48 H200" />
        <g class="truck">
          <rect x="20" y="22" width="36" height="20" fill="#4b5a2e" stroke="#e3e8c4" />
          <path d="M56 28 H70 L76 36 V42 H56 Z" fill="#4d5660" stroke="#e3e8c4" />
          <circle cx="30" cy="44" r="5" fill="#222" stroke="#e3e8c4" />
          <circle cx="66" cy="44" r="5" fill="#222" stroke="#e3e8c4" />
        </g>
      </svg>
      <p>Ordre transmis, acheminement des renforts...</p>
    </div>

    <template v-else>
      <ul v-if="items.length" class="lines">
        <li v-for="i in items" :key="i.unitId">
          <UnitIcon :category="categoryOf(i.unitId)" :size="30" />
          <div class="name">
            <b>{{ i.name }}</b>
            <span>{{ i.qty }} x {{ i.price }}</span>
          </div>
          <span class="sum">{{ i.qty * i.price }}</span>
          <button class="x" :disabled="removing === i.unitId" title="Retirer" @click="remove(i.unitId)">
            <svg width="12" height="12" viewBox="0 0 12 12"><path d="M1 1 L11 11 M11 1 L1 11" stroke="currentColor" stroke-width="2" /></svg>
          </button>
        </li>
      </ul>
      <p v-else class="empty">Aucune unité réquisitionnée. Choisissez des troupes à la caserne.</p>
    </template>

    <div class="totals">
      <div><span>Total</span><b>{{ total }}</b></div>
      <div><span>Trésorerie</span><b>{{ gold }}</b></div>
      <div :class="{ neg: rest < 0 }"><span>Reste après achat</span><b>{{ rest }}</b></div>
    </div>

    <label class="sim"><input v-model="simulate" type="checkbox" /> Simuler un refus de paiement (test)</label>
    <button class="btn btn-primary sign" :disabled="!items.length || phase !== 'idle'" @click="sign">Signer l'ordre</button>

    <div v-if="stamp" class="stamp" :class="stamp === 'ok' ? 'stamp-ok' : 'stamp-ko'">{{ stamp === 'ok' ? 'LIVRÉ' : 'REFUSÉ' }}</div>
  </section>
</template>

<style scoped>
.form {
  position: relative; background: #d9cfa8; color: #2b2616; border: 1px solid #8a7e52; border-radius: 3px;
  padding: 16px; box-shadow: 0 4px 14px rgba(0,0,0,.5), inset 0 0 40px rgba(120,100,50,.25);
  background-image: repeating-linear-gradient(transparent 0 27px, rgba(90,75,40,.15) 27px 28px);
  display: flex; flex-direction: column; gap: 10px;
}
.title { font-size: 16px; text-align: center; color: #3a3115; border-bottom: 2px double #6b5f36; padding-bottom: 4px; }
.sub { text-align: center; font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: #6b5f36; margin-top: -6px; }
.lines { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; max-height: 340px; overflow-y: auto; }
.lines li { display: flex; align-items: center; gap: 8px; border-bottom: 1px dashed #8a7e52; padding-bottom: 5px; }
.name { flex: 1; display: flex; flex-direction: column; font-size: 13px; min-width: 0; }
.name span { font-size: 12px; color: #5b5030; }
.sum { font-weight: 700; font-family: var(--font-title); }
.x { background: none; border: 1px solid #8a7e52; color: #7a2a1c; border-radius: 3px; width: 24px; height: 24px; cursor: pointer; display: grid; place-items: center; }
.x:hover { background: #7a2a1c; color: #fff; }
.empty { font-style: italic; color: #5b5030; font-size: 13px; text-align: center; margin: 14px 0; }
.totals { border-top: 2px double #6b5f36; padding-top: 8px; display: flex; flex-direction: column; gap: 3px; font-size: 14px; }
.totals div { display: flex; justify-content: space-between; }
.totals .neg { color: #b02a14; }
.sim { font-size: 11px; color: #5b5030; display: flex; align-items: center; gap: 6px; cursor: pointer; }
.sign { width: 100%; padding: 12px; font-size: 15px; }
.sending { text-align: center; padding: 14px 0; font-style: italic; }
.road { stroke: #6b5f36; stroke-width: 2; stroke-dasharray: 8 6; animation: road .6s linear infinite; }
.truck { animation: bump .5s ease-in-out infinite alternate; }
@keyframes road { to { stroke-dashoffset: -14; } }
@keyframes bump { to { transform: translateY(-2px); } }
.stamp { position: absolute; top: 40%; left: 50%; transform: translate(-50%, -50%) rotate(-12deg); pointer-events: none; font-size: 32px; background: rgba(217,207,168,.85); }
</style>

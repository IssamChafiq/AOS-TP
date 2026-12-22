<script setup>
import { ref, computed, onMounted } from 'vue'
import { game, refreshInventory, refreshPlayer, refreshTerritories, toast } from '../store.js'
import { getOrders, getOrdersSummary } from '../api.js'
import UnitIcon from '../components/UnitIcon.vue'
import StatTile from '../components/army/StatTile.vue'
import PowerRing from '../components/army/PowerRing.vue'
import OrderLedger from '../components/army/OrderLedger.vue'

const cats = [
  { key: 'infanterie', label: 'Infanterie', color: '#7d8f4e' },
  { key: 'blinde', label: 'Blindés', color: '#8a9299' },
  { key: 'aviation', label: 'Aviation', color: '#5b8fb9' },
  { key: 'soutien', label: 'Soutien', color: '#c9c2a8' },
]
const orders = ref([])
const ordersTotal = ref(0)
const page = ref(1)
const loadingOrders = ref(false)
const summary = ref(null)

const units = computed(() => ((game.inventory && game.inventory.units) || []).filter((u) => u.qty > 0))
const power = computed(() => (game.inventory && game.inventory.attackPower) || 0)
const groups = computed(() => cats.map((c) => {
  const list = units.value.filter((u) => u.category === c.key)
  return { ...c, list, power: list.reduce((s, u) => s + u.qty * u.attack, 0) }
}).filter((g) => g.list.length))
const segments = computed(() => groups.value.map((g) => ({ color: g.color, value: g.power })))
const mine = computed(() => game.territories.filter((t) => game.player && t.ownerId === game.player.userId))
const share = (v) => (power.value ? (v / power.value) * 100 : 0)
const hasMore = computed(() => orders.value.length < ordersTotal.value)

async function loadOrders(reset) {
  loadingOrders.value = true
  try {
    if (reset) { page.value = 1; orders.value = [] }
    const res = await getOrders({ page: page.value, pageSize: 10, sort: 'createdAt' })
    orders.value.push(...res.items)
    ordersTotal.value = res.total
    page.value++
  } catch (e) { toast(e.message, 'error') }
  loadingOrders.value = false
}
async function loadAll() {
  try {
    await Promise.all([refreshInventory(), refreshPlayer(), refreshTerritories()])
  } catch (e) { toast(e.message, 'error') }
  getOrdersSummary().then((s) => { summary.value = s }).catch(() => {})
  await loadOrders(true)
}
onMounted(loadAll)
</script>

<template>
  <div class="army">
    <div class="top">
      <h2>État-major</h2>
      <button class="btn btn-sm" @click="loadAll">Actualiser</button>
    </div>

    <div class="tiles">
      <StatTile label="Trésor" :value="game.inventory ? game.inventory.gold : '-'" accent="var(--gold)">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /></svg>
      </StatTile>
      <StatTile label="Puissance d'attaque" :value="power">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 20 L18 6 M14 4 H20 V10 M6 14 L10 18" /></svg>
      </StatTile>
      <StatTile label="Territoires tenus" :value="`${mine.length} / 16`" accent="var(--friend)">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 21 V4 M5 4 H18 L15 8 L18 12 H5" /></svg>
      </StatTile>
      <StatTile label="Revenu par tour" :value="game.player ? '+' + game.player.incomePerTurn : '-'">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 18 L10 12 L14 15 L21 6 M16 6 H21 V11" /></svg>
      </StatTile>
      <StatTile label="Tour" :value="game.player ? game.player.turn : '-'">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9" /><path d="M12 7 V12 L15 14" /></svg>
      </StatTile>
    </div>

    <div class="cols">
      <section class="panel forces">
        <h3 class="panel-title">Forces armées</h3>
        <div v-if="!units.length" class="empty">
          <svg width="160" height="110" viewBox="0 0 160 110" fill="none" stroke="#9d9a80" stroke-width="2">
            <path d="M15 100 H145 M25 100 V50 L80 20 L135 50 V100" />
            <path d="M65 100 V68 H95 V100 M65 68 L80 56 L95 68" />
            <path d="M40 62 H55 V76 H40 Z M105 62 H120 V76 H105 Z" stroke-dasharray="3 3" />
            <path d="M80 20 V6 L94 11 L80 16" />
          </svg>
          <p class="muted">Aucune troupe dans vos casernes.</p>
          <router-link to="/recrutement" class="btn btn-primary">Recruter des unités</router-link>
        </div>
        <div v-else class="forces-body">
          <div class="ring-box">
            <PowerRing :segments="segments" :center-value="power" center-label="Puissance" />
            <ul class="legend">
              <li v-for="g in groups" :key="g.key"><i :style="{ background: g.color }"></i>{{ g.label }} <b>{{ Math.round(share(g.power)) }}%</b></li>
            </ul>
          </div>
          <div class="groups">
            <div v-for="g in groups" :key="g.key" class="group">
              <h4 :style="{ color: g.color }">{{ g.label }}</h4>
              <div v-for="u in g.list" :key="u.unitId" class="unit">
                <UnitIcon :category="u.category" :size="40" />
                <div class="uname">{{ u.name }}<small class="muted">Attaque {{ u.attack }} par unité</small></div>
                <div class="qty">{{ u.qty }}</div>
                <div class="contrib">
                  <div class="bar"><span :style="{ width: share(u.qty * u.attack) + '%', background: g.color }"></span></div>
                  <small class="muted">{{ Math.round(share(u.qty * u.attack)) }}% ({{ u.qty * u.attack }})</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="panel terr">
        <h3 class="panel-title">Territoires tenus</h3>
        <p v-if="!mine.length" class="muted">Aucun territoire conquis. <router-link to="/carte">Ouvrir la carte</router-link></p>
        <ul v-else class="tlist">
          <li v-for="t in mine" :key="t.id">
            <b>{{ t.name }}</b>
            <span class="muted">Défense {{ t.defense }}</span>
            <span class="gold">+{{ t.income }}</span>
          </li>
        </ul>
      </section>
    </div>

    <section class="panel">
      <h3 class="panel-title">Registre des commandes</h3>
      <p v-if="summary" class="muted sum">{{ summary.totalOrders }} commande(s) au total, <span class="gold">{{ summary.totalSpent }} or</span> dépensés.</p>
      <OrderLedger :orders="orders" :has-more="hasMore" :loading="loadingOrders" @more="loadOrders(false)" />
    </section>
  </div>
</template>

<style scoped>
.army { display: flex; flex-direction: column; gap: 16px; }
.top { display: flex; justify-content: space-between; align-items: center; }
.top h2 { font-size: 22px; color: var(--gold); }
.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
.cols { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; align-items: start; }
.forces-body { display: flex; gap: 20px; flex-wrap: wrap; }
.ring-box { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.legend { list-style: none; margin: 0; padding: 0; font-size: 12px; display: flex; flex-direction: column; gap: 4px; }
.legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 6px; }
.groups { flex: 1; min-width: 300px; display: flex; flex-direction: column; gap: 14px; }
.group h4 { font-size: 12px; margin-bottom: 6px; }
.unit { display: grid; grid-template-columns: 40px 1fr 60px 150px; gap: 12px; align-items: center; padding: 6px 0; border-bottom: 1px dashed var(--border); }
.uname { display: flex; flex-direction: column; }
.qty { font: 700 26px var(--font-title); text-align: right; }
.contrib small { font-size: 11px; }
.empty { text-align: center; padding: 20px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.tlist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.tlist li { display: grid; grid-template-columns: 1fr auto auto; gap: 10px; padding: 6px 8px; background: var(--panel-2); border-left: 3px solid var(--friend); border-radius: 3px; font-size: 13px; }
.sum { margin: 0 0 8px; font-size: 13px; }
@media (max-width: 900px) { .cols { grid-template-columns: 1fr; } .unit { grid-template-columns: 40px 1fr 50px; } .contrib { grid-column: 1 / -1; } }
</style>

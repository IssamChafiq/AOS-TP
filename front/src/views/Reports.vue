<script setup>
import { ref, computed, onMounted } from 'vue'
import { game, refreshTerritories, toast } from '../store.js'
import { getMissions, getUnits } from '../api.js'
import StatTile from '../components/army/StatTile.vue'
import PowerRing from '../components/army/PowerRing.vue'
import BattleReportCard from '../components/army/BattleReportCard.vue'

const missions = ref([])
const total = ref(0)
const page = ref(1)
const loading = ref(false)
const unitMap = ref({})

const wins = computed(() => missions.value.filter((m) => m.success).length)
const losses = computed(() => missions.value.length - wins.value)
const rate = computed(() => (missions.value.length ? Math.round((wins.value / missions.value.length) * 100) : 0))
const loot = computed(() => missions.value.reduce((s, m) => s + (m.loot || 0), 0))
const hasMore = computed(() => missions.value.length < total.value)

function territoryName(id) {
  const t = game.territories.find((x) => x.id === id)
  return t ? t.name : 'Territoire inconnu'
}
async function load() {
  loading.value = true
  try {
    const res = await getMissions({ page: page.value, pageSize: 10 })
    missions.value.push(...res.items)
    total.value = res.total
    page.value++
  } catch (e) { toast(e.message, 'error') }
  loading.value = false
}
onMounted(async () => {
  try {
    const [u] = await Promise.all([getUnits({ pageSize: 100 }), game.territories.length ? null : refreshTerritories()])
    unitMap.value = Object.fromEntries(u.items.map((x) => [x.id, x]))
  } catch (e) { toast(e.message, 'error') }
  await load()
})
</script>

<template>
  <div class="reports">
    <h2>Rapports de bataille</h2>

    <div v-if="!missions.length && !loading" class="panel empty">
      <svg width="170" height="110" viewBox="0 0 170 110" fill="none" stroke="#9d9a80" stroke-width="2">
        <rect x="30" y="20" width="110" height="75" rx="3" />
        <path d="M30 28 L85 65 L140 28 M30 95 L70 58 M140 95 L100 58" />
        <circle cx="140" cy="22" r="10" stroke-dasharray="3 3" />
      </svg>
      <p class="muted">Aucune bataille pour l'instant</p>
      <router-link to="/carte" class="btn btn-primary">Ouvrir la carte</router-link>
    </div>

    <template v-else>
      <div class="stats">
        <StatTile label="Batailles" :value="missions.length" />
        <StatTile label="Victoires" :value="wins" accent="var(--friend)" />
        <StatTile label="Défaites" :value="losses" accent="var(--enemy)" />
        <StatTile label="Butin total" :value="loot + ' or'" accent="var(--gold)" />
        <div class="tile-ring panel">
          <PowerRing :segments="[{ color: '#5fa052', value: wins }, { color: '#c0472f', value: losses }]" :size="90" :center-value="rate + '%'" center-label="Victoires" />
        </div>
      </div>

      <div class="cards">
        <BattleReportCard v-for="m in missions" :key="m.id" :mission="m" :territory-name="territoryName(m.territoryId)" :units="unitMap" />
      </div>
      <div v-if="hasMore" class="more"><button class="btn" :disabled="loading" @click="load">Plus</button></div>
    </template>
  </div>
</template>

<style scoped>
.reports { display: flex; flex-direction: column; gap: 16px; }
h2 { font-size: 22px; color: var(--gold); }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; align-items: stretch; }
.tile-ring { display: flex; justify-content: center; align-items: center; padding: 6px; }
.cards { display: flex; flex-direction: column; gap: 14px; max-width: 860px; }
.empty { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 40px; }
.more { max-width: 860px; text-align: center; }
</style>

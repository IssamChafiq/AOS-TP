<script setup>
import { ref, computed, onMounted } from 'vue'
import { game, refreshAll, refreshTerritories, refreshPlayer, refreshInventory, toast } from '../store.js'
import { attack } from '../api.js'
import MapBoard from '../components/map/MapBoard.vue'
import TerritoryPanel from '../components/map/TerritoryPanel.vue'
import BattleModal from '../components/map/BattleModal.vue'

const selectedId = ref(null)
const busy = ref(false)
const battle = ref(null)
const capturedId = ref(null)

const myId = computed(() => game.player?.userId ?? game.user?.id ?? null)
const selected = computed(() => game.territories.find((t) => String(t.id) === String(selectedId.value)) || null)

onMounted(async () => {
  try {
    if (!game.territories.length) await refreshTerritories()
    if (!game.player) await refreshPlayer()
    if (!game.inventory) await refreshInventory()
  } catch (e) {
    toast(e.message, 'error')
  }
})

async function launchAttack() {
  const t = selected.value
  if (!t || busy.value) return
  busy.value = true
  // copie des unités avant le combat pour nommer les pertes
  const units = JSON.parse(JSON.stringify(game.inventory?.units || []))
  const power = game.inventory?.attackPower || 0
  try {
    const mission = await attack(t.id)
    battle.value = { mission, units, power, territory: { ...t } }
    refreshAll()
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    busy.value = false
  }
}

async function closeBattle() {
  const { mission, territory } = battle.value
  battle.value = null
  await refreshAll()
  if (mission.success) {
    capturedId.value = territory.id
    setTimeout(() => { capturedId.value = null }, 2000)
  }
}
</script>

<template>
  <div class="map-view">
    <div class="board-wrap">
      <MapBoard :territories="game.territories" :my-id="myId" :selected-id="selectedId"
        :attack-power="game.inventory?.attackPower || 0" :captured-id="capturedId" @select="selectedId = $event" />
    </div>
    <TerritoryPanel :territory="selected" :my-id="myId" :player="game.player" :inventory="game.inventory"
      :total="game.territories.length || 16" :busy="busy" @attack="launchAttack" />
    <BattleModal v-if="battle" :result="battle" @close="closeBattle" />
  </div>
</template>

<style scoped>
.map-view { display: flex; gap: 16px; height: 100%; min-height: 0; }
.board-wrap { flex: 1; min-width: 0; min-height: 0; }
</style>

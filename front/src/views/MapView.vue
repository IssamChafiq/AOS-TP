<script setup>
import { ref, computed, onMounted } from 'vue'
import { getToken, getTerritories, getPlayer, getInventory, getMissions, attack, endTurn } from '../api.js'

const logged = !!getToken()
const territories = ref([])
const player = ref(null)
const gold = ref(null)
const missions = ref([])
const result = ref(null)
const message = ref('')
const error = ref('')

// Grille 4x4 rangée par ligne (y) puis colonne (x)
const cells = computed(() => {
  const grid = []
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      grid.push(territories.value.find((t) => t.x === x && t.y === y) || null)
    }
  }
  return grid
})

function ownerClass(t) {
  if (!t.ownerId) return 'free'
  return player.value && t.ownerId === player.value.userId ? 'mine' : 'other'
}

const territoryName = (id) => (territories.value.find((t) => t.id === id) || {}).name || id
const lossText = (losses) => (losses.length ? losses.map((l) => `${l.qty} x ${l.unitId}`).join(', ') : 'aucune')

async function load() {
  try {
    if (logged) {
      player.value = await getPlayer()
      gold.value = (await getInventory()).gold
      missions.value = (await getMissions({ page: 1, pageSize: 5 })).items
    }
    territories.value = (await getTerritories()).items
  } catch (e) {
    error.value = e.message
  }
}

async function doAttack(t) {
  error.value = ''
  message.value = ''
  try {
    result.value = await attack(t.id)
    await load()
  } catch (e) {
    error.value = e.message
  }
}

async function doEndTurn() {
  error.value = ''
  message.value = ''
  try {
    const r = await endTurn()
    message.value = `Tour ${r.turn} : revenu de ${r.income}, ${r.attacksLeft} attaque(s) disponible(s).`
    await load()
  } catch (e) {
    error.value = e.message
  }
}

onMounted(load)
</script>

<template>
  <h1>Carte</h1>
  <p v-if="error" class="error">{{ error }}</p>
  <p v-if="message" class="ok">{{ message }}</p>

  <div v-if="logged && player" class="card">
    Tour : <strong>{{ player.turn }}</strong> |
    Attaques restantes : <strong>{{ player.attacksLeft }}</strong> |
    Revenu par tour : <strong>{{ player.incomePerTurn }}</strong> |
    Or : <strong>{{ gold }}</strong>
    <button @click="doEndTurn">Fin du tour</button>
  </div>

  <div class="grid">
    <template v-for="(t, i) in cells" :key="i">
      <div v-if="t" :class="['cell', ownerClass(t)]">
        <strong>{{ t.name }}</strong>
        <span>Défense : {{ t.defense }}</span>
        <span>Revenu : {{ t.income }}</span>
        <button v-if="logged && ownerClass(t) !== 'mine'" @click="doAttack(t)">Attaquer</button>
      </div>
      <div v-else class="cell free muted">vide</div>
    </template>
  </div>
  <p class="muted">Gris : libre, vert : à moi, rouge : autre joueur.</p>

  <div v-if="result" :class="['card', result.success ? 'ok' : 'error']">
    <strong>{{ result.success ? 'Victoire' : 'Défaite' }}</strong> sur {{ territoryName(result.territoryId) }}
    <p>{{ result.report }}</p>
    <p>Pertes : {{ lossText(result.losses) }} | Butin : {{ result.loot }}</p>
  </div>

  <template v-if="logged">
    <h3>Dernières missions</h3>
    <p v-if="!missions.length" class="muted">Aucune mission.</p>
    <table v-else>
      <thead>
        <tr><th>Territoire</th><th>Résultat</th><th>Pertes</th><th>Butin</th><th>Rapport</th></tr>
      </thead>
      <tbody>
        <tr v-for="m in missions" :key="m.id">
          <td>{{ territoryName(m.territoryId) }}</td>
          <td>{{ m.success ? 'Victoire' : 'Défaite' }}</td>
          <td>{{ lossText(m.losses) }}</td>
          <td>{{ m.loot }}</td>
          <td>{{ m.report }}</td>
        </tr>
      </tbody>
    </table>
  </template>
</template>

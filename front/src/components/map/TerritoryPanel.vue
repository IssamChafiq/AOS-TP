<script setup>
import { computed } from 'vue'
import { winChance, chanceLabel, chanceColor, coordOf } from './geometry.js'

const props = defineProps({
  territory: { type: Object, default: null },
  myId: { type: [String, Number], default: null },
  player: { type: Object, default: null },
  inventory: { type: Object, default: null },
  total: { type: Number, default: 16 },
  busy: { type: Boolean, default: false },
})
defineEmits(['attack'])

const power = computed(() => props.inventory?.attackPower || 0)
const owner = computed(() => {
  const t = props.territory
  if (!t || t.ownerId == null) return 'Libre'
  return String(t.ownerId) === String(props.myId) ? 'Toi' : 'Ennemi'
})
const chance = computed(() => (props.territory ? winChance(power.value, props.territory.defense) : 0))
const maxBar = computed(() => Math.max(power.value, props.territory?.defense || 0, 1))
const mine = computed(() => owner.value === 'Toi')
const tooStrong = computed(() => !mine.value && power.value > 0 && power.value * 1.2 < (props.territory?.defense || 0))

// Raison pour laquelle l'assaut est impossible
const blocked = computed(() => {
  if (mine.value) return 'Ce territoire est déjà à toi'
  if (props.player && props.player.attacksLeft === 0) return "Plus d'attaque disponible ce tour"
  if (power.value <= 0) return "Aucune unité pour attaquer"
  return ''
})
</script>

<template>
  <aside class="panel side">
    <h2 class="panel-title">Fiche du territoire</h2>

    <template v-if="!territory">
      <p class="muted help">Choisis un territoire sur la carte</p>
      <div class="summary">
        <div class="stat"><span>Territoires</span><span>{{ player?.territories?.length ?? 0 }} / {{ total }}</span></div>
        <div class="stat"><span>Revenu par tour</span><span class="gold">{{ player?.incomePerTurn ?? 0 }}</span></div>
        <div class="stat"><span>Attaques restantes</span><span>{{ player?.attacksLeft ?? 0 }}</span></div>
        <div class="stat"><span>Puissance d'attaque</span><span>{{ power }}</span></div>
      </div>
    </template>

    <template v-else>
      <div class="head">
        <h3>{{ territory.name }}</h3>
        <span class="chip">{{ coordOf(territory) }}</span>
        <span class="chip owner" :class="owner">{{ owner }}</span>
      </div>

      <div class="stats">
        <div class="stat"><span>Défense</span><span>{{ territory.defense }}</span></div>
        <div class="stat"><span>Revenu</span><span class="gold">{{ territory.income }}</span></div>
        <div class="stat"><span>Butin</span><span class="gold">{{ territory.loot }}</span></div>
      </div>

      <div v-if="!mine" class="compare">
        <div class="row"><span>Ton attaque</span><b>{{ power }}</b></div>
        <div class="bar"><span :style="{ width: (power / maxBar) * 100 + '%', background: 'var(--friend)' }"></span></div>
        <div class="row"><span>Défense</span><b>{{ territory.defense }}</b></div>
        <div class="bar"><span :style="{ width: (territory.defense / maxBar) * 100 + '%', background: 'var(--enemy)' }"></span></div>

        <div class="row chance"><span>Chance de victoire</span><b :style="{ color: chanceColor(chance) }">{{ Math.round(chance * 100) }} %</b></div>
        <div class="bar big"><span :style="{ width: chance * 100 + '%', background: chanceColor(chance) }"></span></div>
        <div class="label" :style="{ color: chanceColor(chance) }">{{ chanceLabel(chance) }}</div>
        <div v-if="tooStrong" class="locked">Trop défendu : renforce ton armée</div>
        <p class="muted hint">Pertes attendues : environ 10 % de chaque unité en cas de victoire, 30 % en cas de défaite.</p>
      </div>
      <p v-else class="muted hint">Ce territoire t'appartient et te rapporte {{ territory.income }} par tour.</p>

      <button class="btn btn-danger go" :disabled="!!blocked || busy" @click="$emit('attack')">Lancer l'assaut</button>
      <p v-if="blocked" class="reason">{{ blocked }}</p>
    </template>
  </aside>
</template>

<style scoped>
.side { width: 320px; flex: none; overflow-y: auto; animation: fade-in .25s ease; }
.help { margin: 0 0 16px; font-style: italic; }
.summary, .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.stats { grid-template-columns: repeat(3, 1fr); margin: 14px 0; }
.head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.head h3 { flex: 1 1 100%; font-size: 20px; color: var(--ink); }
.owner.Toi { border-color: var(--friend); color: var(--friend); }
.owner.Ennemi { border-color: var(--enemy); color: var(--enemy); }
.compare { border-top: 1px solid var(--border); padding-top: 12px; }
.row { display: flex; justify-content: space-between; font-size: 13px; margin: 8px 0 4px; }
.row.chance { margin-top: 16px; }
.bar { height: 8px; }
.bar.big { height: 12px; }
.label { font: 700 14px var(--font-title); text-transform: uppercase; letter-spacing: .1em; margin-top: 6px; }
.locked { margin-top: 8px; padding: 6px 8px; border: 1px dashed var(--danger); color: var(--danger); font-size: 12px; border-radius: var(--radius); }
.hint { font-size: 12px; margin: 10px 0; }
.go { width: 100%; margin-top: 8px; padding: 12px; font-size: 15px; letter-spacing: .12em; }
.reason { color: var(--danger); font-size: 12px; text-align: center; margin: 8px 0 0; }
</style>

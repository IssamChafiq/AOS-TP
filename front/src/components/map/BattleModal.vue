<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import UnitIcon from '../UnitIcon.vue'

// result : { mission, units (copie avant combat), territory, power }
const props = defineProps({ result: { type: Object, required: true } })
const emit = defineEmits(['close'])

const m = props.result.mission
const roll = ref(1)
const phase = ref(0) // 0 jet, 1 puissance, 2 tampon, 3 détails
const timers = []
let spin = null

const effective = computed(() => Math.round(m.attackPower * roll.value))
const defense = props.result.territory.defense
const maxBar = Math.max(effective.value, defense, m.attackPower * 1.2, 1)
const categories = [...new Set(props.result.units.filter((u) => u.qty > 0).map((u) => u.category))]

const lostUnits = (m.losses || []).filter((l) => l.qty > 0).map((l) => {
  const u = props.result.units.find((x) => x.unitId === l.unitId)
  return { ...l, name: u ? u.name : l.unitId, category: u ? u.category : 'infanterie' }
})

onMounted(() => {
  spin = setInterval(() => { roll.value = 0.8 + Math.random() * 0.4 }, 70)
  timers.push(setTimeout(() => { clearInterval(spin); roll.value = m.roll; phase.value = 1 }, 1000))
  timers.push(setTimeout(() => { phase.value = 2 }, 1700))
  timers.push(setTimeout(() => { phase.value = 3 }, 2300))
})
onBeforeUnmount(() => { clearInterval(spin); timers.forEach(clearTimeout) })
</script>

<template>
  <div class="modal-backdrop">
    <div class="modal battle">
      <h2 class="title">Assaut sur {{ result.territory.name }}</h2>

      <div class="sides">
        <div class="side">
          <div class="icons">
            <UnitIcon v-for="c in categories" :key="c" :category="c" :size="38" />
          </div>
          <div class="who">Ton armée</div>
          <div class="big">{{ m.attackPower }}</div>
        </div>
        <div class="vs">VS</div>
        <div class="side">
          <svg class="shield" viewBox="0 0 40 46" width="52" height="60">
            <path d="M3 4 H37 V24 Q37 38 20 44 Q3 38 3 24 Z" fill="#8c95a0" stroke="#111" stroke-width="2" />
            <path d="M20 8 V40 M7 20 H33" stroke="#2c3138" stroke-width="2" />
          </svg>
          <div class="who">{{ result.territory.name }}</div>
          <div class="big enemy">{{ defense }}</div>
        </div>
      </div>

      <div class="roll">
        <span class="muted">Jet de dés</span>
        <span class="roll-val" :class="{ done: phase >= 1 }">x{{ roll.toFixed(2) }}</span>
      </div>

      <div class="duel" :class="{ show: phase >= 1 }">
        <div class="row"><span>Puissance effective</span><b>{{ effective }}</b></div>
        <div class="bar"><span :style="{ width: (phase >= 1 ? effective / maxBar : 0) * 100 + '%', background: 'var(--friend)' }"></span></div>
        <div class="row"><span>Défense</span><b>{{ defense }}</b></div>
        <div class="bar"><span :style="{ width: (defense / maxBar) * 100 + '%', background: 'var(--enemy)' }"></span></div>
      </div>

      <div class="stamp-zone">
        <span v-if="phase >= 2" class="stamp big-stamp" :class="m.success ? 'stamp-ok' : 'stamp-ko'">{{ m.success ? 'Victoire' : 'Défaite' }}</span>
      </div>

      <div v-if="phase >= 3" class="details">
        <div v-if="lostUnits.length" class="losses">
          <div class="sub">Pertes</div>
          <div v-for="l in lostUnits" :key="l.unitId" class="loss"><UnitIcon :category="l.category" :size="28" /><span>{{ l.name }}</span><b class="neg">-{{ l.qty }}</b></div>
        </div>
        <div v-else class="muted">Aucune perte.</div>
        <div v-if="m.loot" class="loot">Butin : <b class="gold">+{{ m.loot }} or</b></div>
        <p v-if="m.report" class="report">{{ m.report }}</p>
        <button class="btn btn-primary back" @click="emit('close')">Retour à la carte</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.battle { width: 520px; text-align: center; }
.title { color: var(--gold); font-size: 18px; margin-bottom: 18px; }
.sides { display: flex; align-items: center; justify-content: space-around; }
.side { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 150px; }
.icons { display: flex; gap: 4px; min-height: 60px; align-items: center; flex-wrap: wrap; justify-content: center; max-width: 170px; }
.who { font: 600 12px var(--font-title); text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
.big { font: 700 40px var(--font-title); color: var(--friend); }
.big.enemy { color: var(--enemy); }
.vs { font: 700 20px var(--font-title); color: var(--gold); }
.roll { margin: 16px 0 10px; display: flex; flex-direction: column; align-items: center; }
.roll-val { font: 700 34px var(--font-title); color: var(--ink); font-variant-numeric: tabular-nums; }
.roll-val.done { color: var(--gold); animation: scale-in .25s ease; }
.duel { opacity: 0; transition: opacity .3s; text-align: left; }
.duel.show { opacity: 1; }
.row { display: flex; justify-content: space-between; font-size: 13px; margin: 8px 0 4px; }
.bar { height: 10px; }
.bar > span { transition: width .6s ease-out; }
.stamp-zone { height: 64px; display: flex; align-items: center; justify-content: center; }
.big-stamp { font-size: 30px; padding: 4px 22px; border-width: 4px; animation: slam .35s cubic-bezier(.2, 1.6, .4, 1) both; }
@keyframes slam { from { opacity: 0; transform: rotate(-6deg) scale(2.4); } to { opacity: .92; transform: rotate(-6deg) scale(1); } }
.details { animation: fade-in .3s ease; }
.sub { font: 600 11px var(--font-body); text-transform: uppercase; letter-spacing: .1em; color: var(--muted); margin-bottom: 6px; }
.loss { display: flex; align-items: center; gap: 10px; justify-content: center; margin: 4px 0; }
.neg { color: var(--danger); }
.loot { margin-top: 10px; font-size: 16px; }
.report { font-style: italic; color: var(--muted); border-top: 1px dashed var(--border); padding-top: 10px; margin: 12px 0; }
.back { margin-top: 4px; }
</style>

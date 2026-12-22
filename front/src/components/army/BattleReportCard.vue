<script setup>
import { computed } from 'vue'
import UnitIcon from '../UnitIcon.vue'

const props = defineProps({ mission: Object, territoryName: String, units: Object })
const m = computed(() => props.mission)
const effective = computed(() => Math.round(m.value.attackPower * m.value.roll))
const maxVal = computed(() => Math.max(effective.value, m.value.defense, 1))
const pct = (v) => Math.round((v / maxVal.value) * 100) + '%'
const fmtDate = (d) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const unitOf = (id) => props.units[id] || { name: id, category: 'infanterie' }
</script>

<template>
  <article class="card" :class="m.success ? 'win' : 'loss'">
    <span class="stamp big" :class="m.success ? 'stamp-ok' : 'stamp-ko'">{{ m.success ? 'Victoire' : 'Défaite' }}</span>
    <header>
      <h3>{{ territoryName }}</h3>
      <span class="muted date">{{ fmtDate(m.createdAt) }}</span>
    </header>

    <div class="duel">
      <div class="side">
        <div class="lab"><span>Attaque {{ m.attackPower }} x {{ Number(m.roll).toFixed(2) }}</span><b>{{ effective }}</b></div>
        <div class="bar"><span :style="{ width: pct(effective), background: 'var(--friend)' }"></span></div>
      </div>
      <div class="vs">VS</div>
      <div class="side">
        <div class="lab"><span>Défense</span><b>{{ m.defense }}</b></div>
        <div class="bar"><span :style="{ width: pct(m.defense), background: 'var(--enemy)' }"></span></div>
      </div>
    </div>

    <div class="foot">
      <div class="losses">
        <span class="muted small">Pertes</span>
        <span v-if="!m.losses || !m.losses.length" class="small">aucune</span>
        <span v-for="l in m.losses" :key="l.unitId" class="loss">
          <UnitIcon :category="unitOf(l.unitId).category" :size="24" />
          {{ unitOf(l.unitId).name }} <b class="neg">-{{ l.qty }}</b>
        </span>
      </div>
      <div v-if="m.loot > 0" class="loot gold">+{{ m.loot }} or</div>
    </div>

    <p v-if="m.report" class="report">{{ m.report }}</p>
  </article>
</template>

<style scoped>
.card {
  position: relative; padding: 16px 18px; border: 1px solid var(--border); border-left: 5px solid var(--friend);
  border-radius: var(--radius); background: linear-gradient(#262d1e, var(--panel));
  box-shadow: 0 3px 10px rgba(0,0,0,.45); animation: scale-in .25s ease;
}
.card.loss { border-left-color: var(--enemy); }
.big { position: absolute; top: 14px; right: 18px; transform: rotate(8deg); font-size: 18px; border-width: 3px; }
header { margin-bottom: 12px; }
h3 { font-size: 16px; color: var(--gold); }
.date { font-size: 12px; }
.duel { display: grid; grid-template-columns: 1fr 30px 1fr; gap: 10px; align-items: center; margin-bottom: 12px; }
.lab { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px; gap: 8px; }
.bar { height: 10px; }
.vs { text-align: center; font: 700 12px var(--font-title); color: var(--muted); }
.foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.losses { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.loss { display: inline-flex; align-items: center; gap: 5px; font-size: 13px; }
.neg { color: var(--danger); }
.small { font-size: 12px; }
.loot { font: 700 18px var(--font-title); }
.report {
  margin: 12px 0 0; padding: 10px 12px; font: italic 13px 'Courier New', monospace; line-height: 1.5;
  background: rgba(0,0,0,.3); border: 1px dashed var(--border); border-radius: 3px; color: #cfc8a8;
}
@media (max-width: 700px) { .duel { grid-template-columns: 1fr; } .vs { display: none; } }
</style>

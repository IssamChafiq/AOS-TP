<script setup>
import { ref, computed } from 'vue'
import UnitIcon from '../UnitIcon.vue'

const props = defineProps({
  unit: { type: Object, required: true },
  maxAttack: { type: Number, default: 1 },
  owned: { type: Number, default: 0 },
  available: { type: Number, default: 0 }, // or restant après le panier
  flash: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
})
const emit = defineEmits(['recruit'])

const qty = ref(1)
const labels = { infanterie: 'Infanterie', blinde: 'Blindé', aviation: 'Aviation', soutien: 'Soutien' }
const attackPct = computed(() => Math.round((props.unit.attack / (props.maxAttack || 1)) * 100))
const efficiency = computed(() => (props.unit.price ? ((props.unit.attack / props.unit.price) * 100).toFixed(1) : '-'))
const poor = computed(() => props.unit.price > props.available)

function setQty(v) { qty.value = Math.min(99, Math.max(1, Number(v) || 1)) }
function recruit() { emit('recruit', props.unit, qty.value); qty.value = 1 }
</script>

<template>
  <article class="card" :class="{ poor, flash }">
    <header class="head">
      <UnitIcon :category="unit.category" :size="56" />
      <div class="id">
        <h3>{{ unit.name }}</h3>
        <span class="chip">{{ labels[unit.category] || unit.category }}</span>
      </div>
      <span v-if="owned" class="owned">En service : {{ owned }}</span>
    </header>

    <div class="row">
      <span class="lbl">Puissance</span>
      <div class="bar"><span :style="{ width: attackPct + '%' }"></span></div>
      <b>{{ unit.attack }}</b>
    </div>
    <div class="row between">
      <span class="price gold">
        <svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e0b54a" stroke="#8a6a1c" stroke-width="2" /><circle cx="12" cy="12" r="6" fill="none" stroke="#8a6a1c" stroke-width="1.5" /></svg>
        {{ unit.price }}
      </span>
      <span class="muted eff">{{ efficiency }} puissance / 100 or</span>
    </div>
    <p class="desc muted">{{ unit.description }}</p>
    <div v-if="poor" class="warn">Fonds insuffisants</div>

    <footer class="foot">
      <div class="stepper">
        <button type="button" @click="setQty(qty - 1)" aria-label="Moins">-</button>
        <input :value="qty" type="number" min="1" max="99" @change="setQty($event.target.value)" />
        <button type="button" @click="setQty(qty + 1)" aria-label="Plus">+</button>
        <button type="button" class="five" @click="setQty(qty + 5)">+5</button>
      </div>
      <button class="btn btn-primary btn-sm" :disabled="busy" @click="recruit">Recruter</button>
    </footer>
  </article>
</template>

<style scoped>
.card {
  background: linear-gradient(160deg, var(--panel-2), var(--panel)); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 12px; display: flex; flex-direction: column; gap: 8px;
  box-shadow: inset 0 0 18px rgba(0,0,0,.35); transition: transform .15s, border-color .15s, opacity .2s;
}
.card:hover { transform: translateY(-2px); border-color: var(--accent); }
.card.poor { opacity: .6; }
.card.flash { animation: flash .7s ease; }
@keyframes flash {
  0% { box-shadow: 0 0 0 0 rgba(224,181,74,.9), inset 0 0 18px rgba(0,0,0,.35); border-color: var(--gold); }
  100% { box-shadow: 0 0 0 14px rgba(224,181,74,0), inset 0 0 18px rgba(0,0,0,.35); }
}
.head { display: flex; gap: 10px; align-items: center; position: relative; }
.id { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; min-width: 0; }
h3 { font-size: 15px; }
.owned { position: absolute; top: 0; right: 0; font-size: 11px; color: var(--friend); border: 1px solid var(--friend); border-radius: 3px; padding: 1px 6px; }
.row { display: flex; align-items: center; gap: 8px; }
.row.between { justify-content: space-between; }
.lbl { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; }
.row .bar { flex: 1; }
.price { display: inline-flex; align-items: center; gap: 5px; font-weight: 700; font-size: 18px; }
.eff { font-size: 11px; }
.desc { font-style: italic; font-size: 12px; margin: 0; flex: 1; }
.warn { font-size: 11px; color: var(--danger); text-transform: uppercase; letter-spacing: .06em; }
.foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 2px; }
.stepper { display: flex; align-items: center; gap: 3px; }
.stepper button {
  background: var(--bg-2); color: var(--ink); border: 1px solid var(--border); border-radius: 3px;
  width: 26px; height: 28px; cursor: pointer; font-weight: 700;
}
.stepper button:hover { border-color: var(--gold); }
.stepper .five { width: 32px; font-size: 11px; }
.stepper input {
  width: 40px; height: 28px; text-align: center; background: var(--bg); color: var(--ink);
  border: 1px solid var(--border); border-radius: 3px; -moz-appearance: textfield;
}
.stepper input::-webkit-outer-spin-button, .stepper input::-webkit-inner-spin-button { -webkit-appearance: none; }
</style>

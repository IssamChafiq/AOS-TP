<script setup>
import { ref, computed, onMounted } from 'vue'
import UnitIcon from '../components/UnitIcon.vue'
import UnitCard from '../components/recruit/UnitCard.vue'
import RequisitionForm from '../components/recruit/RequisitionForm.vue'
import { game, refreshCart, refreshInventory, toast } from '../store.js'
import { getUnits, addToCart } from '../api.js'

const units = ref([])
const loading = ref(true)
const category = ref('')
const sort = ref('attack')
const search = ref('')
const busy = ref(false)
const flashId = ref('')

const tabs = [
  { key: '', label: 'Toutes', icon: 'infanterie' },
  { key: 'infanterie', label: 'Infanterie', icon: 'infanterie' },
  { key: 'blinde', label: 'Blindés', icon: 'blinde' },
  { key: 'aviation', label: 'Aviation', icon: 'aviation' },
  { key: 'soutien', label: 'Soutien', icon: 'soutien' },
]

const maxAttack = computed(() => Math.max(1, ...units.value.map((u) => u.attack)))
const gold = computed(() => (game.inventory ? game.inventory.gold : 0))
const cartTotal = computed(() => (game.cart && game.cart.total) || 0)
const available = computed(() => gold.value - cartTotal.value)

const shown = computed(() => {
  const q = search.value.trim().toLowerCase()
  const list = units.value.filter((u) => (!category.value || u.category === category.value) && (!q || u.name.toLowerCase().includes(q)))
  const by = {
    attack: (a, b) => b.attack - a.attack,
    price: (a, b) => a.price - b.price,
    name: (a, b) => a.name.localeCompare(b.name),
  }
  return list.sort(by[sort.value])
})

function ownedOf(id) {
  const u = game.inventory && game.inventory.units && game.inventory.units.find((x) => x.unitId === id)
  return u ? u.qty : 0
}

async function recruit(unit, qty) {
  busy.value = true
  try {
    await addToCart(unit.id, qty)
    await refreshCart()
    toast(`${qty} x ${unit.name} ajouté à l'ordre`, 'success')
    flashId.value = unit.id
    setTimeout(() => { if (flashId.value === unit.id) flashId.value = '' }, 700)
  } catch (e) {
    toast(e.message || 'Ajout impossible', 'error')
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  try {
    await Promise.all([refreshCart(), refreshInventory()])
  } catch (e) {
    toast(e.message || 'Chargement impossible', 'error')
  }
  try {
    units.value = (await getUnits({ page: 1, pageSize: 100 })).items
  } catch (e) {
    toast(e.message || 'Catalogue indisponible', 'error')
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="recruit">
    <section class="panel barracks">
      <h2 class="panel-title">Caserne</h2>
      <div class="tabs">
        <button v-for="t in tabs" :key="t.key" :class="{ on: category === t.key }" @click="category = t.key">
          <UnitIcon :category="t.icon" :size="38" />
          <span>{{ t.label }}</span>
        </button>
      </div>
      <div class="tools">
        <select v-model="sort" aria-label="Tri">
          <option value="attack">Puissance</option>
          <option value="price">Prix</option>
          <option value="name">Nom</option>
        </select>
        <input v-model="search" type="search" placeholder="Rechercher une unité..." />
      </div>
      <p v-if="loading" class="muted">Chargement du catalogue...</p>
      <p v-else-if="!shown.length" class="muted">Aucune unité ne correspond.</p>
      <div class="grid">
        <UnitCard
          v-for="u in shown" :key="u.id" :unit="u" :max-attack="maxAttack"
          :owned="ownedOf(u.id)" :available="available" :flash="flashId === u.id" :busy="busy"
          @recruit="recruit"
        />
      </div>
    </section>
    <aside class="side">
      <RequisitionForm :units="units" />
    </aside>
  </div>
</template>

<style scoped>
.recruit { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 16px; align-items: start; }
.side { position: sticky; top: 0; }
.tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
.tabs button {
  display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 84px; padding: 8px 10px;
  background: var(--bg-2); color: var(--muted); border: 1px solid var(--border); border-radius: var(--radius);
  cursor: pointer; font: 600 11px var(--font-body); text-transform: uppercase; letter-spacing: .06em;
  transition: border-color .15s, color .15s, transform .15s;
}
.tabs button:hover { color: var(--ink); transform: translateY(-1px); }
.tabs button.on { border-color: var(--gold); color: var(--gold); background: var(--panel-2); box-shadow: 0 0 10px rgba(224,181,74,.25); }
.tools { display: flex; gap: 8px; margin-bottom: 14px; }
.tools select, .tools input {
  background: var(--bg); color: var(--ink); border: 1px solid var(--border); border-radius: var(--radius); padding: 7px 10px; font: 13px var(--font-body);
}
.tools input { flex: 1; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
@media (max-width: 1000px) { .recruit { grid-template-columns: 1fr; } .side { position: static; } }
</style>

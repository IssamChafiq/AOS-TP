<script setup>
import { ref, computed, onMounted } from 'vue'
import { getInventory, getOrders, getOrdersSummary } from '../api.js'

const inventory = ref(null)
const orders = ref([])
const summary = ref(null)
const error = ref('')

const ownedUnits = computed(() => (inventory.value ? inventory.value.units.filter((u) => u.qty > 0) : []))

async function load() {
  error.value = ''
  try {
    inventory.value = await getInventory()
    orders.value = (await getOrders({ page: 1, pageSize: 20, sort: 'createdAt' })).items
    summary.value = await getOrdersSummary()
  } catch (e) {
    error.value = e.message
  }
}

const date = (d) => new Date(d).toLocaleString('fr-FR')

onMounted(load)
</script>

<template>
  <h1>Polyvian</h1>
  <p v-if="error" class="error">{{ error }}</p>

  <div v-if="inventory" class="card">
    <p>Or : <strong>{{ inventory.gold }}</strong></p>
    <p>Puissance d'attaque : <strong>{{ inventory.attackPower }}</strong></p>
    <h3>Mes unités</h3>
    <p v-if="!ownedUnits.length" class="muted">Aucune unité pour le moment.</p>
    <ul>
      <li v-for="u in ownedUnits" :key="u.unitId">{{ u.qty }} x {{ u.name }} ({{ u.category }}, attaque {{ u.attack }})</li>
    </ul>
  </div>

  <div v-if="summary" class="card">
    <h3>Résumé des commandes</h3>
    <p>
      {{ summary.totalOrders }} commande(s), {{ summary.totalSpent }} dépensé.
      En attente : {{ summary.byStatus.PENDING }},
      payées : {{ summary.byStatus.PAID }},
      livrées : {{ summary.byStatus.DELIVERED }},
      annulées : {{ summary.byStatus.CANCELLED }}.
    </p>
  </div>

  <h3>Mes commandes <button @click="load">Rafraîchir</button></h3>
  <p v-if="!orders.length" class="muted">Aucune commande.</p>
  <table v-else>
    <thead>
      <tr><th>Date</th><th>Statut</th><th>Raison</th><th>Total</th></tr>
    </thead>
    <tbody>
      <tr v-for="o in orders" :key="o.id">
        <td>{{ date(o.createdAt) }}</td>
        <td><span :class="['status', 'status-' + o.status]">{{ o.status }}</span></td>
        <td>{{ o.reason || '' }}</td>
        <td>{{ o.total }}</td>
      </tr>
    </tbody>
  </table>
</template>

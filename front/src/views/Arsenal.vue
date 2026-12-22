<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getUnits, addToCart } from '../api.js'

const units = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 12
const q = ref('')
const category = ref('')
const sort = ref('name')
const qtys = reactive({})
const message = ref('')
const error = ref('')

async function load() {
  error.value = ''
  try {
    const data = await getUnits({ page: page.value, pageSize, q: q.value, category: category.value, sort: sort.value })
    units.value = data.items
    total.value = data.total
  } catch (e) {
    error.value = e.message
  }
}

function search() {
  page.value = 1
  load()
}

function go(delta) {
  page.value += delta
  load()
}

async function add(unit) {
  message.value = ''
  error.value = ''
  try {
    const qty = Number(qtys[unit.id] || 1)
    await addToCart(unit.id, qty)
    message.value = `${qty} x ${unit.name} ajouté au panier.`
  } catch (e) {
    error.value = e.message
  }
}

onMounted(load)
</script>

<template>
  <h1>Arsenal</h1>
  <div class="toolbar">
    <input v-model="q" placeholder="Rechercher" @keyup.enter="search" />
    <select v-model="category" @change="search">
      <option value="">Toutes les catégories</option>
      <option value="infanterie">Infanterie</option>
      <option value="blinde">Blindé</option>
      <option value="aviation">Aviation</option>
      <option value="soutien">Soutien</option>
    </select>
    <select v-model="sort" @change="search">
      <option value="name">Nom</option>
      <option value="price">Prix</option>
      <option value="attack">Attaque</option>
    </select>
    <button @click="search">Rechercher</button>
  </div>
  <p v-if="message" class="ok">{{ message }}</p>
  <p v-if="error" class="error">{{ error }}</p>
  <table>
    <thead>
      <tr><th>Nom</th><th>Catégorie</th><th>Attaque</th><th>Prix</th><th>Description</th><th>Quantité</th><th></th></tr>
    </thead>
    <tbody>
      <tr v-for="u in units" :key="u.id">
        <td>{{ u.name }}</td>
        <td>{{ u.category }}</td>
        <td>{{ u.attack }}</td>
        <td>{{ u.price }}</td>
        <td>{{ u.description }}</td>
        <td><input v-model="qtys[u.id]" class="qty" type="number" min="1" max="100" placeholder="1" /></td>
        <td><button @click="add(u)">Ajouter au panier</button></td>
      </tr>
    </tbody>
  </table>
  <p class="muted">
    <button :disabled="page <= 1" @click="go(-1)">Précédent</button>
    Page {{ page }} ({{ total }} unités)
    <button :disabled="page * pageSize >= total" @click="go(1)">Suivant</button>
  </p>
</template>

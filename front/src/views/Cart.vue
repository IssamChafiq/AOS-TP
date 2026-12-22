<script setup>
import { ref, onMounted } from 'vue'
import { getCart, removeFromCart, checkout } from '../api.js'

const cart = ref(null)
const simulateFail = ref(false)
const error = ref('')
const done = ref(false)

async function load() {
  try {
    cart.value = await getCart()
  } catch (e) {
    error.value = e.message
  }
}

async function remove(unitId) {
  error.value = ''
  try {
    cart.value = await removeFromCart(unitId)
  } catch (e) {
    error.value = e.message
  }
}

async function validate() {
  error.value = ''
  try {
    await checkout(simulateFail.value ? 'fail' : undefined)
    done.value = true
    await load()
  } catch (e) {
    error.value = e.message
  }
}

onMounted(load)
</script>

<template>
  <h1>Panier</h1>
  <p v-if="error" class="error">{{ error }}</p>
  <p v-if="done" class="ok">
    Commande envoyée, elle est en cours de traitement.
    <router-link to="/polyvian">Voir mes commandes sur la page Polyvian</router-link>
  </p>
  <template v-if="cart">
    <p v-if="!cart.items.length" class="muted">Le panier est vide.</p>
    <table v-else>
      <thead>
        <tr><th>Unité</th><th>Quantité</th><th>Prix</th><th>Sous-total</th><th></th></tr>
      </thead>
      <tbody>
        <tr v-for="i in cart.items" :key="i.unitId">
          <td>{{ i.name }}</td>
          <td>{{ i.qty }}</td>
          <td>{{ i.price }}</td>
          <td>{{ i.qty * i.price }}</td>
          <td><button class="danger" @click="remove(i.unitId)">Retirer</button></td>
        </tr>
      </tbody>
    </table>
    <template v-if="cart.items.length">
      <p><strong>Total : {{ cart.total }}</strong></p>
      <label><input v-model="simulateFail" type="checkbox" /> Simuler un paiement refusé</label>
      <p><button @click="validate">Valider la commande</button></p>
    </template>
  </template>
</template>

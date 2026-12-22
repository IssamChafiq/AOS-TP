<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getToken, clearToken, getMe } from './api.js'

const route = useRoute()
const router = useRouter()
const logged = ref(false)
const email = ref('')

// Met à jour l'état de connexion à chaque changement de page
async function refresh() {
  logged.value = !!getToken()
  if (!logged.value) {
    email.value = ''
    return
  }
  try {
    email.value = (await getMe()).email
  } catch {
    logged.value = !!getToken()
  }
}

function logout() {
  clearToken()
  logged.value = false
  email.value = ''
  router.push('/connexion')
}

onMounted(refresh)
watch(() => route.fullPath, refresh)
</script>

<template>
  <header class="header">
    <strong class="brand">Polyvian</strong>
    <nav class="nav">
      <router-link to="/polyvian">Polyvian</router-link>
      <router-link to="/arsenal">Arsenal</router-link>
      <router-link to="/panier">Panier</router-link>
      <router-link to="/carte">Carte</router-link>
    </nav>
    <div class="user">
      <template v-if="logged">
        <span>{{ email || 'connecté' }}</span>
        <button @click="logout">Déconnexion</button>
      </template>
      <router-link v-else to="/connexion">Connexion</router-link>
    </div>
  </header>
  <main class="main">
    <router-view />
  </main>
</template>

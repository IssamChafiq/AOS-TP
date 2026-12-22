<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { register, login } from '../api.js'

const router = useRouter()
const mode = ref('login')
const email = ref('')
const password = ref('')
const error = ref('')

async function submit() {
  error.value = ''
  try {
    if (mode.value === 'register') await register(email.value, password.value)
    await login(email.value, password.value)
    router.push('/polyvian')
  } catch (e) {
    error.value = e.message
  }
}
</script>

<template>
  <h1>{{ mode === 'login' ? 'Connexion' : 'Inscription' }}</h1>
  <form class="form card" @submit.prevent="submit">
    <input v-model="email" type="email" placeholder="Email" required />
    <input v-model="password" type="password" placeholder="Mot de passe (8 caractères min.)" minlength="8" required />
    <button type="submit">{{ mode === 'login' ? 'Se connecter' : "S'inscrire" }}</button>
    <p v-if="error" class="error">{{ error }}</p>
    <a href="#" @click.prevent="mode = mode === 'login' ? 'register' : 'login'">
      {{ mode === 'login' ? 'Pas de compte ? Inscription' : 'Déjà un compte ? Connexion' }}
    </a>
  </form>
</template>

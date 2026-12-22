<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { login, register } from '../api.js'
import { refreshAll } from '../store.js'

const router = useRouter()
const mode = ref('login') // login | register
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  try {
    if (mode.value === 'register') await register(email.value, password.value)
    await login(email.value, password.value)
    await refreshAll()
    router.push('/carte')
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="title-screen">
    <div class="bg-grid"></div>
    <svg class="bg-topo" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
      <g v-for="i in 9" :key="i" :style="{ animationDelay: -i * 2 + 's' }" class="contour">
        <ellipse cx="400" cy="300" :rx="40 + i * 50" :ry="25 + i * 32" :transform="`rotate(${i * 7} 400 300)`" />
      </g>
      <path d="M0 450 Q200 380 400 440 T800 400" />
      <path d="M0 150 Q250 220 450 140 T800 180" />
    </svg>

    <div class="center">
      <h1 class="big-title">Polyvian</h1>
      <p class="subtitle">Conquiers la carte, territoire par territoire</p>

      <form class="panel card" @submit.prevent="submit">
        <div class="tabs">
          <button type="button" :class="{ on: mode === 'login' }" @click="mode = 'login'">Connexion</button>
          <button type="button" :class="{ on: mode === 'register' }" @click="mode = 'register'">Engagement</button>
        </div>
        <label>Email<input v-model="email" type="email" required autocomplete="username" /></label>
        <label>Mot de passe<input v-model="password" type="password" required autocomplete="current-password" /></label>
        <p v-if="error" class="err">{{ error }}</p>
        <button class="btn btn-primary go" :disabled="loading">Entrer en guerre</button>
        <p class="hint muted">Compte de test : admin@polyvian.fr / admin1234</p>
      </form>
    </div>
  </div>
</template>

<style scoped>
.title-screen { position: relative; min-height: 100vh; overflow: hidden; display: flex; align-items: center; justify-content: center; }
.bg-grid {
  position: absolute; inset: -80px; opacity: .8;
  background-image: linear-gradient(rgba(224,181,74,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(224,181,74,.07) 1px, transparent 1px);
  background-size: 60px 60px; animation: drift 30s linear infinite;
}
@keyframes drift { to { transform: translate(60px, 60px); } }
.bg-topo { position: absolute; inset: 0; width: 100%; height: 100%; color: rgba(95,160,82,.22); stroke-width: 1.2; }
.contour { transform-origin: 400px 300px; animation: breathe 18s ease-in-out infinite; }
@keyframes breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
.center { position: relative; display: flex; flex-direction: column; align-items: center; padding: 24px; }
.big-title {
  font-size: clamp(48px, 9vw, 96px); color: var(--gold); letter-spacing: .25em; margin: 0;
  text-shadow: 0 3px 0 #6b4f12, 0 0 40px rgba(224,181,74,.35);
}
.subtitle { color: var(--muted); font-style: italic; margin: 8px 0 28px; font-family: var(--font-title); }
.card { width: 360px; max-width: 100%; display: flex; flex-direction: column; gap: 12px; background: rgba(32,38,26,.92); }
.tabs { display: flex; border-bottom: 1px solid var(--border); margin-bottom: 4px; }
.tabs button {
  flex: 1; background: none; border: 0; border-bottom: 2px solid transparent; color: var(--muted);
  padding: 8px; cursor: pointer; font: 600 13px var(--font-title); text-transform: uppercase; letter-spacing: .1em;
}
.tabs button.on { color: var(--gold); border-bottom-color: var(--gold); }
label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; }
.err { color: var(--danger); margin: 0; font-size: 13px; }
.go { margin-top: 4px; padding: 11px; }
.hint { margin: 0; font-size: 12px; text-align: center; }
</style>

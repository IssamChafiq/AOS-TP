<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { clearToken, endTurn, getToken } from './api.js'
import { game, refreshAll, resetGame, toast } from './store.js'

const route = useRoute()
const router = useRouter()
const inShell = computed(() => route.path !== '/connexion')

const cartCount = computed(() => (game.cart?.items || []).reduce((s, i) => s + (i.qty || 0), 0))

async function onEndTurn() {
  try {
    const r = await endTurn()
    toast(`Tour ${r.turn} terminé : +${r.income} or`, 'success')
    await refreshAll()
  } catch (e) {
    toast(e.message, 'error')
  }
}

function logout() {
  clearToken()
  resetGame()
  router.push('/connexion')
}

onMounted(() => { if (getToken()) refreshAll() })
// Charge l'état en entrant dans le shell
watch(inShell, (v) => { if (v && getToken()) refreshAll() })
</script>

<template>
  <router-view v-if="!inShell" />
  <div v-else class="shell">
    <header class="hud">
      <div class="logo">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
          <path d="M12 2 L21 6 V12 Q21 18 12 22 Q3 18 3 12 V6 Z" />
          <path d="M12 7 L13.5 11 H17.5 L14.3 13.4 L15.5 17.5 L12 15 L8.5 17.5 L9.7 13.4 L6.5 11 H10.5 Z" fill="currentColor" stroke="none" />
        </svg>
        <span>Polyvian</span>
      </div>

      <div class="counters">
        <div class="counter" title="Or">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--gold)" stroke-width="1.8"><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="5" /></svg>
          <div class="stat"><span>Or</span><span :key="game.inventory?.gold" class="val gold">{{ game.inventory?.gold ?? '-' }}</span></div>
        </div>
        <div class="counter" title="Puissance">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--enemy)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3 L5 14 H11 L10 21 L19 10 H13 Z" /></svg>
          <div class="stat"><span>Puissance</span><span :key="game.inventory?.attackPower" class="val">{{ game.inventory?.attackPower ?? '-' }}</span></div>
        </div>
        <div class="counter" title="Tour">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--muted)" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 7 V12 L15.5 14" /></svg>
          <div class="stat"><span>Tour</span><span :key="game.player?.turn" class="val">{{ game.player?.turn ?? '-' }}</span></div>
        </div>
        <div class="counter" title="Attaques restantes">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--friend)" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" /><path d="M12 2 V6 M12 18 V22 M2 12 H6 M18 12 H22" /></svg>
          <div class="stat"><span>Attaques</span><span :key="game.player?.attacksLeft" class="val">{{ game.player?.attacksLeft ?? '-' }}</span></div>
        </div>
        <div class="counter" title="Revenu par tour">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16 L10 10 L14 14 L20 7" /><path d="M15 7 H20 V12" /></svg>
          <div class="stat"><span>Revenu</span><span :key="game.player?.incomePerTurn" class="val gold">+{{ game.player?.incomePerTurn ?? '-' }} / tour</span></div>
        </div>
      </div>

      <div class="hud-right">
        <button class="btn btn-primary end-turn" @click="onEndTurn">Fin du tour</button>
        <span class="muted user">{{ game.user?.email }}</span>
        <button class="btn btn-sm" @click="logout">Quitter</button>
      </div>
    </header>

    <nav class="rail">
      <router-link to="/carte" class="tab">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 6 L9 4 L15 6 L21 4 V18 L15 20 L9 18 L3 20 Z" /><path d="M9 4 V18 M15 6 V20" /></svg>
        <span>Carte</span>
      </router-link>
      <router-link to="/recrutement" class="tab">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2" /><path d="M3 20 Q3 13.5 9 13.5 Q15 13.5 15 20" /><path d="M19 8 V14 M16 11 H22" /></svg>
        <span>Recrutement</span>
        <b v-if="cartCount > 0" class="badge">{{ cartCount }}</b>
      </router-link>
      <router-link to="/armee" class="tab">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 2.5 L20 6 V12 Q20 18 12 21.5 Q4 18 4 12 V6 Z" /><path d="M8.5 11 L12 8 L15.5 11 M8.5 15 L12 12 L15.5 15" stroke-linecap="round" /></svg>
        <span>Armée</span>
      </router-link>
      <router-link to="/rapports" class="tab">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3 H14 L19 8 V21 H6 Z" /><path d="M14 3 V8 H19 M9 12 H16 M9 16 H16" /></svg>
        <span>Rapports</span>
      </router-link>
    </nav>

    <main class="content"><router-view /></main>
  </div>

  <div class="toasts">
    <transition-group name="toast">
      <div v-for="t in game.toasts" :key="t.id" class="toast" :class="'toast-' + t.kind">{{ t.message }}</div>
    </transition-group>
  </div>
</template>

<style scoped>
.shell { height: 100vh; display: grid; grid-template-columns: 100px 1fr; grid-template-rows: 64px 1fr; }
.hud {
  grid-column: 1 / 3; display: flex; align-items: center; gap: 24px; padding: 0 16px;
  background: linear-gradient(#262d1e, #1a1e14); border-bottom: 2px solid var(--border);
  box-shadow: 0 2px 10px rgba(0,0,0,.5); z-index: 5;
}
.logo { display: flex; align-items: center; gap: 8px; color: var(--gold); font: 700 20px var(--font-title); letter-spacing: .15em; text-transform: uppercase; }
.counters { display: flex; gap: 22px; flex: 1; justify-content: center; }
.counter { display: flex; align-items: center; gap: 8px; }
.counter .stat > :last-child { font-size: 17px; line-height: 1.1; }
.val { display: inline-block; animation: pulse .5s ease; }
@keyframes pulse { 0% { transform: scale(1.35); filter: brightness(1.6); } 100% { transform: scale(1); filter: none; } }
.hud-right { display: flex; align-items: center; gap: 12px; }
.end-turn { font-size: 15px; padding: 10px 22px; }
.user { font-size: 12px; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.rail { background: var(--bg-2); border-right: 2px solid var(--border); display: flex; flex-direction: column; padding-top: 8px; }
.tab {
  position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px;
  padding: 12px 4px; color: var(--muted); text-decoration: none; font-size: 11px;
  text-transform: uppercase; letter-spacing: .03em; border-left: 3px solid transparent; transition: .15s;
}
.tab:hover { color: var(--ink); background: rgba(255,255,255,.03); }
.tab.router-link-active { color: var(--gold); border-left-color: var(--gold); background: rgba(224,181,74,.08); }
.badge {
  position: absolute; top: 6px; right: 12px; min-width: 18px; padding: 1px 5px; border-radius: 9px;
  background: var(--gold); color: #1b1608; font-size: 11px; text-align: center;
}
.content { overflow: auto; padding: 16px; min-width: 0; }

.toasts { position: fixed; right: 16px; bottom: 16px; display: flex; flex-direction: column; gap: 8px; z-index: 200; }
.toast {
  padding: 10px 16px; border-radius: var(--radius); background: var(--panel-2); border-left: 4px solid var(--muted);
  box-shadow: 0 4px 14px rgba(0,0,0,.6); max-width: 340px; font-size: 14px;
}
.toast-success { border-left-color: var(--friend); }
.toast-error { border-left-color: var(--danger); }
.toast-enter-active, .toast-leave-active { transition: all .3s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(40px); }

@media (max-width: 900px) {
  .shell { grid-template-columns: 1fr; grid-template-rows: auto 1fr 60px; }
  .hud { flex-wrap: wrap; padding: 8px; gap: 8px; }
  .counters { flex-wrap: wrap; gap: 10px; }
  .rail { grid-row: 3; flex-direction: row; justify-content: space-around; border-right: 0; border-top: 2px solid var(--border); padding: 0; }
  .tab { flex-direction: row; border-left: 0; padding: 6px; }
  .tab span:not(.badge) { display: none; }
}
</style>

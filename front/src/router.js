import { createRouter, createWebHistory } from 'vue-router'
import { getToken } from './api.js'
import Login from './views/Login.vue'
import MapView from './views/MapView.vue'
import Recruit from './views/Recruit.vue'
import Army from './views/Army.vue'
import Reports from './views/Reports.vue'

const routes = [
  { path: '/', redirect: () => (getToken() ? '/carte' : '/connexion') },
  { path: '/connexion', component: Login, meta: { public: true } },
  { path: '/carte', component: MapView },
  { path: '/recrutement', component: Recruit },
  { path: '/armee', component: Army },
  { path: '/rapports', component: Reports },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({ history: createWebHistory(), routes })

// Les pages privées demandent un token
router.beforeEach((to) => {
  if (!to.meta.public && !getToken()) return '/connexion'
})

export default router

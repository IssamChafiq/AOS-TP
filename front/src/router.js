import { createRouter, createWebHistory } from 'vue-router'
import { getToken } from './api.js'
import Login from './views/Login.vue'
import Arsenal from './views/Arsenal.vue'
import Cart from './views/Cart.vue'
import Polyvian from './views/Polyvian.vue'
import MapView from './views/MapView.vue'

const routes = [
  { path: '/', redirect: () => (getToken() ? '/polyvian' : '/connexion') },
  { path: '/connexion', component: Login, meta: { public: true } },
  { path: '/arsenal', component: Arsenal },
  { path: '/panier', component: Cart },
  { path: '/polyvian', component: Polyvian },
  { path: '/carte', component: MapView, meta: { public: true } },
]

const router = createRouter({ history: createWebHistory(), routes })

// Les pages privées demandent un token
router.beforeEach((to) => {
  if (!to.meta.public && !getToken()) return '/connexion'
})

export default router

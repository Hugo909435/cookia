import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/', component: () => import('../views/HomeView.vue') },
  { path: '/recettes', component: () => import('../views/ListView.vue') },
  { path: '/recettes/nouvelle', component: () => import('../views/RecipeFormView.vue') },
  { path: '/recettes/:id/modifier', component: () => import('../views/RecipeFormView.vue') },
  { path: '/recettes/:id', component: () => import('../views/RecipeDetailView.vue') },
  { path: '/ai', component: () => import('../views/AIChatView.vue') },
  { path: '/reglages', component: () => import('../views/SettingsView.vue') }
]

export default createRouter({
  history: createWebHashHistory(),
  routes
})

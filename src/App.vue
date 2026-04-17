<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import BottomNav from './components/BottomNav.vue'

const toast = ref(null)
const toastVisible = ref(false)
let toastTimer = null

function showToast(e) {
  if (toastTimer) clearTimeout(toastTimer)
  toast.value = e.detail
  toastVisible.value = true
  toastTimer = setTimeout(() => {
    toastVisible.value = false
    toastTimer = null
  }, 3000)
}

onMounted(() => window.addEventListener('toast', showToast))
onBeforeUnmount(() => window.removeEventListener('toast', showToast))
</script>

<template>
  <RouterView v-slot="{ Component }">
    <Transition name="fade" mode="out-in">
      <component :is="Component" :key="$route.fullPath" />
    </Transition>
  </RouterView>

  <BottomNav />

  <Transition name="toast-fade">
    <div v-if="toastVisible" class="toast">{{ toast }}</div>
  </Transition>
</template>

<style>
/* ============================
   CSS VARIABLES — Design System
   ============================ */
:root {
  --bg-page:    #FDF8F5;
  --bg-surface: #FFFFFF;
  --bg-muted:   #F5EDE8;
  --bg-input:   #FAF4F0;

  --pink-light:  #FDEEF2;
  --pink-mid:    #F2B8C6;
  --pink-strong: #D4728A;
  --pink-dark:   #A84D65;

  --beige-light:  #F7EFE7;
  --beige-mid:    #E8D5C4;
  --beige-strong: #C4A882;
  --beige-dark:   #8C6D4F;

  --text-primary:     #2D1F1A;
  --text-secondary:   #8A6F65;
  --text-placeholder: #C4A89A;

  --border-soft: #EDE0D8;
  --border-mid:  #D9C4B8;

  --accent:       #D4728A;
  --accent-light: #FDEEF2;
  --accent-hover: #C05878;

  --success: #7DAF8A;
  --error:   #C0614A;

  --shadow-sm: 0 1px 4px rgba(45, 31, 26, 0.07);
  --shadow-md: 0 4px 16px rgba(45, 31, 26, 0.10);
  --shadow-lg: 0 8px 32px rgba(45, 31, 26, 0.13);

  --text-xs:   11px;
  --text-sm:   13px;
  --text-base: 15px;
  --text-lg:   17px;
  --text-xl:   22px;
  --text-2xl:  28px;
}

/* ============================
   GLOBAL RESET & BASE
   ============================ */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  height: 100%;
  font-size: 16px;
}

body {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: var(--text-base);
  color: var(--text-primary);
  background: var(--bg-page);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  overscroll-behavior: none;
}

button, input, select, textarea {
  font-family: inherit;
  font-size: inherit;
}

a { color: inherit; }

/* ============================
   TRANSITIONS
   ============================ */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ============================
   TOAST
   ============================ */
.toast {
  position: fixed;
  bottom: calc(72px + env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  background: var(--text-primary);
  color: white;
  border-radius: 12px;
  padding: 12px 20px;
  font-size: var(--text-sm);
  font-weight: 500;
  white-space: nowrap;
  z-index: 200;
  box-shadow: var(--shadow-md);
  max-width: calc(100vw - 40px);
  white-space: normal;
  text-align: center;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.toast-fade-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(8px);
}

.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(8px);
}
</style>

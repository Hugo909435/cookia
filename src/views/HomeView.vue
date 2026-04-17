<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useRecipesStore } from '../stores/recipes.js'
import logoUrl from '../assets/logo/transparent-logo.svg'

const router = useRouter()
const store = useRecipesStore()

const recent = computed(() =>
  [...store.recipes]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 6)
)


function imgSrc(recipe) {
  return recipe.imageUrl || recipe.imageData || null
}

function initials(name) {
  return name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('')
}

function categoryClass(cat) {
  const map = { 'Entrée': 'cat-entree', 'Plat principal': 'cat-plat', 'Dessert': 'cat-dessert', 'Autre': 'cat-autre' }
  return map[cat] || 'cat-autre'
}
</script>

<template>
  <div class="home-view">

    <!-- HERO -->
    <header class="hero">
      <img :src="logoUrl" alt="Cookia" class="hero-logo" />
      <h1 class="hero-title">Cookia</h1>
      <p class="hero-subtitle">Ton livre de recettes intelligent</p>
    </header>

    <!-- RECETTES RÉCENTES -->
    <section v-if="recent.length > 0" class="section">
      <div class="section-header">
        <h2 class="section-title">Recettes récentes</h2>
        <RouterLink to="/recettes" class="section-link">Tout voir</RouterLink>
      </div>

      <div class="scroll-row">
        <RouterLink
          v-for="r in recent"
          :key="r.id"
          :to="`/recettes/${r.id}`"
          class="mini-card-link"
        >
          <article class="mini-card">
            <div class="mini-img">
              <img v-if="imgSrc(r)" :src="imgSrc(r)" :alt="r.name" />
              <div v-else class="mini-placeholder">{{ initials(r.name) }}</div>
            </div>
            <div class="mini-body">
              <p class="mini-title">{{ r.name }}</p>
              <span class="badge" :class="categoryClass(r.category)">{{ r.category }}</span>
            </div>
          </article>
        </RouterLink>
      </div>
    </section>

    <!-- ÉTAT VIDE -->
    <div v-else class="empty-state">
      <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
        <!-- Assiette -->
        <ellipse cx="40" cy="46" rx="26" ry="6" fill="var(--pink-light)" />
        <ellipse cx="40" cy="43" rx="26" ry="6" fill="none" stroke="var(--accent)" stroke-width="2"/>
        <ellipse cx="40" cy="43" rx="18" ry="4" fill="none" stroke="var(--accent)" stroke-width="1.5" opacity="0.5"/>
        <!-- Fourchette gauche -->
        <line x1="14" y1="22" x2="14" y2="42" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/>
        <line x1="11" y1="22" x2="11" y2="30" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/>
        <line x1="17" y1="22" x2="17" y2="30" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/>
        <path d="M11 30 Q14 34 17 30" stroke="var(--accent)" stroke-width="1.5" fill="none"/>
        <!-- Couteau droit -->
        <line x1="66" y1="22" x2="66" y2="44" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/>
        <path d="M66 22 Q70 26 68 32 L66 34" stroke="var(--accent)" stroke-width="1.5" fill="var(--pink-light)" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <p class="empty-title">Aucune recette pour l'instant</p>
      <p class="empty-desc">Commence par ajouter ta première recette via l'IA ou en saisie manuelle.</p>
    </div>

    <!-- AJOUTER UNE RECETTE -->
    <section class="section">
      <h2 class="section-title" :style="{ marginTop: recent.length === 0 ? '28px' : '28px' }">Ajouter une recette</h2>
      <div class="cta-grid">

        <button class="cta-card" @click="router.push('/ai')">
          <div class="cta-circle cta-circle-ai">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--pink-strong)" stroke-width="1.5" stroke-linecap="round">
              <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.64 5.64l2.12 2.12M16.24 16.24l2.12 2.12M5.64 18.36l2.12-2.12M16.24 7.76l2.12-2.12"/>
            </svg>
          </div>
          <span class="cta-label">Via l'IA</span>
          <span class="cta-desc">Génère une recette</span>
        </button>

        <button class="cta-card" @click="router.push('/recettes/nouvelle')">
          <div class="cta-circle cta-circle-manual">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--beige-dark)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 20h9"/>
              <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>
            </svg>
          </div>
          <span class="cta-label">Manuellement</span>
          <span class="cta-desc">Saisie libre</span>
        </button>

      </div>
    </section>

    <div class="page-bottom-pad" />
  </div>
</template>

<style scoped>
.home-view {
  min-height: 100dvh;
  background: var(--bg-page);
  padding-bottom: 100px;
}

/* ── Hero ── */
.hero {
  height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, var(--pink-light) 0%, var(--bg-page) 100%);
  padding-top: env(safe-area-inset-top);
}

.hero-logo {
  height: 64px;
  width: auto;
  object-fit: contain;
  margin-bottom: 12px;
}

.hero-title {
  font-family: Georgia, serif;
  font-size: 32px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1;
}

.hero-subtitle {
  font-size: 14px;
  color: var(--text-secondary);
  margin-top: 4px;
}

/* ── Sections ── */
.section {
  padding: 0 16px;
  margin-top: 28px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.section-title {
  font-family: Georgia, serif;
  font-size: 17px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.section-header .section-title {
  margin-bottom: 0;
}

.section-link {
  font-size: 13px;
  color: var(--accent);
  text-decoration: none;
  font-weight: 500;
}

/* ── Scroll row ── */
.scroll-row {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding: 12px 0 12px;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  margin: 0 -16px;
  padding-left: 16px;
  padding-right: 16px;
}

.scroll-row::-webkit-scrollbar { display: none; }

.mini-card-link {
  flex-shrink: 0;
  width: 160px;
  min-width: 160px;
  scroll-snap-align: start;
  text-decoration: none;
  display: block;
}

/* ── Mini card ── */
.mini-card {
  background: white;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(45, 31, 26, 0.08);
  cursor: pointer;
  transition: transform 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.mini-card:active { transform: scale(0.97); }

.mini-img {
  height: 110px;
  width: 100%;
  overflow: hidden;
  background: linear-gradient(135deg, var(--pink-light), var(--beige-light));
}

.mini-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.mini-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: Georgia, serif;
  font-size: 18px;
  font-weight: 600;
  color: var(--pink-strong);
  opacity: 0.7;
}

.mini-body {
  padding: 10px 12px;
}

.mini-title {
  font-family: Georgia, serif;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-bottom: 6px;
}

/* ── Badges ── */
.badge {
  border-radius: 20px;
  padding: 2px 8px;
  font-size: 10px;
  font-weight: 600;
  display: inline-block;
  white-space: nowrap;
}

.cat-entree  { background: #EEF4FF; color: #3A5FA0; }
.cat-plat    { background: #EEF7F1; color: #2E7048; }
.cat-dessert { background: #FFF0F3; color: #A84D65; }
.cat-autre   { background: #F5EDE8; color: #8C6D4F; }

/* ── Empty state ── */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-top: 32px;
  padding: 0 32px;
}

.empty-title {
  font-family: Georgia, serif;
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin-top: 16px;
}

.empty-desc {
  font-size: 14px;
  color: var(--text-secondary);
  margin-top: 8px;
  line-height: 1.6;
}

/* ── CTA cards ── */
.cta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.cta-card {
  background: white;
  border: none;
  border-radius: 20px;
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  box-shadow: 0 2px 12px rgba(45, 31, 26, 0.08);
  transition: transform 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.cta-card:active { transform: scale(0.97); }

.cta-circle {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cta-circle-ai     { background: var(--pink-light); }
.cta-circle-manual { background: var(--beige-light); }

.cta-label {
  font-family: Georgia, serif;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.cta-desc {
  font-size: 12px;
  color: var(--text-secondary);
}

.page-bottom-pad { height: 20px; }
</style>

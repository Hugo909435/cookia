<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRecipesStore } from '../stores/recipes.js'

const store = useRecipesStore()

const search = ref('')
const activeCategory = ref('Tout')
const isTablet = ref(window.innerWidth >= 600)

const categories = ['Tout', 'Entrée', 'Plat principal', 'Dessert', 'Autre']

const list = computed(() => store.filteredRecipes(search.value, activeCategory.value))

function onResize() {
  isTablet.value = window.innerWidth >= 600
}

onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

function formatTime(recipe) {
  const total = (recipe.prepTime || 0) + (recipe.cookTime || 0)
  if (!total) return null
  if (total < 60) return `${total} min`
  const h = Math.floor(total / 60)
  const m = total % 60
  return m ? `${h}h ${m} min` : `${h}h`
}

function categoryClass(cat) {
  const map = { 'Entrée': 'cat-entree', 'Plat principal': 'cat-plat', 'Dessert': 'cat-dessert', 'Autre': 'cat-autre' }
  return map[cat] || 'cat-autre'
}

function imgSrc(recipe) {
  return recipe.imageUrl || recipe.imageData || null
}

function initials(name) {
  return name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('')
}
</script>

<template>
  <div class="list-view">

    <!-- Header -->
    <header class="list-header">
      <div class="header-top">
        <h1 class="list-title">Mes recettes</h1>
        <span class="recipe-count">{{ list.length }}</span>
      </div>

      <!-- Search -->
      <div class="search-wrap">
        <svg class="search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="11" cy="11" r="8"/>
          <path d="M21 21l-4.35-4.35"/>
        </svg>
        <input
          v-model="search"
          class="search-input"
          type="search"
          placeholder="Rechercher une recette..."
        />
      </div>

      <!-- Category filters -->
      <div class="filter-scroll">
        <button
          v-for="cat in categories"
          :key="cat"
          class="filter-pill"
          :class="{ active: activeCategory === cat }"
          @click="activeCategory = cat"
        >{{ cat }}</button>
      </div>
    </header>

    <!-- Empty state -->
    <div v-if="list.length === 0" class="empty-state">
      <div class="empty-illustration">
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
          <ellipse cx="40" cy="68" rx="28" ry="5" fill="var(--beige-mid)" opacity="0.5"/>
          <rect x="16" y="24" width="48" height="36" rx="8" fill="var(--pink-light)"/>
          <rect x="22" y="30" width="36" height="4" rx="2" fill="var(--pink-strong)" opacity="0.35"/>
          <rect x="22" y="38" width="28" height="4" rx="2" fill="var(--pink-strong)" opacity="0.25"/>
          <rect x="22" y="46" width="20" height="4" rx="2" fill="var(--pink-strong)" opacity="0.2"/>
          <path d="M30 24 C30 14 50 14 50 24" stroke="var(--pink-strong)" stroke-width="2.5" stroke-linecap="round" fill="none" opacity="0.6"/>
          <circle cx="40" cy="13" r="3" fill="var(--accent)" opacity="0.7"/>
        </svg>
      </div>
      <p class="empty-title">
        {{ search || activeCategory !== 'Tout' ? 'Aucune recette trouvée' : 'Votre carnet est vide' }}
      </p>
      <p class="empty-hint">
        {{ search ? 'Essayez d\'autres termes de recherche' : activeCategory !== 'Tout' ? 'Aucune recette dans cette catégorie' : 'Utilisez l\'Assistant IA pour créer vos premières recettes' }}
      </p>
    </div>

    <!-- Recipe list / grid -->
    <div v-else class="recipe-grid" :class="{ tablet: isTablet }">
      <RouterLink
        v-for="r in list"
        :key="r.id"
        :to="`/recettes/${r.id}`"
        class="card-link"
      >
        <article class="recipe-card" :class="{ 'card-tablet': isTablet }">

          <!-- Image -->
          <div class="card-img" :class="{ 'card-img-top': isTablet }">
            <img v-if="imgSrc(r)" :src="imgSrc(r)" :alt="r.name" />
            <div v-else class="card-placeholder">{{ initials(r.name) }}</div>
          </div>

          <!-- Body -->
          <div class="card-body">
            <h2 class="card-title">{{ r.name }}</h2>

            <div class="card-badges">
              <span class="badge" :class="categoryClass(r.category)">{{ r.category }}</span>
            </div>

            <div class="card-meta">
              <span v-if="formatTime(r)" class="meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
                </svg>
                {{ formatTime(r) }}
              </span>
              <span v-if="r.ingredients?.length" class="meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
                </svg>
                {{ r.ingredients.length }} ingrédients
              </span>
              <span class="meta-item meta-difficulty" :class="'diff-' + (r.difficulty === 'Facile' ? 'easy' : r.difficulty === 'Moyen' ? 'medium' : 'hard')">
                {{ r.difficulty }}
              </span>
            </div>
          </div>

        </article>
      </RouterLink>
    </div>

    <div class="page-bottom-pad" />
  </div>
</template>

<style scoped>
.list-view {
  min-height: 100dvh;
  background: var(--bg-page);
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

/* ── Header ── */
.list-header {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--bg-muted);
  padding: calc(env(safe-area-inset-top) + 20px) 20px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border-bottom: 1px solid var(--border-soft);
}

.header-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.list-title {
  font-family: Georgia, serif;
  font-size: 26px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.3px;
}

.recipe-count {
  background: var(--pink-light);
  color: var(--accent);
  font-size: var(--text-sm);
  font-weight: 700;
  padding: 3px 11px;
  border-radius: 20px;
  min-width: 28px;
  text-align: center;
}

/* ── Search ── */
.search-wrap {
  position: relative;
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-placeholder);
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 44px;
  background: white;
  border: 1.5px solid var(--border-soft);
  border-radius: 16px;
  padding: 0 16px 0 42px;
  font-size: var(--text-base);
  color: var(--text-primary);
  font-family: inherit;
  box-sizing: border-box;
}

.search-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(212, 114, 138, 0.12);
}

.search-input::placeholder { color: var(--text-placeholder); }

/* ── Filters ── */
.filter-scroll {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 2px;
}

.filter-scroll::-webkit-scrollbar { display: none; }

.filter-pill {
  flex-shrink: 0;
  background: white;
  border: 1.5px solid var(--border-soft);
  border-radius: 20px;
  padding: 6px 16px;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.filter-pill.active {
  background: var(--accent);
  border-color: var(--accent);
  color: white;
  font-weight: 600;
}

/* ── Grid ── */
.recipe-grid {
  padding: 16px 16px 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.recipe-grid.tablet {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.card-link {
  text-decoration: none;
  display: block;
}

/* ── Card ── */
.recipe-card {
  display: flex;
  flex-direction: row;
  height: 110px;
  background: var(--bg-surface);
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(45, 31, 26, 0.08);
  transition: transform 0.15s, box-shadow 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.recipe-card:active {
  transform: scale(0.975);
  box-shadow: 0 1px 6px rgba(45, 31, 26, 0.06);
}

/* Tablet variant: image on top */
.recipe-card.card-tablet {
  flex-direction: column;
  height: auto;
}

/* ── Card image ── */
.card-img {
  width: 110px;
  min-width: 110px;
  height: 100%;
  overflow: hidden;
  background: linear-gradient(135deg, var(--pink-light), var(--beige-light));
  flex-shrink: 0;
}

.card-img-top {
  width: 100%;
  min-width: unset;
  height: 160px;
}

.card-img img,
.card-img-top img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: Georgia, serif;
  font-size: 26px;
  font-weight: 700;
  color: var(--pink-strong);
  opacity: 0.65;
}

/* ── Card body ── */
.card-body {
  flex: 1;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  justify-content: center;
}

.card-title {
  font-family: Georgia, serif;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin: 0;
}

.card-badges {
  display: flex;
  gap: 5px;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 2px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  color: var(--text-secondary);
  font-weight: 500;
}

.meta-difficulty {
  font-size: 11px;
  font-weight: 600;
}

/* ── Badges ── */
.badge {
  border-radius: 20px;
  padding: 2px 9px;
  font-size: 11px;
  font-weight: 600;
  display: inline-block;
  white-space: nowrap;
}

.cat-entree  { background: #EEF4FF; color: #3A5FA0; }
.cat-plat    { background: #EEF7F1; color: #2E7048; }
.cat-dessert { background: #FFF0F3; color: #A84D65; }
.cat-autre   { background: #F5EDE8; color: #8C6D4F; }

.diff-easy   { color: #2E7048; }
.diff-medium { color: #8C6020; }
.diff-hard   { color: #A84040; }

/* ── Empty state ── */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 64px 32px 32px;
  gap: 10px;
}

.empty-illustration {
  margin-bottom: 8px;
  opacity: 0.85;
}

.empty-title {
  font-family: Georgia, serif;
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
}

.empty-hint {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  line-height: 1.5;
  max-width: 260px;
}

.page-bottom-pad { height: 16px; }
</style>

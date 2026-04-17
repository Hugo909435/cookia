<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRecipesStore } from '../stores/recipes.js'

const route = useRoute()
const router = useRouter()
const store = useRecipesStore()

const recipe = computed(() => store.getById(route.params.id))
const activeTab = ref('ingredients')
const servings = ref(4)
const checkedIngredients = ref(new Set())
const checkedSteps = ref(new Set())
const showMenu = ref(false)

onMounted(() => {
  if (!recipe.value) { router.replace('/recettes'); return }
  servings.value = recipe.value.baseServings || 4
})

function calcQty(ing) {
  if (!ing.qty) return ''
  const base = recipe.value.baseServings || 1
  const raw = (ing.qty * servings.value) / base
  return raw % 1 === 0 ? raw.toString() : raw.toFixed(1)
}

function toggleIngredient(i) {
  if (checkedIngredients.value.has(i)) checkedIngredients.value.delete(i)
  else checkedIngredients.value.add(i)
}

function toggleStep(i) {
  if (checkedSteps.value.has(i)) checkedSteps.value.delete(i)
  else checkedSteps.value.add(i)
}

function handleDelete() {
  showMenu.value = false
  if (confirm('Supprimer cette recette définitivement ?')) {
    store.deleteRecipe(recipe.value.id)
    router.replace('/recettes')
  }
}

const totalTime = computed(() => {
  if (!recipe.value) return ''
  const t = (recipe.value.prepTime || 0) + (recipe.value.cookTime || 0)
  if (!t) return ''
  if (t < 60) return `${t} min`
  const h = Math.floor(t / 60)
  const m = t % 60
  return m ? `${h}h${m.toString().padStart(2, '0')}` : `${h}h`
})

const categoryClass = computed(() => {
  const map = { Entrée: 'cat-entree', 'Plat principal': 'cat-plat', Dessert: 'cat-dessert', Autre: 'cat-autre' }
  return map[recipe.value?.category] || 'cat-autre'
})

const difficultyClass = computed(() => {
  const map = { Facile: 'diff-easy', Moyen: 'diff-medium', Difficile: 'diff-hard' }
  return map[recipe.value?.difficulty] || 'diff-easy'
})

const ratio = computed(() => {
  const base = recipe.value?.baseServings || 1
  return servings.value / base
})

function replaceQuantitiesInSteps(steps, ingredients, r) {
  return steps.map(step => {
    let updated = step
    ingredients.forEach(ing => {
      if (!ing.qty || ing.qty === 0) return
      const newQty = ing.qty * r
      const displayQty = Number.isInteger(newQty) ? newQty : parseFloat(newQty.toFixed(1))
      const baseQty = ing.qty
      const baseDisplay = Number.isInteger(baseQty) ? baseQty : parseFloat(baseQty.toFixed(1))
      const unit = ing.unit || ''
      const replacement = unit ? `${displayQty} ${unit}` : `${displayQty}`

      // Pattern 1: chiffre + unité collés ou séparés ("400g", "400 g")
      if (unit) {
        const p1 = new RegExp(`\\b${baseDisplay}\\s*${unit}\\b`, 'gi')
        updated = updated.replace(p1, replacement)
      }
      // Pattern 2: chiffre seul suivi du nom de l'ingrédient dans les 40 prochains caractères
      const firstName = ing.name.split(' ')[0]
      const p2 = new RegExp(`\\b${baseDisplay}\\b(?=[^.]{0,40}${firstName})`, 'gi')
      updated = updated.replace(p2, unit ? `${displayQty} ${unit}` : `${displayQty}`)
    })
    return updated
  })
}

const adaptedSteps = computed(() => {
  if (!recipe.value) return []
  if (ratio.value === 1) return recipe.value.steps
  return replaceQuantitiesInSteps(recipe.value.steps, recipe.value.ingredients, ratio.value)
})
</script>

<template>
  <div v-if="recipe" class="detail-view" @click="showMenu && (showMenu = false)">
    <!-- Hero -->
    <div class="hero">
      <img v-if="recipe.imageUrl || recipe.imageData" :src="recipe.imageUrl || recipe.imageData" :alt="recipe.name" class="hero-img" />
      <div v-else class="hero-gradient">
        <h2 class="hero-title">{{ recipe.name }}</h2>
      </div>

      <!-- Back button -->
      <button class="btn-back" @click="router.back()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>

      <!-- Menu button -->
      <div class="menu-wrap">
        <button class="btn-menu" @click.stop="showMenu = !showMenu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="19" r="1" fill="currentColor"/>
          </svg>
        </button>
        <div v-if="showMenu" class="dropdown">
          <button class="dropdown-item" @click="router.push(`/recettes/${recipe.id}/modifier`); showMenu=false">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Modifier
          </button>
          <button class="dropdown-item danger" @click="handleDelete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
            </svg>
            Supprimer
          </button>
        </div>
      </div>
    </div>

    <!-- Main card -->
    <div class="main-card">
      <h1 class="recipe-name">{{ recipe.name }}</h1>

      <!-- Badges row -->
      <div class="badges-row">
        <span class="badge" :class="categoryClass">{{ recipe.category }}</span>
        <span class="badge" :class="difficultyClass">{{ recipe.difficulty }}</span>
        <span v-if="recipe.source === 'ai'" class="badge badge-ai">Généré par IA</span>
      </div>

      <!-- Meta info -->
      <p class="meta-row">
        <span v-if="recipe.prepTime">Prep : {{ recipe.prepTime }} min</span>
        <span v-if="recipe.prepTime && recipe.cookTime"> · </span>
        <span v-if="recipe.cookTime">Cuisson : {{ recipe.cookTime }} min</span>
        <span v-if="totalTime && (recipe.prepTime || recipe.cookTime)"> · </span>
        <span v-if="totalTime">Total : {{ totalTime }}</span>
      </p>

      <div class="separator" />

      <!-- Portions control -->
      <div class="portions-block">
        <span class="portions-label">Portions</span>
        <div class="portions-control">
          <button class="btn-portion" @click="servings = Math.max(1, servings - 1)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
          <span class="portions-num">{{ servings }}</span>
          <button class="btn-portion" @click="servings++">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
        </div>
        <span v-if="ratio !== 1" class="portions-hint portions-hint--active">
          Quantités ajustées pour {{ servings }} personne{{ servings > 1 ? 's' : '' }} dans les étapes et les ingrédients
        </span>
        <span v-else class="portions-hint">Quantités adaptées automatiquement</span>
      </div>

      <div class="separator" />

      <!-- Tabs -->
      <div class="tabs">
        <button class="tab" :class="{ active: activeTab === 'ingredients' }" @click="activeTab = 'ingredients'">Ingrédients</button>
        <button class="tab" :class="{ active: activeTab === 'steps' }" @click="activeTab = 'steps'">Étapes</button>
        <button class="tab" :class="{ active: activeTab === 'notes' }" @click="activeTab = 'notes'">Notes</button>
      </div>

      <!-- Ingredients tab -->
      <div v-if="activeTab === 'ingredients'" class="tab-content">
        <div
          v-for="(ing, i) in recipe.ingredients"
          :key="i"
          class="ingredient-item"
          :class="{ checked: checkedIngredients.has(i) }"
          @click="toggleIngredient(i)"
        >
          <div class="ing-check">
            <svg v-if="checkedIngredients.has(i)" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <span class="ing-name" :class="{ 'text-checked': checkedIngredients.has(i) }">{{ ing.name }}</span>
          <span v-if="ing.qty" class="ing-qty">{{ calcQty(ing) + (ing.unit ? '\u00a0' + ing.unit : '') }}</span>
        </div>
      </div>

      <!-- Steps tab -->
      <div v-if="activeTab === 'steps'" class="tab-content">
        <div
          v-for="(step, i) in adaptedSteps"
          :key="i"
          class="step-item"
          :class="{ checked: checkedSteps.has(i) }"
          @click="toggleStep(i)"
        >
          <div class="step-num">{{ i + 1 }}</div>
          <p class="step-text" :class="{ 'text-checked': checkedSteps.has(i) }">{{ step }}</p>
        </div>
      </div>

      <!-- Notes tab -->
      <div v-if="activeTab === 'notes'" class="tab-content">
        <div v-if="recipe.notes" class="notes-block">{{ recipe.notes }}</div>
        <p v-else class="notes-empty">Aucune note pour cette recette.</p>
      </div>
    </div>

    <div class="page-bottom-pad" />
  </div>
</template>

<style scoped>
.detail-view {
  min-height: 100dvh;
  background: var(--bg-page);
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

/* Hero */
.hero {
  position: relative;
  height: 240px;
  overflow: hidden;
}

.hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 0 0 28px 28px;
}

.hero-gradient {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, var(--pink-mid) 0%, var(--beige-mid) 100%);
  border-radius: 0 0 28px 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.hero-title {
  font-family: Georgia, serif;
  font-size: var(--text-2xl);
  font-weight: 600;
  color: white;
  text-align: center;
  text-shadow: 0 2px 8px rgba(0,0,0,0.15);
}

/* Floating buttons */
.btn-back {
  position: absolute;
  top: calc(16px + env(safe-area-inset-top));
  left: 16px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255,255,255,0.88);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-primary);
  backdrop-filter: blur(6px);
  -webkit-tap-highlight-color: transparent;
}

.menu-wrap {
  position: absolute;
  top: calc(16px + env(safe-area-inset-top));
  right: 16px;
}

.btn-menu {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255,255,255,0.88);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-primary);
  backdrop-filter: blur(6px);
  -webkit-tap-highlight-color: transparent;
}

.dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  background: var(--bg-surface);
  border: 1px solid var(--border-soft);
  border-radius: 14px;
  box-shadow: var(--shadow-md);
  overflow: hidden;
  min-width: 160px;
  z-index: 20;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 13px 16px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: var(--text-base);
  color: var(--text-primary);
  text-align: left;
  transition: background 0.15s;
}

.dropdown-item:hover { background: var(--bg-muted); }
.dropdown-item.danger { color: var(--error); }

/* Main card */
.main-card {
  background: var(--bg-surface);
  border-radius: 24px 24px 0 0;
  margin-top: -24px;
  padding: 24px 20px 0;
}

.recipe-name {
  font-family: Georgia, serif;
  font-size: var(--text-2xl);
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.25;
  margin-bottom: 12px;
}

.badges-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.badge {
  border-radius: 20px;
  padding: 4px 12px;
  font-size: var(--text-xs);
  font-weight: 600;
  border: 1px solid transparent;
}

.cat-entree  { background: #EEF4FF; color: #3A5FA0; border-color: #C5D5F0; }
.cat-plat    { background: #EEF7F1; color: #2E7048; border-color: #B8DEC4; }
.cat-dessert { background: #FFF0F3; color: #A84D65; border-color: #F2B8C6; }
.cat-autre   { background: #F5EDE8; color: #8C6D4F; border-color: #E8D5C4; }
.diff-easy   { background: #EEF7F1; color: #2E7048; border-color: #B8DEC4; }
.diff-medium { background: #FFF8EE; color: #8C6020; border-color: #E8CFA0; }
.diff-hard   { background: #FFF0F0; color: #A84040; border-color: #F0C4C4; }
.badge-ai    { background: var(--accent-light); color: var(--accent); border-color: var(--pink-mid); }

.meta-row {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.separator {
  height: 1px;
  background: var(--border-soft);
  margin: 20px 0;
}

/* Portions */
.portions-block {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.portions-label {
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--text-primary);
}

.portions-control {
  display: flex;
  align-items: center;
  gap: 12px;
  background: var(--bg-muted);
  border-radius: 40px;
  padding: 4px;
}

.btn-portion {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--bg-surface);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-primary);
  box-shadow: var(--shadow-sm);
  -webkit-tap-highlight-color: transparent;
}

.btn-portion:active { transform: scale(0.93); }

.portions-num {
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--text-primary);
  min-width: 24px;
  text-align: center;
}

.portions-hint--active {
  font-size: 12px;
  color: var(--text-secondary);
  font-style: italic;
  flex-basis: 100%;
}

.portions-hint {
  font-size: var(--text-xs);
  color: var(--text-secondary);
  flex-basis: 100%;
}

/* Tabs */
.tabs {
  display: flex;
  border-bottom: 1px solid var(--border-soft);
  gap: 0;
  margin-bottom: 20px;
}

.tab {
  flex: 1;
  background: none;
  border: none;
  padding: 12px 8px;
  font-size: var(--text-base);
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  position: relative;
  transition: color 0.2s;
  -webkit-tap-highlight-color: transparent;
}

.tab.active {
  color: var(--accent);
}

.tab.active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--accent);
  border-radius: 2px 2px 0 0;
}

/* Tab content */
.tab-content {
  display: flex;
  flex-direction: column;
}

/* Ingredients */
.ingredient-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--border-soft);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.ingredient-item:last-child { border-bottom: none; }

.ingredient-item.checked { opacity: 0.5; }

.ing-check {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid var(--accent);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s;
}

.ingredient-item.checked .ing-check {
  background: var(--accent);
}

.ing-name {
  flex: 1;
  font-size: var(--text-base);
  color: var(--text-primary);
}

.text-checked { text-decoration: line-through; }

.ing-qty {
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--text-primary);
}


/* Steps */
.step-item {
  display: flex;
  gap: 14px;
  margin-bottom: 20px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.step-item.checked { opacity: 0.5; }

.step-num {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--pink-light);
  color: var(--pink-dark);
  font-weight: 600;
  font-size: var(--text-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.step-item.checked .step-num {
  background: var(--bg-muted);
  color: var(--text-secondary);
}

.step-text {
  font-size: var(--text-base);
  color: var(--text-primary);
  line-height: 1.7;
  flex: 1;
}

/* Notes */
.notes-block {
  background: var(--beige-light);
  border-radius: 16px;
  padding: 16px;
  font-size: var(--text-base);
  color: var(--text-primary);
  line-height: 1.7;
}

.notes-empty {
  font-size: var(--text-base);
  color: var(--text-secondary);
  font-style: italic;
  padding: 8px 0;
}

.page-bottom-pad { height: 24px; }
</style>

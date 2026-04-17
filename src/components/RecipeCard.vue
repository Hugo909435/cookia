<script setup>
import { computed } from 'vue'

const props = defineProps({
  recipe: { type: Object, required: true },
  horizontal: { type: Boolean, default: false }
})

const initials = computed(() =>
  props.recipe.name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('')
)

const totalTime = computed(() => {
  const total = (props.recipe.prepTime || 0) + (props.recipe.cookTime || 0)
  if (!total) return ''
  if (total < 60) return `${total} min`
  const h = Math.floor(total / 60)
  const m = total % 60
  return m ? `${h}h${m.toString().padStart(2, '0')}` : `${h}h`
})

const categoryClass = computed(() => {
  const map = {
    Entrée: 'cat-entree',
    'Plat principal': 'cat-plat',
    Dessert: 'cat-dessert',
    Autre: 'cat-autre'
  }
  return map[props.recipe.category] || 'cat-autre'
})

const difficultyClass = computed(() => {
  const map = { Facile: 'diff-easy', Moyen: 'diff-medium', Difficile: 'diff-hard' }
  return map[props.recipe.difficulty] || 'diff-easy'
})

const imgSrc = computed(() => props.recipe.imageUrl || props.recipe.imageData || null)
</script>

<template>
  <div class="recipe-card" :class="{ horizontal }">
    <!-- Landscape row mode -->
    <template v-if="horizontal">
      <div class="img-small">
        <img v-if="imgSrc" :src="imgSrc" :alt="recipe.name" />
        <div v-else class="placeholder-small">{{ initials }}</div>
      </div>
      <div class="body-h">
        <h3 class="title-h">{{ recipe.name }}</h3>
        <div class="badges-row">
          <span class="badge" :class="categoryClass">{{ recipe.category }}</span>
          <span class="badge" :class="difficultyClass">{{ recipe.difficulty }}</span>
        </div>
        <span v-if="totalTime" class="time-label">{{ totalTime }}</span>
      </div>
    </template>

    <!-- Portrait card mode -->
    <template v-else>
      <div class="img-wrap">
        <img v-if="imgSrc" :src="imgSrc" :alt="recipe.name" />
        <div v-else class="placeholder">{{ initials }}</div>
      </div>
      <div class="body-v">
        <h3 class="title-v">{{ recipe.name }}</h3>
        <div class="badges-row">
          <span class="badge" :class="categoryClass">{{ recipe.category }}</span>
        </div>
        <div class="meta-row">
          <span v-if="totalTime" class="time-label">{{ totalTime }}</span>
          <span class="badge" :class="difficultyClass">{{ recipe.difficulty }}</span>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.recipe-card {
  background: var(--bg-surface);
  border-radius: 20px;
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-soft);
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.recipe-card:active {
  transform: scale(0.97);
}

/* Portrait */
.img-wrap {
  width: 100%;
  height: 150px;
  overflow: hidden;
  background: linear-gradient(135deg, var(--pink-light), var(--beige-light));
}

.img-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, var(--pink-light), var(--beige-light));
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: Georgia, serif;
  font-size: 36px;
  font-weight: 600;
  color: var(--pink-strong);
  opacity: 0.7;
}

.body-v {
  padding: 12px 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.title-v {
  font-family: Georgia, serif;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Landscape */
.recipe-card.horizontal {
  display: flex;
  flex-direction: row;
  align-items: center;
  border-radius: 16px;
}

.img-small {
  width: 100px;
  min-width: 100px;
  height: 82px;
  overflow: hidden;
  background: linear-gradient(135deg, var(--pink-light), var(--beige-light));
}

.img-small img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.placeholder-small {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, var(--pink-light), var(--beige-light));
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: Georgia, serif;
  font-size: 22px;
  font-weight: 600;
  color: var(--pink-strong);
  opacity: 0.7;
}

.body-h {
  flex: 1;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.title-h {
  font-family: Georgia, serif;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Shared */
.badges-row {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.time-label {
  font-size: var(--text-xs);
  color: var(--text-secondary);
}

.badge {
  border-radius: 20px;
  padding: 3px 10px;
  font-size: var(--text-xs);
  font-weight: 600;
  border: 1px solid transparent;
  display: inline-block;
  white-space: nowrap;
}

.cat-entree  { background: #EEF4FF; color: #3A5FA0; border-color: #C5D5F0; }
.cat-plat    { background: #EEF7F1; color: #2E7048; border-color: #B8DEC4; }
.cat-dessert { background: #FFF0F3; color: #A84D65; border-color: #F2B8C6; }
.cat-autre   { background: #F5EDE8; color: #8C6D4F; border-color: #E8D5C4; }

.diff-easy   { background: #EEF7F1; color: #2E7048; border-color: #B8DEC4; }
.diff-medium { background: #FFF8EE; color: #8C6020; border-color: #E8CFA0; }
.diff-hard   { background: #FFF0F0; color: #A84040; border-color: #F0C4C4; }
</style>

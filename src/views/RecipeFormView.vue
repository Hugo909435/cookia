<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRecipesStore } from '../stores/recipes.js'
import IngredientRow from '../components/IngredientRow.vue'
import StepItem from '../components/StepItem.vue'

const route = useRoute()
const router = useRouter()
const store = useRecipesStore()

const isEdit = computed(() => !!route.params.id)
const pageTitle = computed(() => isEdit.value ? 'Modifier la recette' : 'Nouvelle recette')

const errors = ref({})
const shakeFields = ref(new Set())

const form = ref({
  name: '',
  category: 'Plat principal',
  difficulty: 'Facile',
  baseServings: 4,
  prepTime: 0,
  cookTime: 0,
  tags: '',
  imageData: null,
  ingredients: [{ name: '', qty: 0, unit: '' }],
  steps: [''],
  notes: ''
})

const fileInput = ref(null)
const originalRecipe = ref(null)

onMounted(() => {
  if (isEdit.value) {
    const r = store.getById(route.params.id)
    if (!r) { router.replace('/recettes'); return }
    originalRecipe.value = r
    form.value = {
      name: r.name,
      category: r.category,
      difficulty: r.difficulty,
      baseServings: r.baseServings,
      prepTime: r.prepTime,
      cookTime: r.cookTime,
      tags: (r.tags || []).join(', '),
      imageData: r.imageData,
      ingredients: r.ingredients.length ? [...r.ingredients.map(i => ({ ...i }))] : [{ name: '', qty: 0, unit: '' }],
      steps: r.steps.length ? [...r.steps] : [''],
      notes: r.notes || ''
    }
  }
})

// Image handling
function triggerFileInput() {
  fileInput.value.click()
}

async function onFileChange(e) {
  const file = e.target.files[0]
  if (!file) return
  const dataUrl = await compressImage(file)
  form.value.imageData = dataUrl
  e.target.value = ''
}

function compressImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const MAX = 800
        let w = img.width
        let h = img.height
        if (w > MAX) { h = Math.round((h * MAX) / w); w = MAX }
        if (h > MAX) { w = Math.round((w * MAX) / h); h = MAX }
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.75))
      }
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  })
}

// Ingredients
function addIngredient() {
  form.value.ingredients.push({ name: '', qty: 0, unit: '' })
}

function updateIngredient(index, updated) {
  form.value.ingredients[index] = updated
}

function removeIngredient(index) {
  form.value.ingredients.splice(index, 1)
}

// Steps
function addStep() {
  form.value.steps.push('')
  nextTick(() => {
    const textareas = document.querySelectorAll('.step-textarea')
    if (textareas.length) textareas[textareas.length - 1].focus()
  })
}

function updateStep(index, val) {
  form.value.steps[index] = val
}

function removeStep(index) {
  form.value.steps.splice(index, 1)
}

// Validation
function shake(field) {
  shakeFields.value.add(field)
  setTimeout(() => shakeFields.value.delete(field), 600)
}

function validate() {
  errors.value = {}
  let valid = true
  if (!form.value.name.trim()) {
    errors.value.name = 'Le nom est requis.'
    shake('name')
    valid = false
  }
  const hasIng = form.value.ingredients.some(i => i.name.trim())
  if (!hasIng) {
    errors.value.ingredients = 'Ajoutez au moins un ingrédient.'
    shake('ingredients')
    valid = false
  }
  const hasStep = form.value.steps.some(s => s.trim())
  if (!hasStep) {
    errors.value.steps = 'Ajoutez au moins une étape.'
    shake('steps')
    valid = false
  }
  return valid
}

// Save
function save() {
  if (!validate()) return

  const payload = {
    ...form.value,
    tags: form.value.tags
      ? form.value.tags.split(',').map(t => t.trim()).filter(Boolean)
      : [],
    baseServings: Number(form.value.baseServings) || 4,
    prepTime: Number(form.value.prepTime) || 0,
    cookTime: Number(form.value.cookTime) || 0,
    ingredients: form.value.ingredients.filter(i => i.name.trim()),
    steps: form.value.steps.filter(s => s.trim())
  }

  if (isEdit.value) {
    store.updateRecipe({ ...originalRecipe.value, ...payload })
    router.replace(`/recettes/${originalRecipe.value.id}`)
  } else {
    const newRecipe = {
      ...payload,
      id: Date.now(),
      createdAt: new Date().toISOString(),
      source: 'manual'
    }
    store.addRecipe(newRecipe)
    router.replace(`/recettes/${newRecipe.id}`)
  }
}
</script>

<template>
  <div class="form-view">
    <!-- Header -->
    <header class="form-header">
      <button class="btn-back" @click="router.back()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
      </button>
      <h1 class="header-title">{{ pageTitle }}</h1>
      <button class="btn-save-text" @click="save">Enregistrer</button>
    </header>

    <div class="form-body">

      <!-- PHOTO -->
      <div class="form-section">
        <p class="section-label">PHOTO</p>
        <div class="photo-zone" :class="{ 'has-image': form.imageData }" @click="triggerFileInput">
          <template v-if="form.imageData">
            <img :src="form.imageData" alt="Apercu" class="photo-preview" />
            <div class="photo-overlay-bottom">
              <span>Changer</span>
            </div>
            <button class="photo-remove" type="button" @click.stop="form.imageData = null">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </template>
          <template v-else>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--beige-strong)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            <span class="photo-hint">Ajouter une photo</span>
          </template>
        </div>
        <input
          ref="fileInput"
          type="file"
          accept="image/*"
          capture="environment"
          style="display: none"
          @change="onFileChange"
        />
      </div>

      <!-- INFORMATIONS GENERALES -->
      <div class="form-section">
        <p class="section-label">INFORMATIONS GENERALES</p>

        <div class="field" :class="{ shake: shakeFields.has('name') }">
          <label class="field-label">Nom de la recette</label>
          <input
            v-model="form.name"
            class="input"
            :class="{ error: errors.name }"
            type="text"
            placeholder="Ex : Quiche lorraine"
          />
          <span v-if="errors.name" class="error-msg">{{ errors.name }}</span>
        </div>

        <div class="field">
          <label class="field-label">Catégorie</label>
          <select v-model="form.category" class="input">
            <option>Entrée</option>
            <option>Plat principal</option>
            <option>Dessert</option>
            <option>Autre</option>
          </select>
        </div>

        <div class="field">
          <label class="field-label">Difficulté</label>
          <div class="toggle-group">
            <button
              v-for="d in ['Facile', 'Moyen', 'Difficile']"
              :key="d"
              type="button"
              class="toggle-btn"
              :class="{ active: form.difficulty === d }"
              @click="form.difficulty = d"
            >{{ d }}</button>
          </div>
        </div>

        <div class="field">
          <label class="field-label">Personnes (base)</label>
          <input v-model.number="form.baseServings" class="input" type="number" min="1" placeholder="4" />
        </div>

        <div class="field-row">
          <div class="field">
            <label class="field-label">Préparation (min)</label>
            <input v-model.number="form.prepTime" class="input" type="number" min="0" placeholder="0" />
          </div>
          <div class="field">
            <label class="field-label">Cuisson (min)</label>
            <input v-model.number="form.cookTime" class="input" type="number" min="0" placeholder="0" />
          </div>
        </div>

        <div class="field">
          <label class="field-label">Tags</label>
          <input
            v-model="form.tags"
            class="input"
            type="text"
            placeholder="Ex : végétarien, rapide, sans gluten"
          />
          <span class="field-hint">Séparés par des virgules</span>
        </div>
      </div>

      <!-- INGREDIENTS -->
      <div class="form-section" :class="{ shake: shakeFields.has('ingredients') }">
        <p class="section-label">INGREDIENTS</p>
        <div class="ingredients-list">
          <IngredientRow
            v-for="(ing, i) in form.ingredients"
            :key="i"
            :ingredient="ing"
            :index="i"
            @update="updateIngredient"
            @remove="removeIngredient"
          />
        </div>
        <span v-if="errors.ingredients" class="error-msg">{{ errors.ingredients }}</span>
        <button type="button" class="btn-add" @click="addIngredient">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Ajouter un ingrédient
        </button>
      </div>

      <!-- ETAPES -->
      <div class="form-section" :class="{ shake: shakeFields.has('steps') }">
        <p class="section-label">ETAPES</p>
        <div class="steps-list">
          <StepItem
            v-for="(step, i) in form.steps"
            :key="i"
            :step="step"
            :index="i"
            @update="updateStep"
            @remove="removeStep"
          />
        </div>
        <span v-if="errors.steps" class="error-msg">{{ errors.steps }}</span>
        <button type="button" class="btn-add" @click="addStep">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Ajouter une étape
        </button>
      </div>

      <!-- NOTES -->
      <div class="form-section">
        <p class="section-label">NOTES</p>
        <textarea
          v-model="form.notes"
          class="input textarea"
          rows="3"
          placeholder="Conseils, variantes, astuces..."
        />
      </div>

      <!-- Save button (bottom) -->
      <div class="save-section">
        <button type="button" class="btn-primary" @click="save">Enregistrer la recette</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.form-view {
  min-height: 100dvh;
  background: var(--bg-page);
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

/* Header */
.form-header {
  position: sticky;
  top: 0;
  z-index: 10;
  background: rgba(253,248,245,0.95);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  padding: calc(env(safe-area-inset-top) + 12px) 16px 12px;
  border-bottom: 1px solid var(--border-soft);
  gap: 12px;
}

.btn-back {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--bg-muted);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-primary);
  flex-shrink: 0;
  -webkit-tap-highlight-color: transparent;
}

.header-title {
  flex: 1;
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--text-primary);
  text-align: center;
}

.btn-save-text {
  background: none;
  border: none;
  cursor: pointer;
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--accent);
  padding: 8px 4px;
  -webkit-tap-highlight-color: transparent;
}

/* Form body */
.form-body {
  padding: 0 20px;
}

/* Sections */
.form-section {
  padding: 24px 0 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.form-section + .form-section {
  border-top: 1px solid var(--border-soft);
}

.section-label {
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
  margin-bottom: -4px;
}

/* Fields */
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-label {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-primary);
}

.field-hint {
  font-size: var(--text-xs);
  color: var(--text-secondary);
}

.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.input {
  background: var(--bg-input);
  border: 1.5px solid var(--border-soft);
  border-radius: 12px;
  padding: 13px 16px;
  font-size: var(--text-base);
  color: var(--text-primary);
  width: 100%;
  font-family: inherit;
  appearance: none;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(212, 114, 138, 0.12);
}

.input::placeholder { color: var(--text-placeholder); }
.input.error { border-color: var(--error); }
.textarea { resize: vertical; min-height: 80px; line-height: 1.6; }

.error-msg {
  font-size: var(--text-xs);
  color: var(--error);
}

/* Toggle group */
.toggle-group {
  display: flex;
  gap: 8px;
}

.toggle-btn {
  flex: 1;
  background: var(--bg-input);
  border: 1.5px solid var(--border-soft);
  border-radius: 10px;
  padding: 10px;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.toggle-btn.active {
  background: var(--accent);
  border-color: var(--accent);
  color: white;
}

/* Photo zone */
.photo-zone {
  height: 180px;
  border: 2px dashed var(--border-mid);
  border-radius: 20px;
  background: var(--bg-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  cursor: pointer;
  overflow: hidden;
  position: relative;
  -webkit-tap-highlight-color: transparent;
}

.photo-zone.has-image {
  border-style: solid;
  border-color: var(--border-soft);
}

.photo-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-hint {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.photo-overlay-bottom {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0,0,0,0.45);
  color: white;
  text-align: center;
  padding: 8px;
  font-size: var(--text-sm);
  font-weight: 500;
}

.photo-remove {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(0,0,0,0.5);
  border: none;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Ingredients & steps lists */
.ingredients-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.steps-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Add button */
.btn-add {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  background: var(--bg-muted);
  border: 1px solid var(--border-soft);
  border-radius: 14px;
  padding: 13px 24px;
  font-size: var(--text-base);
  font-weight: 500;
  color: var(--text-primary);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s;
}

.btn-add:active { background: var(--beige-mid); }

/* Save */
.save-section {
  padding: 24px 0 8px;
}

.btn-primary {
  width: 100%;
  background: var(--accent);
  color: white;
  border: none;
  border-radius: 14px;
  padding: 14px 24px;
  font-size: var(--text-base);
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(212, 114, 138, 0.30);
  transition: opacity 0.15s, transform 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.btn-primary:active {
  transform: scale(0.97);
  opacity: 0.9;
}

/* Shake animation */
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
}

.shake { animation: shake 0.5s ease; }
</style>

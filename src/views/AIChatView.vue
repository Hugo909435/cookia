<script setup>
import { ref, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '../stores/settings.js'
import { useRecipesStore } from '../stores/recipes.js'

const router = useRouter()
const settings = useSettingsStore()
const recipesStore = useRecipesStore()

const messagesContainer = ref(null)
const inputText = ref('')
const isLoading = ref(false)

// Per-recipe states: name → 'adding' | 'added'
const recipeStates = ref(new Map())

// Modal
const modalRecipe = ref(null)

const GROQ_LIMIT = settings.GROQ_DAILY_LIMIT

const SYSTEM_PROMPT = `Tu es un chef cuisinier professionnel qui rédige des recettes pour un livre de cuisine haut de gamme. Quand l'utilisateur demande une recette, propose 3 variantes et réponds UNIQUEMENT avec un tableau JSON valide de 3 objets, sans aucun texte avant ou après, sans balises markdown.

RÈGLES ABSOLUES POUR LES ÉTAPES :
- Chaque étape décrit UNE SEULE action précise
- Inclure systématiquement : températures exactes (°C), durées précises (minutes/secondes), indicateurs visuels (couleur, texture, odeur), quantités rappelées, ustensiles utilisés
- Minimum 12 étapes pour une recette simple
- Minimum 18 étapes pour une recette intermédiaire
- Minimum 25 étapes pour une recette complexe (viandes mijotées, pâtisseries, plats en sauce)
- Ne jamais regrouper plusieurs actions dans une même étape
- Toujours préciser le niveau de feu (feu vif, feu moyen, feu doux, frémissement)
- Toujours indiquer le signe visuel qui confirme que l'étape est réussie

EXEMPLES DE MAUVAISES ÉTAPES (trop vagues, interdites) :
  'Faire revenir les oignons.'
  'Cuire la viande.'
  'Ajouter les légumes et mélanger.'

EXEMPLES DE BONNES ÉTAPES (niveau attendu) :
  'Éplucher et émincer finement 2 oignons en demi-lunes régulières d environ 3mm d épaisseur. Réserver sur une planche.'
  'Dans une cocotte en fonte de 24cm, verser 3 cuillères à soupe d huile d olive et chauffer à feu vif pendant 2 minutes jusqu à ce que l huile commence à frémir légèrement.'
  'Ajouter les oignons émincés dans la cocotte chaude et les faire revenir à feu moyen pendant 8 à 10 minutes en remuant toutes les 2 minutes avec une cuillère en bois, jusqu à ce qu ils soient translucides et légèrement dorés sur les bords.'
  'Monter le feu à vif et ajouter les morceaux de boeuf en une seule couche sans les superposer. Les faire saisir 4 minutes sans les toucher pour obtenir une croûte brune bien caramélisée, puis les retourner et répéter 4 minutes de l autre côté. La viande doit être dorée sur toutes les faces.'

Structure JSON de chaque recette :
{"name":"...","category":"Entree|Plat principal|Dessert|Autre","difficulty":"Facile|Moyen|Difficile","baseServings":4,"prepTime":0,"cookTime":0,"tags":[],"ingredients":[{"name":"...","qty":0,"unit":"..."}],"steps":[],"notes":""}

RÈGLES ABSOLUES POUR LES QUANTITÉS :
Les quantités dans baseServings doivent correspondre à des portions généreuses et réalistes. Voici les références à respecter :
Féculents (pâtes, riz, semoule) : 100g à 120g par personne (poids sec)
Viande et poisson : 150g à 200g par personne
Légumes d'accompagnement : 150g à 200g par personne
Légumes principaux (gratin, poêlée) : 250g à 300g par personne
Farine pour pâtisserie : selon la recette, ne pas réduire
Liquides (bouillon, crème, lait) : proportionner logiquement
Fromage râpé : 30g à 50g par personne
Oeufs : 1 à 2 par personne selon la recette
Exemple : pour 4 personnes, une recette de pâtes doit avoir 400g à 480g de pâtes, pas 250g.
Vérifie systématiquement que chaque ingrédient principal est suffisant pour le nombre de personnes indiqué.

COHÉRENCE QUANTITÉS-ÉTAPES : dans les étapes, toujours mentionner les quantités avec le même format que dans la liste des ingrédients : nombre + espace + unité. Exemple : si ingredients contient qty 400 unit "g", écrire dans steps "Faire bouillir 400 g de pâtes...". Cela permet la mise à jour automatique des quantités selon les portions.

IMPORTANT : le tableau steps doit contenir uniquement des chaînes de caractères simples (strings), pas des objets.
Correct : "steps": ["Faire bouillir l eau pendant 5 minutes...", "Ajouter le sel..."]
Incorrect : "steps": [{"step": "Faire bouillir..."}, {"step": "Ajouter..."}]

Si la demande n'est pas une recette, répondre normalement en texte simple.`

const SUGGESTIONS = ['Tarte aux pommes', 'Pâtes carbonara', 'Poulet rôti', 'Tiramisu']

const messages = ref([
  {
    role: 'assistant',
    type: 'text',
    content: "Bonjour ! Je suis votre assistant culinaire. Décrivez-moi ce que vous souhaitez cuisiner, et je vous proposerai 3 recettes parmi lesquelles choisir."
  }
])

const history = ref([])

// Request counter derived values
const requestCount = computed(() => {
  settings.checkDailyReset?.()
  return settings.groqRequestsToday
})
const limitReached = computed(() => requestCount.value >= GROQ_LIMIT)
const nearLimit = computed(() => requestCount.value / GROQ_LIMIT >= 0.9)
const progressPct = computed(() => Math.min((requestCount.value / GROQ_LIMIT) * 100, 100))

function normalizeCategory(cat) {
  if (!cat) return 'Autre'
  if (cat === 'Entree') return 'Entrée'
  return cat
}

function normalizeRecipe(recipe) {
  if (!recipe.steps) return recipe
  recipe.steps = recipe.steps.map(step => {
    if (typeof step === 'object' && step !== null) {
      return step.step || step.text || step.description ||
             step.content || step.instruction || JSON.stringify(step)
    }
    return String(step)
  })
  return recipe
}

function parseAIResponse(text) {
  // Strip markdown code fences
  let cleaned = text
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim()

  // Locate the outermost JSON structure
  const arrayStart  = cleaned.indexOf('[')
  const objectStart = cleaned.indexOf('{')

  let jsonStart = -1
  if (arrayStart !== -1 && objectStart !== -1) {
    jsonStart = Math.min(arrayStart, objectStart)
  } else {
    jsonStart = Math.max(arrayStart, objectStart)
  }

  if (jsonStart === -1) return null

  const lastBracket = cleaned.lastIndexOf(']')
  const lastBrace   = cleaned.lastIndexOf('}')
  const jsonEnd = Math.max(lastBracket, lastBrace)

  if (jsonEnd === -1) return null

  const jsonStr = cleaned.slice(jsonStart, jsonEnd + 1)

  try {
    const parsed = JSON.parse(jsonStr)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(r => normalizeRecipe({ ...r, category: normalizeCategory(r.category) }))
    }
    if (parsed && parsed.name) {
      return [normalizeRecipe({ ...parsed, category: normalizeCategory(parsed.category) })]
    }
    return null
  } catch {
    return null
  }
}

const CATEGORY_FALLBACKS = {
  'Entrée': 'appetizer food',
  'Plat principal': 'main course food',
  'Dessert': 'dessert pastry',
  'Autre': 'homemade food'
}

async function translateToSearchQuery(recipeName) {
  if (!settings.groqKey) return null
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.groqKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 60,
        messages: [
          {
            role: 'system',
            content: 'Tu es un traducteur. Réponds UNIQUEMENT avec un objet JSON : { "query": "mots clés en anglais pour trouver une photo de ce plat" }. Maximum 4 mots, pas de ponctuation. Exemple : { "query": "beef bourguignon french stew" }'
          },
          { role: 'user', content: recipeName }
        ]
      })
    })
    if (!res.ok) return null
    const data = await res.json()
    const raw = data.choices[0]?.message?.content || ''
    // Extract JSON robustly
    const match = raw.match(/\{[^}]+\}/)
    if (!match) return null
    const parsed = JSON.parse(match[0])
    return parsed.query || null
  } catch {
    return null
  }
  // Note: this call intentionally does NOT increment groqRequestsToday
}

async function searchUnsplash(query, fallbackCategory) {
  const tryQuery = async (q) => {
    const url = new URL('https://api.unsplash.com/search/photos')
    url.searchParams.set('query', q)
    url.searchParams.set('per_page', '1')
    url.searchParams.set('orientation', 'landscape')
    url.searchParams.set('content_filter', 'high')
    const res = await fetch(url.toString(), {
      headers: { 'Authorization': `Client-ID ${settings.unsplashKey}` }
    })
    if (!res.ok) return null
    const data = await res.json()
    return data.results[0]?.urls?.regular || null
  }

  let result = await tryQuery(query + ' food recipe dish')
  if (!result) {
    const fallback = CATEGORY_FALLBACKS[fallbackCategory] || 'homemade food'
    result = await tryQuery(fallback)
  }
  return result
}

async function fetchRecipeImage(recipeName, category) {
  if (!settings.unsplashKey) return null
  try {
    const translated = await translateToSearchQuery(recipeName)
    const searchQuery = translated || recipeName
    return await searchUnsplash(searchQuery, category)
  } catch {
    return null
  }
}

async function sendMessage(text) {
  const msg = text || inputText.value.trim()
  if (!msg || isLoading.value || limitReached.value) return

  if (!settings.groqKey) {
    messages.value.push({
      role: 'assistant',
      type: 'error',
      content: 'Aucune clé API configurée. Rendez-vous dans les réglages pour en ajouter une.'
    })
    await scrollDown()
    inputText.value = ''
    return
  }

  inputText.value = ''
  messages.value.push({ role: 'user', type: 'text', content: msg })
  history.value.push({ role: 'user', content: msg })

  isLoading.value = true
  await scrollDown()

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.groqKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 6000,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...history.value
        ]
      })
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error?.message || `Erreur ${res.status}`)
    }

    const data = await res.json()
    const raw = data.choices[0].message.content
    history.value.push({ role: 'assistant', content: raw })

    const recipes = parseAIResponse(raw)
    if (recipes && recipes.length > 0) {
      messages.value.push({ role: 'assistant', type: 'recipes', recipes })
    } else {
      messages.value.push({ role: 'assistant', type: 'text', content: raw })
    }
  } catch (err) {
    messages.value.push({
      role: 'assistant',
      type: 'error',
      content: `Une erreur est survenue : ${err.message}`,
      canRetry: true,
      retryMsg: msg
    })
  } finally {
    settings.incrementGroqRequests()
    isLoading.value = false
    await scrollDown()
  }
}

function retryMessage(msg) {
  history.value.pop()
  sendMessage(msg)
}

async function scrollDown() {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

function onKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    sendMessage()
  }
}

function autoResize(e) {
  const el = e.target
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 110) + 'px'
}

async function addRecipe(recipe) {
  const name = recipe.name
  if (recipeStates.value.get(name) === 'added') return

  recipeStates.value.set(name, 'adding')
  // Force reactivity on Map update
  recipeStates.value = new Map(recipeStates.value)

  const imageUrl = await fetchRecipeImage(name, recipe.category)

  const newRecipe = normalizeRecipe({
    ...recipe,
    id: Date.now(),
    createdAt: new Date().toISOString(),
    source: 'ai',
    imageData: null,
    imageUrl: imageUrl || null
  })
  recipesStore.addRecipe(newRecipe)

  recipeStates.value.set(name, 'added')
  recipeStates.value = new Map(recipeStates.value)

  window.dispatchEvent(new CustomEvent('toast', { detail: `"${name}" ajoutée à vos recettes !` }))
}

async function addAndClose(recipe) {
  await addRecipe(recipe)
  modalRecipe.value = null
}

function formatTime(recipe) {
  const t = (recipe.prepTime || 0) + (recipe.cookTime || 0)
  if (!t) return ''
  if (t < 60) return `${t} min`
  const h = Math.floor(t / 60)
  const m = t % 60
  return m ? `${h}h${m.toString().padStart(2, '0')}` : `${h}h`
}

function truncate(str, max) {
  if (!str) return ''
  return str.length > max ? str.slice(0, max) + '…' : str
}

function categoryClass(cat) {
  const map = { 'Entrée': 'cat-entree', 'Plat principal': 'cat-plat', 'Dessert': 'cat-dessert', 'Autre': 'cat-autre' }
  return map[cat] || 'cat-autre'
}

function difficultyClass(diff) {
  const map = { 'Facile': 'diff-easy', 'Moyen': 'diff-medium', 'Difficile': 'diff-hard' }
  return map[diff] || 'diff-easy'
}
</script>

<template>
  <div class="chat-view">
    <!-- Fixed header -->
    <header class="chat-header">
      <div class="header-main">
        <h1 class="chat-title">Assistant IA</h1>
        <p class="chat-subtitle">Décris une recette, je te propose 3 variantes</p>
      </div>

      <!-- Request counter -->
      <div class="counter-wrap">
        <p class="counter-text" :class="{ 'near-limit': nearLimit, 'at-limit': limitReached }">
          <template v-if="limitReached">Limite journalière atteinte, réessaie demain</template>
          <template v-else-if="nearLimit">Limite presque atteinte · {{ requestCount }} / {{ GROQ_LIMIT }}</template>
          <template v-else>{{ requestCount }} requêtes utilisées aujourd'hui sur {{ GROQ_LIMIT }}</template>
        </p>
        <div class="progress-bar">
          <div
            class="progress-fill"
            :class="{ 'progress-danger': nearLimit }"
            :style="{ width: progressPct + '%' }"
          />
        </div>
      </div>
    </header>

    <!-- Messages area -->
    <div class="messages-area" ref="messagesContainer">
      <div
        v-for="(msg, i) in messages"
        :key="i"
        class="msg-wrap"
        :class="msg.role"
      >
        <!-- User bubble -->
        <div v-if="msg.role === 'user'" class="bubble user-bubble">
          {{ msg.content }}
        </div>

        <!-- Assistant text bubble -->
        <div v-else-if="msg.type === 'text'" class="bubble assistant-bubble">
          {{ msg.content }}
          <div v-if="i === 0 && messages.length <= 2" class="suggestions">
            <button
              v-for="s in SUGGESTIONS"
              :key="s"
              class="suggestion-pill"
              @click="sendMessage(s)"
            >{{ s }}</button>
          </div>
        </div>

        <!-- Error bubble -->
        <div v-else-if="msg.type === 'error'" class="bubble assistant-bubble error-bubble">
          <span>{{ msg.content }}</span>
          <button v-if="msg.canRetry" class="btn-retry" @click="retryMessage(msg.retryMsg)">Réessayer</button>
          <button v-if="!settings.groqKey" class="btn-retry" @click="router.push('/reglages')">Configurer</button>
        </div>

        <!-- Recipes carousel bubble -->
        <div v-else-if="msg.type === 'recipes'" class="recipes-bubble-outer">
          <p class="recipes-intro">Voici {{ msg.recipes.length }} recettes pour vous :</p>
          <div class="recipes-scroll">
            <div
              v-for="(recipe, ri) in msg.recipes"
              :key="ri"
              class="recipe-snap-card"
            >
              <h3 class="snap-name">{{ recipe.name }}</h3>

              <div class="snap-badges">
                <span class="badge" :class="categoryClass(recipe.category)">{{ recipe.category }}</span>
                <span class="badge" :class="difficultyClass(recipe.difficulty)">{{ recipe.difficulty }}</span>
                <span v-if="formatTime(recipe)" class="snap-time">{{ formatTime(recipe) }}</span>
              </div>

              <p class="snap-counts">{{ recipe.ingredients?.length || 0 }} ingrédients · {{ recipe.steps?.length || 0 }} étapes</p>

              <div v-if="recipe.steps?.length" class="snap-steps">
                <p v-for="(step, si) in recipe.steps.slice(0, 2)" :key="si" class="snap-step">
                  <span class="snap-step-num">{{ si + 1 }}</span>
                  {{ truncate(step, 60) }}
                </p>
              </div>

              <div class="snap-actions">
                <button class="btn-see" @click="modalRecipe = recipe">
                  Voir la recette
                </button>
                <button
                  class="btn-add"
                  :class="{
                    adding: recipeStates.get(recipe.name) === 'adding',
                    added:  recipeStates.get(recipe.name) === 'added'
                  }"
                  :disabled="!!recipeStates.get(recipe.name)"
                  @click="addRecipe(recipe)"
                >
                  <template v-if="recipeStates.get(recipe.name) === 'adding'">
                    Ajout...
                  </template>
                  <template v-else-if="recipeStates.get(recipe.name) === 'added'">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    Ajoutée
                  </template>
                  <template v-else>Ajouter</template>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Loading indicator -->
      <div v-if="isLoading" class="msg-wrap assistant">
        <div class="bubble assistant-bubble loading-bubble">
          <span class="dot" style="animation-delay: 0ms" />
          <span class="dot" style="animation-delay: 160ms" />
          <span class="dot" style="animation-delay: 320ms" />
        </div>
      </div>

      <div style="height: 16px" />
    </div>

    <!-- Footer input -->
    <footer class="chat-footer">
      <div v-if="limitReached" class="limit-banner">
        Limite journalière atteinte — réessaie demain
      </div>
      <div v-else class="input-row">
        <textarea
          v-model="inputText"
          class="chat-input"
          placeholder="Demandez une recette..."
          rows="1"
          @keydown="onKeydown"
          @input="autoResize"
        />
        <button
          class="btn-send"
          :disabled="!inputText.trim() || isLoading"
          @click="sendMessage()"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="19" x2="12" y2="5"/>
            <polyline points="5 12 12 5 19 12"/>
          </svg>
        </button>
      </div>
    </footer>

    <!-- Recipe modal -->
    <Transition name="modal-fade">
      <div v-if="modalRecipe" class="modal-overlay" @click.self="modalRecipe = null">
        <div class="modal-sheet">
          <div class="modal-top">
            <h2 class="modal-title">{{ modalRecipe.name }}</h2>
            <button class="modal-close" @click="modalRecipe = null">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>

          <div class="modal-body">
            <div class="modal-badges">
              <span class="badge" :class="categoryClass(modalRecipe.category)">{{ modalRecipe.category }}</span>
              <span class="badge" :class="difficultyClass(modalRecipe.difficulty)">{{ modalRecipe.difficulty }}</span>
            </div>

            <div class="modal-meta">
              <span v-if="modalRecipe.prepTime">Prep : {{ modalRecipe.prepTime }} min</span>
              <span v-if="modalRecipe.prepTime && modalRecipe.cookTime"> · </span>
              <span v-if="modalRecipe.cookTime">Cuisson : {{ modalRecipe.cookTime }} min</span>
              <span v-if="modalRecipe.baseServings"> · {{ modalRecipe.baseServings }} pers.</span>
            </div>

            <div class="modal-separator" />

            <p class="modal-section-label">INGREDIENTS</p>
            <ul class="modal-ingredients">
              <li v-for="(ing, i) in modalRecipe.ingredients" :key="i" class="modal-ing">
                <span class="modal-ing-name">{{ ing.name }}</span>
                <span v-if="ing.qty" class="modal-ing-qty">{{ ing.qty + (ing.unit ? '\u00a0' + ing.unit : '') }}</span>
              </li>
            </ul>

            <div class="modal-separator" />

            <p class="modal-section-label">ETAPES</p>
            <div class="modal-steps">
              <div v-for="(step, i) in modalRecipe.steps" :key="i" class="modal-step">
                <div class="modal-step-num">{{ i + 1 }}</div>
                <p class="modal-step-text">{{ step }}</p>
              </div>
            </div>

            <template v-if="modalRecipe.notes">
              <div class="modal-separator" />
              <p class="modal-section-label">NOTES</p>
              <p class="modal-notes">{{ modalRecipe.notes }}</p>
            </template>
          </div>

          <div class="modal-footer">
            <button
              class="btn-modal-add"
              :class="{
                adding: recipeStates.get(modalRecipe.name) === 'adding',
                added:  recipeStates.get(modalRecipe.name) === 'added'
              }"
              :disabled="!!recipeStates.get(modalRecipe.name)"
              @click="addAndClose(modalRecipe)"
            >
              <template v-if="recipeStates.get(modalRecipe.name) === 'adding'">
                Ajout en cours...
              </template>
              <template v-else-if="recipeStates.get(modalRecipe.name) === 'added'">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                Déjà ajoutée
              </template>
              <template v-else>Ajouter à mes recettes</template>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.chat-view {
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--bg-page);
}

/* Header */
.chat-header {
  flex-shrink: 0;
  padding: calc(env(safe-area-inset-top) + 14px) 20px 12px;
  background: var(--bg-page);
  border-bottom: 1px solid var(--border-soft);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.header-main {}

.chat-title {
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--text-primary);
}

.chat-subtitle {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  margin-top: 1px;
}

/* Counter */
.counter-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.counter-text {
  font-size: var(--text-xs);
  color: var(--text-secondary);
}

.counter-text.near-limit { color: var(--error); }
.counter-text.at-limit   { color: var(--error); font-weight: 500; }

.progress-bar {
  height: 3px;
  background: var(--border-soft);
  border-radius: 2px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 2px;
  transition: width 0.4s ease;
}

.progress-fill.progress-danger { background: var(--error); }

/* Messages */
.messages-area {
  flex: 1;
  overflow-y: auto;
  padding: 16px 16px 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  -webkit-overflow-scrolling: touch;
  padding-bottom: calc(80px + env(safe-area-inset-bottom) + 72px);
}

.msg-wrap { display: flex; }
.msg-wrap.user      { justify-content: flex-end; }
.msg-wrap.assistant { justify-content: flex-start; }

.bubble {
  max-width: 85%;
  padding: 12px 16px;
  font-size: var(--text-base);
  line-height: 1.6;
  word-break: break-word;
}

.user-bubble {
  background: var(--accent);
  color: white;
  border-radius: 20px 20px 4px 20px;
  max-width: 80%;
}

.assistant-bubble {
  background: var(--bg-surface);
  border: 1px solid var(--border-soft);
  border-radius: 20px 20px 20px 4px;
  color: var(--text-primary);
  box-shadow: var(--shadow-sm);
}

.error-bubble {
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: var(--error);
}

/* Suggestions */
.suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.suggestion-pill {
  background: var(--accent-light);
  border: 1px solid var(--pink-mid);
  border-radius: 20px;
  padding: 6px 14px;
  font-size: var(--text-sm);
  color: var(--accent);
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.suggestion-pill:active { background: var(--pink-mid); }

/* Recipes carousel */
.recipes-bubble-outer {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: calc(100vw - 32px);
}

.recipes-intro {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  padding: 0 4px;
}

.recipes-scroll {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  padding-bottom: 4px;
}

.recipes-scroll::-webkit-scrollbar { display: none; }

.recipe-snap-card {
  flex-shrink: 0;
  width: 240px;
  scroll-snap-align: start;
  background: var(--bg-surface);
  border: 1px solid var(--border-soft);
  border-radius: 20px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-shadow: var(--shadow-sm);
}

.snap-name {
  font-family: Georgia, serif;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
}

.snap-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}

.snap-time, .snap-counts {
  font-size: var(--text-xs);
  color: var(--text-secondary);
}

.snap-steps {
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex: 1;
}

.snap-step {
  display: flex;
  gap: 6px;
  align-items: flex-start;
  font-size: var(--text-xs);
  color: var(--text-secondary);
  line-height: 1.4;
}

.snap-step-num {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--pink-light);
  color: var(--pink-dark);
  font-weight: 600;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.snap-actions {
  display: flex;
  gap: 7px;
  margin-top: 4px;
}

.btn-see {
  flex: 1;
  background: var(--bg-muted);
  border: 1px solid var(--border-soft);
  border-radius: 10px;
  padding: 9px 8px;
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--text-primary);
  cursor: pointer;
  transition: background 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.btn-see:active { background: var(--beige-mid); }

.btn-add {
  flex: 1;
  background: var(--accent);
  border: none;
  border-radius: 10px;
  padding: 9px 8px;
  font-size: var(--text-xs);
  font-weight: 600;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  transition: opacity 0.15s, transform 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.btn-add:active:not(:disabled) { transform: scale(0.95); }

.btn-add.adding {
  background: var(--beige-strong);
  cursor: default;
}

.btn-add.added {
  background: var(--success);
  cursor: default;
  opacity: 0.85;
}

.btn-retry {
  background: var(--bg-muted);
  border: 1px solid var(--border-soft);
  border-radius: 10px;
  padding: 8px 16px;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-primary);
  cursor: pointer;
  width: fit-content;
}

/* Loading */
.loading-bubble {
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 14px 18px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-secondary);
  display: inline-block;
  animation: bounce 0.9s infinite ease-in-out;
}

@keyframes bounce {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
  30% { transform: translateY(-6px); opacity: 1; }
}

/* Footer */
.chat-footer {
  position: fixed;
  bottom: calc(64px + env(safe-area-inset-bottom));
  left: 0;
  right: 0;
  background: white;
  border-top: 1px solid var(--border-soft);
  padding: 10px 16px;
  z-index: 50;
}

.limit-banner {
  text-align: center;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--error);
  padding: 10px 0;
}

.input-row {
  display: flex;
  align-items: flex-end;
  gap: 10px;
}

.chat-input {
  flex: 1;
  background: var(--bg-input);
  border: 1.5px solid var(--border-soft);
  border-radius: 20px;
  padding: 10px 16px;
  font-size: var(--text-base);
  color: var(--text-primary);
  resize: none;
  line-height: 1.5;
  max-height: 110px;
  overflow-y: auto;
  font-family: inherit;
}

.chat-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(212, 114, 138, 0.12);
}

.chat-input::placeholder { color: var(--text-placeholder); }

.btn-send {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--accent);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.15s, transform 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.btn-send:disabled { opacity: 0.45; cursor: default; }
.btn-send:not(:disabled):active { transform: scale(0.93); }

/* ============================
   MODAL
   ============================ */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: rgba(45, 31, 26, 0.45);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.modal-sheet {
  width: 100%;
  max-width: 560px;
  max-height: 90dvh;
  background: var(--bg-surface);
  border-radius: 24px 24px 0 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 20px 20px 0;
  gap: 12px;
  flex-shrink: 0;
}

.modal-title {
  font-family: Georgia, serif;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.25;
  flex: 1;
}

.modal-close {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--bg-muted);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  -webkit-tap-highlight-color: transparent;
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  -webkit-overflow-scrolling: touch;
}

.modal-badges { display: flex; flex-wrap: wrap; gap: 6px; }

.modal-meta {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.modal-separator {
  height: 1px;
  background: var(--border-soft);
  margin: 4px 0;
}

.modal-section-label {
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
}

.modal-ingredients { list-style: none; display: flex; flex-direction: column; }

.modal-ing {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid var(--border-soft);
  gap: 8px;
}

.modal-ing:last-child { border-bottom: none; }

.modal-ing-name {
  font-size: var(--text-base);
  color: var(--text-primary);
  flex: 1;
}

.modal-ing-qty {
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--text-primary);
  flex-shrink: 0;
}

.modal-steps { display: flex; flex-direction: column; gap: 16px; }

.modal-step { display: flex; gap: 12px; align-items: flex-start; }

.modal-step-num {
  width: 28px;
  height: 28px;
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

.modal-step-text {
  font-size: var(--text-base);
  color: var(--text-primary);
  line-height: 1.65;
  flex: 1;
}

.modal-notes {
  background: var(--beige-light);
  border-radius: 14px;
  padding: 14px;
  font-size: var(--text-base);
  color: var(--text-primary);
  line-height: 1.65;
}

.modal-footer {
  flex-shrink: 0;
  padding: 14px 20px calc(14px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--border-soft);
  background: var(--bg-surface);
}

.btn-modal-add {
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
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: opacity 0.15s, transform 0.15s;
  -webkit-tap-highlight-color: transparent;
}

.btn-modal-add:active:not(:disabled) { transform: scale(0.97); opacity: 0.9; }

.btn-modal-add.adding {
  background: var(--beige-strong);
  cursor: default;
  box-shadow: none;
}

.btn-modal-add.added {
  background: var(--success);
  cursor: default;
  opacity: 0.85;
  box-shadow: none;
}

/* Modal transition */
.modal-fade-enter-active, .modal-fade-leave-active {
  transition: opacity 0.22s ease;
}

.modal-fade-enter-active .modal-sheet,
.modal-fade-leave-active .modal-sheet {
  transition: transform 0.25s ease;
}

.modal-fade-enter-from { opacity: 0; }
.modal-fade-leave-to   { opacity: 0; }
.modal-fade-enter-from .modal-sheet { transform: translateY(32px); }
.modal-fade-leave-to   .modal-sheet { transform: translateY(32px); }

/* Badges */
.badge {
  border-radius: 20px;
  padding: 3px 10px;
  font-size: var(--text-xs);
  font-weight: 600;
  border: 1px solid transparent;
  display: inline-block;
}

.cat-entree  { background: #EEF4FF; color: #3A5FA0; border-color: #C5D5F0; }
.cat-plat    { background: #EEF7F1; color: #2E7048; border-color: #B8DEC4; }
.cat-dessert { background: #FFF0F3; color: #A84D65; border-color: #F2B8C6; }
.cat-autre   { background: #F5EDE8; color: #8C6D4F; border-color: #E8D5C4; }
.diff-easy   { background: #EEF7F1; color: #2E7048; border-color: #B8DEC4; }
.diff-medium { background: #FFF8EE; color: #8C6020; border-color: #E8CFA0; }
.diff-hard   { background: #FFF0F0; color: #A84040; border-color: #F0C4C4; }
</style>

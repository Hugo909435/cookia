<script setup>
import { ref, computed } from 'vue'
import { useSettingsStore } from '../stores/settings.js'
import logoUrl from '../assets/logo/transparent-logo.svg'

const settings = useSettingsStore()

const apiKeyInput = ref(settings.groqKey)
const unsplashKeyInput = ref(settings.unsplashKey)
const showKey = ref(false)
const showUnsplashKey = ref(false)

const requestCount = computed(() => settings.groqRequestsToday)
const requestLimit = settings.GROQ_DAILY_LIMIT

function toast(msg) {
  window.dispatchEvent(new CustomEvent('toast', { detail: msg }))
}

function saveApiKey() {
  settings.setGroqKey(apiKeyInput.value.trim())
  toast('Clé API Groq sauvegardée')
}

function saveUnsplashKey() {
  settings.setUnsplashKey(unsplashKeyInput.value.trim())
  toast('Clé API Unsplash sauvegardée')
}

</script>

<template>
  <div class="settings-view">
    <header class="settings-header">
      <h1 class="settings-title">Réglages</h1>
    </header>

    <!-- GROQ API KEY -->
    <section class="settings-section">
      <p class="section-label">CLE API GROQ</p>

      <div class="field">
        <label class="field-label">Clé API Groq</label>
        <div class="password-wrap">
          <input
            v-model="apiKeyInput"
            class="input"
            :type="showKey ? 'text' : 'password'"
            placeholder="gsk_..."
          />
          <button class="btn-eye" type="button" @click="showKey = !showKey">
            <svg v-if="showKey" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
            <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/>
              <line x1="1" y1="1" x2="23" y2="23"/>
            </svg>
          </button>
        </div>
        <p class="field-hint">
          Obtiens ta clé gratuite sur console.groq.com. Ta clé est stockée uniquement sur cet appareil.
        </p>
      </div>

      <button class="btn-primary" @click="saveApiKey">Sauvegarder</button>

      <!-- Daily request counter -->
      <div class="counter-block">
        <p class="counter-label">{{ requestCount }} / {{ requestLimit }} requêtes utilisées aujourd'hui — remise à zéro à minuit</p>
        <div class="counter-bar">
          <div
            class="counter-fill"
            :class="{ 'counter-danger': requestCount / requestLimit >= 0.9 }"
            :style="{ width: Math.min((requestCount / requestLimit) * 100, 100) + '%' }"
          />
        </div>
      </div>
    </section>

    <!-- UNSPLASH API KEY -->
    <section class="settings-section">
      <p class="section-label">CLE API UNSPLASH</p>

      <div class="field">
        <label class="field-label">Clé API Unsplash</label>
        <div class="password-wrap">
          <input
            v-model="unsplashKeyInput"
            class="input"
            :type="showUnsplashKey ? 'text' : 'password'"
            placeholder="Client-ID..."
          />
          <button class="btn-eye" type="button" @click="showUnsplashKey = !showUnsplashKey">
            <svg v-if="showUnsplashKey" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
            <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/>
              <line x1="1" y1="1" x2="23" y2="23"/>
            </svg>
          </button>
        </div>
        <p class="field-hint">
          Gratuit sur unsplash.com/developers. Permet d'ajouter automatiquement une photo à chaque recette importée via l'IA.
        </p>
      </div>

      <button class="btn-primary" @click="saveUnsplashKey">Sauvegarder</button>
    </section>

    <!-- ABOUT -->
    <section class="settings-section">
      <p class="section-label">A PROPOS</p>
      <div class="about-block">
        <div class="about-logo-wrap">
          <img :src="logoUrl" alt="Cookia" class="about-logo" />
        </div>
        <div class="about-row">
          <span class="about-key">Cookia</span>
          <span class="about-val">v1.0.0</span>
        </div>
        <div class="separator" />
        <p class="about-desc">
          Toutes vos recettes sont stockées localement sur cet appareil, dans votre navigateur.
          Aucune donnée n'est envoyée à nos serveurs.
        </p>
      </div>
    </section>

    <div class="page-bottom-pad" />
  </div>
</template>

<style scoped>
.settings-view {
  min-height: 100dvh;
  background: var(--bg-page);
  padding-bottom: calc(80px + env(safe-area-inset-bottom));
}

.settings-header {
  padding: calc(env(safe-area-inset-top) + 20px) 20px 16px;
  background: var(--bg-page);
}

.settings-title {
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--text-primary);
}

/* Sections */
.settings-section {
  margin: 0 16px 8px;
  background: var(--bg-surface);
  border-radius: 20px;
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid var(--border-soft);
}

.section-label {
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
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
  line-height: 1.5;
}

.password-wrap {
  position: relative;
}

.input {
  width: 100%;
  background: var(--bg-input);
  border: 1.5px solid var(--border-soft);
  border-radius: 12px;
  padding: 13px 48px 13px 16px;
  font-size: var(--text-base);
  color: var(--text-primary);
  font-family: inherit;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(212, 114, 138, 0.12);
}

.input::placeholder { color: var(--text-placeholder); }

.btn-eye {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Buttons */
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

.btn-primary:active { transform: scale(0.97); opacity: 0.9; }

.btn-secondary {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  background: var(--bg-muted);
  border: 1px solid var(--border-soft);
  border-radius: 14px;
  padding: 13px 16px;
  font-size: var(--text-base);
  font-weight: 500;
  color: var(--text-primary);
  cursor: pointer;
  transition: background 0.15s;
  -webkit-tap-highlight-color: transparent;
  text-align: left;
}

.btn-secondary:active { background: var(--beige-mid); }

.btn-danger {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  background: #FFF0F0;
  border: 1px solid #F0C4C4;
  border-radius: 14px;
  padding: 13px 16px;
  font-size: var(--text-base);
  font-weight: 500;
  color: var(--error);
  cursor: pointer;
  transition: background 0.15s;
  -webkit-tap-highlight-color: transparent;
  text-align: left;
}

.btn-danger:active { background: #FFD8D8; }

/* About */
.about-block {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.about-logo-wrap {
  display: flex;
  justify-content: center;
  margin-bottom: 4px;
}

.about-logo {
  height: 48px;
  width: auto;
  object-fit: contain;
}

.about-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.about-key {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.about-val {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-primary);
}

.about-desc {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  line-height: 1.6;
}

.separator {
  height: 1px;
  background: var(--border-soft);
}

.page-bottom-pad { height: 16px; }

/* Groq counter */
.counter-block {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-top: 4px;
}

.counter-label {
  font-size: var(--text-xs);
  color: var(--text-secondary);
  line-height: 1.4;
}

.counter-bar {
  height: 3px;
  background: var(--border-soft);
  border-radius: 2px;
  overflow: hidden;
}

.counter-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 2px;
  transition: width 0.3s ease;
}

.counter-fill.counter-danger { background: var(--error); }
</style>

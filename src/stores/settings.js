import { defineStore } from 'pinia'
import { ref } from 'vue'

const GROQ_DAILY_LIMIT = 14400

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export const useSettingsStore = defineStore('settings', () => {
  const groqKey = ref(localStorage.getItem('cookbook_groqkey') || '')
  const unsplashKey = ref(localStorage.getItem('cookbook_unsplashkey') || '')

  // Groq daily request counter
  const groqRequestsDate = ref(localStorage.getItem('cookbook_groq_date') || '')
  const groqRequestsToday = ref(
    parseInt(localStorage.getItem('cookbook_groq_count') || '0', 10)
  )

  // Reset counter if it's a new day
  function checkDailyReset() {
    const today = todayStr()
    if (groqRequestsDate.value !== today) {
      groqRequestsDate.value = today
      groqRequestsToday.value = 0
      localStorage.setItem('cookbook_groq_date', today)
      localStorage.setItem('cookbook_groq_count', '0')
    }
  }

  // Call on store init
  checkDailyReset()

  function setGroqKey(key) {
    groqKey.value = key
    localStorage.setItem('cookbook_groqkey', key)
  }

  function setUnsplashKey(key) {
    unsplashKey.value = key
    localStorage.setItem('cookbook_unsplashkey', key)
  }

  function incrementGroqRequests() {
    checkDailyReset()
    groqRequestsToday.value++
    localStorage.setItem('cookbook_groq_count', String(groqRequestsToday.value))
  }

  return {
    groqKey, setGroqKey,
    unsplashKey, setUnsplashKey,
    groqRequestsToday, groqRequestsDate,
    incrementGroqRequests,
    GROQ_DAILY_LIMIT
  }
})

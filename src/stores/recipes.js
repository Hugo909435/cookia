import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export const useRecipesStore = defineStore('recipes', () => {
  const stored = localStorage.getItem('cookbook_recipes')
  const recipes = ref(stored ? JSON.parse(stored) : [])

  watch(
    recipes,
    (val) => {
      try {
        localStorage.setItem('cookbook_recipes', JSON.stringify(val))
      } catch {
        window.dispatchEvent(
          new CustomEvent('toast', {
            detail: 'Stockage plein, essaie de compresser tes images.'
          })
        )
      }
    },
    { deep: true }
  )

  function filteredRecipes(search, category) {
    return recipes.value
      .filter((r) => {
        const matchCat = !category || category === 'Tout' || r.category === category
        if (!search) return matchCat
        const s = search.toLowerCase()
        const matchSearch =
          r.name.toLowerCase().includes(s) ||
          (r.tags || []).join(' ').toLowerCase().includes(s)
        return matchCat && matchSearch
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }

  function getById(id) {
    return recipes.value.find((r) => r.id === Number(id) || r.id === id)
  }

  function addRecipe(recipe) {
    recipes.value.push(recipe)
    return recipe
  }

  function updateRecipe(updated) {
    const idx = recipes.value.findIndex((r) => r.id === updated.id)
    if (idx !== -1) recipes.value[idx] = { ...recipes.value[idx], ...updated }
  }

  function deleteRecipe(id) {
    const nid = Number(id)
    recipes.value = recipes.value.filter((r) => r.id !== id && r.id !== nid)
  }

  return { recipes, filteredRecipes, getById, addRecipe, updateRecipe, deleteRecipe }
})

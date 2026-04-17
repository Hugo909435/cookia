<script setup>
const props = defineProps({
  ingredient: { type: Object, required: true },
  index: { type: Number, required: true }
})

const emit = defineEmits(['update', 'remove'])

const UNITS = ['', 'g', 'kg', 'ml', 'L', 'cs', 'cc', 'pincée', 'tasse', 'brin', 'gousses', 'tranches']

function updateField(field, value) {
  emit('update', props.index, { ...props.ingredient, [field]: value })
}
</script>

<template>
  <div class="ingredient-row">
    <input
      class="input-name"
      type="text"
      :value="ingredient.name"
      placeholder="Ingrédient"
      @input="updateField('name', $event.target.value)"
    />
    <input
      class="input-qty"
      type="number"
      :value="ingredient.qty || ''"
      placeholder="Qté"
      min="0"
      step="any"
      @input="updateField('qty', $event.target.value ? parseFloat($event.target.value) : 0)"
    />
    <select
      class="select-unit"
      :value="ingredient.unit"
      @change="updateField('unit', $event.target.value)"
    >
      <option v-for="u in UNITS" :key="u" :value="u">{{ u || '—' }}</option>
    </select>
    <button class="btn-remove" type="button" @click="emit('remove', index)" aria-label="Supprimer">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>
  </div>
</template>

<style scoped>
.ingredient-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.input-name {
  flex: 1;
  background: var(--bg-input);
  border: 1.5px solid var(--border-soft);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: var(--text-sm);
  color: var(--text-primary);
  min-width: 0;
}

.input-qty {
  width: 72px;
  background: var(--bg-input);
  border: 1.5px solid var(--border-soft);
  border-radius: 10px;
  padding: 10px 8px;
  font-size: var(--text-sm);
  color: var(--text-primary);
  text-align: center;
  flex-shrink: 0;
}

.select-unit {
  width: 80px;
  background: var(--bg-input);
  border: 1.5px solid var(--border-soft);
  border-radius: 10px;
  padding: 10px 6px;
  font-size: var(--text-sm);
  color: var(--text-primary);
  flex-shrink: 0;
  appearance: none;
  text-align: center;
}

.input-name:focus,
.input-qty:focus,
.select-unit:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(212, 114, 138, 0.12);
}

input::placeholder { color: var(--text-placeholder); }

.btn-remove {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--bg-muted);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  flex-shrink: 0;
  transition: background 0.15s;
}

.btn-remove:active { background: var(--beige-mid); }
</style>

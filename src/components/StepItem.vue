<script setup>
const props = defineProps({
  step: { type: String, required: true },
  index: { type: Number, required: true }
})

const emit = defineEmits(['update', 'remove'])

function autoResize(e) {
  const el = e.target
  el.style.height = 'auto'
  el.style.height = el.scrollHeight + 'px'
}

function onInput(e) {
  autoResize(e)
  emit('update', props.index, e.target.value)
}
</script>

<template>
  <div class="step-item">
    <div class="step-num">{{ index + 1 }}</div>
    <textarea
      class="step-textarea"
      :value="step"
      placeholder="Décrivez cette étape..."
      rows="2"
      @input="onInput"
    />
    <button class="btn-remove" type="button" @click="emit('remove', index)" aria-label="Supprimer">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>
  </div>
</template>

<style scoped>
.step-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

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
  margin-top: 8px;
}

.step-textarea {
  flex: 1;
  background: var(--bg-input);
  border: 1.5px solid var(--border-soft);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: var(--text-sm);
  color: var(--text-primary);
  line-height: 1.6;
  resize: none;
  overflow: hidden;
  font-family: inherit;
  min-width: 0;
}

.step-textarea:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(212, 114, 138, 0.12);
}

.step-textarea::placeholder { color: var(--text-placeholder); }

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
  margin-top: 6px;
  transition: background 0.15s;
}

.btn-remove:active { background: var(--beige-mid); }
</style>

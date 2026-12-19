<script setup lang="ts">
import { CircleAlert, Info } from 'lucide-vue-next';
import { computed } from 'vue';

/** Inline message. Errors are announced at once (role="alert"); info waits its turn (status). */
const props = withDefaults(defineProps<{ tone?: 'error' | 'info' }>(), { tone: 'info' });
const role = computed(() => (props.tone === 'error' ? 'alert' : 'status'));
const icon = computed(() => (props.tone === 'error' ? CircleAlert : Info));
</script>

<template>
  <div class="alert" :class="`alert--${tone}`" :role="role">
    <component :is="icon" class="alert__icon" :size="18" aria-hidden="true" />
    <p><slot /></p>
  </div>
</template>

<style scoped>
.alert {
  display: flex;
  gap: var(--space-2);
  align-items: flex-start;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-input);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
}

.alert__icon {
  flex: none;
  margin-top: 0.1em;
}

.alert--error {
  background: var(--danger-bg);
  color: var(--danger);
}

.alert--info {
  background: var(--info-bg);
  color: var(--text);
}
</style>

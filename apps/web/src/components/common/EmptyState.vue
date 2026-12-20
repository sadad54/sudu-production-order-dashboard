<script setup lang="ts">
import type { Component } from 'vue';
import { Inbox } from 'lucide-vue-next';

/** A friendly "nothing here" panel that says what to do next; the action goes in the slot. */
withDefaults(defineProps<{ title: string; message: string; icon?: Component }>(), {
  icon: () => Inbox,
});
</script>

<template>
  <div class="state">
    <span class="state__icon" aria-hidden="true"><component :is="icon" :size="28" /></span>
    <h2 class="state__title">{{ title }}</h2>
    <p class="state__message">{{ message }}</p>
    <div v-if="$slots.default" class="state__action"><slot /></div>
  </div>
</template>

<style scoped>
.state {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-4);
  text-align: center;
}
.state__icon {
  display: inline-grid;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  margin-block-end: var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--hover-tint);
  color: var(--text-accent);
}
.state__title {
  font-size: var(--text-lg);
}
.state__message {
  max-width: 28rem;
  color: var(--text-muted);
}
.state__action {
  margin-block-start: var(--space-3);
}
</style>

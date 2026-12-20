<script setup lang="ts">
/** Placeholder table rows shown while the first page loads, so the layout doesn't jump. */
defineProps<{ rows: number; columns: number }>();
</script>

<template>
  <tr v-for="row in rows" :key="row" class="skeleton-row" aria-hidden="true">
    <td v-for="column in columns" :key="column">
      <span
        class="skeleton-row__bar"
        :style="{ width: `${50 + ((row * 7 + column * 13) % 45)}%` }"
      />
    </td>
  </tr>
</template>

<style scoped>
.skeleton-row td {
  padding: var(--space-4);
}
.skeleton-row__bar {
  display: block;
  height: 0.75rem;
  border-radius: var(--radius-pill);
  background: linear-gradient(
    90deg,
    var(--hover-tint) 0%,
    var(--border) 50%,
    var(--hover-tint) 100%
  );
  background-size: 200% 100%;
}
@media (prefers-reduced-motion: no-preference) {
  .skeleton-row__bar {
    animation: shimmer 1.4s ease-in-out infinite;
  }
}
@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
</style>

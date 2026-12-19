<template>
  <!-- A text wordmark on purpose: the demo should not pass itself off as an official SuDu screen. -->
  <span class="wordmark">
    <span class="wordmark__mark" aria-hidden="true"></span>
    <span class="wordmark__name">SuDu</span>
    <span class="wordmark__divider" aria-hidden="true">·</span>
    <span class="wordmark__product">Production Orders</span>
  </span>
</template>

<style scoped>
.wordmark {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-family: var(--font-heading);
  font-size: var(--text-lg);
  line-height: 1;
  white-space: nowrap;
}

.wordmark__mark {
  width: 0.6rem;
  height: 1.25rem;
  border-radius: var(--radius-pill);
  background: var(--brand-neon);
  box-shadow: var(--shadow-glow);
}

.wordmark__name {
  font-weight: var(--weight-bold);
}

.wordmark__divider,
.wordmark__product {
  color: var(--text-muted);
  font-weight: var(--weight-medium);
}
</style>

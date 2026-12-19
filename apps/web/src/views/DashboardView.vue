<script setup lang="ts">
import { useAuthStore } from '../stores/auth.store';

const auth = useAuthStore();
</script>

<template>
  <!-- Shell only: the summary cards, toolbar and orders table arrive in Tasks 13–15. -->
  <div class="dashboard">
    <div class="dashboard__intro">
      <h1>Production orders</h1>
      <p class="dashboard__lead">
        {{
          auth.isManager
            ? 'Track every order, start work and mark it complete.'
            : 'Track every order and its priority. You have view-only access.'
        }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  max-width: var(--content-max);
  margin: 0 auto;
  padding: var(--space-6) var(--space-4);
}

.dashboard__intro {
  display: grid;
  gap: var(--space-2);
}

.dashboard__intro h1 {
  font-size: var(--text-3xl);
}

.dashboard__lead {
  color: var(--text-muted);
}
</style>

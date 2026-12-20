<script setup lang="ts">
import ToastRegion from './components/common/ToastRegion.vue';
import AppHeader from './components/layout/AppHeader.vue';
import { useAuthStore } from './stores/auth.store';

const auth = useAuthStore();
</script>

<template>
  <!-- First tab stop on every page (WCAG 2.4.1). -->
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <AppHeader v-if="auth.isAuthenticated" />
  <main id="main-content" tabindex="-1">
    <RouterView />
  </main>
  <ToastRegion />
</template>

<style scoped>
main:focus {
  outline: none; /* focused only programmatically, by the skip link */
}
</style>

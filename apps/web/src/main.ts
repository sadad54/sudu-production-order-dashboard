import '@fontsource-variable/figtree';
import '@fontsource-variable/instrument-sans';
import './styles/tokens.css';
import './styles/base.css';
import './styles/dialog.css';
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import { setUnauthorizedHandler } from './api/client';
import App from './App.vue';
import { useTheme } from './composables/useTheme';
import { createAppRouter } from './router';
import { useAuthStore } from './stores/auth.store';

/* Composition root of the web app: the one place that connects the API client, store and router. */
const pinia = createPinia();
const router = createAppRouter();
const auth = useAuthStore(pinia);

// Any 401 on a signed-in request means the session ended: sign out, explain, and come back after.
setUnauthorizedHandler(() => {
  auth.logout('expired');
  const current = router.currentRoute.value;
  if (current.meta.requiresAuth) {
    void router.push({ name: 'login', query: { redirect: current.fullPath } });
  }
});

useTheme(); // applies the saved theme before the first paint

createApp(App).use(pinia).use(router).mount('#app');

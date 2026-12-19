import {
  createRouter,
  createWebHistory,
  type Router,
  type RouteRecordRaw,
  type RouterHistory,
} from 'vue-router';
import { useAuthStore } from '../stores/auth.store';

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    requiresAuth?: boolean;
    /** Pages only for signed-out users (the sign-in page). */
    guestOnly?: boolean;
  }
}

const APP_NAME = 'SuDu AI';

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { title: 'Sign in', guestOnly: true },
  },
  {
    path: '/',
    name: 'dashboard',
    component: () => import('../views/DashboardView.vue'),
    meta: { title: 'Production orders', requiresAuth: true },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

/**
 * Where to go after signing in. Only same-site paths are allowed: "//evil.example" or
 * "/\evil.example" would make the browser leave the site (an open redirect).
 */
export function safeRedirect(target: unknown): string {
  return typeof target === 'string' && /^\/(?![/\\])/.test(target) ? target : '/';
}

export function createAppRouter(history: RouterHistory = createWebHistory()): Router {
  const router = createRouter({ history, routes });
  let sessionRestored: Promise<void> | null = null;

  router.beforeEach(async (to) => {
    const auth = useAuthStore();
    sessionRestored ??= auth.restoreSession(); // once per page load, not per navigation
    await sessionRestored;

    if (to.meta.requiresAuth && !auth.isAuthenticated) {
      return { name: 'login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } };
    }
    if (to.meta.guestOnly && auth.isAuthenticated) return { name: 'dashboard' };
    return true;
  });

  router.afterEach((to) => {
    document.title = to.meta.title ? `${to.meta.title} · ${APP_NAME}` : APP_NAME;
  });

  return router;
}

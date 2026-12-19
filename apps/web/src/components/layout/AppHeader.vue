<script setup lang="ts">
import { Eye, LogOut, ShieldCheck } from 'lucide-vue-next';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth.store';
import AppButton from '../common/AppButton.vue';
import BrandWordmark from './BrandWordmark.vue';
import ThemeToggle from './ThemeToggle.vue';

const auth = useAuthStore();
const router = useRouter();

async function logout(): Promise<void> {
  auth.logout('manual');
  await router.push({ name: 'login' });
}
</script>

<template>
  <header class="header">
    <div class="header__bar">
      <BrandWordmark />
      <div v-if="auth.user" class="header__actions">
        <p class="header__user">
          <span class="header__username">{{ auth.user.username }}</span>
          <span v-if="auth.isManager" class="role role--manager">
            <ShieldCheck :size="14" aria-hidden="true" />
            Manager
          </span>
          <span v-else class="role role--viewer">
            <Eye :size="14" aria-hidden="true" />
            View-only access
          </span>
        </p>
        <ThemeToggle />
        <AppButton variant="ghost" class="header__logout" @click="logout">
          <LogOut :size="18" aria-hidden="true" />
          <!-- Icon-only on small screens, but the accessible name is always "Log out". -->
          <span class="header__logout-label">Log out</span>
        </AppButton>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 10;
  padding: var(--space-3) var(--space-4) 0;
}

/* The sudu.ai floating pill nav bar. */
.header__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  max-width: var(--content-max);
  margin: 0 auto;
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-5);
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: var(--shadow-highlight), var(--shadow-raised);
  backdrop-filter: var(--blur-surface);
}

.header__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.header__user {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
}

.header__username {
  font-weight: var(--weight-semibold);
}

.role {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
}

.role--manager {
  background: var(--status-done-bg);
  color: var(--status-done-fg);
}

.role--viewer {
  background: var(--priority-low-bg);
  color: var(--priority-low-fg);
}

/*
 * Small screens: two tidy rows. The actions' children join the bar's own flex layout so that
 * row 1 is wordmark + log out, and row 2 is role + theme (DOM and tab order stay unchanged).
 */
@media (max-width: 40rem) {
  .header__bar {
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
    border-radius: var(--radius-card);
  }
  .header__bar > :first-child {
    flex: 1;
    order: -2;
  }
  .header__actions {
    display: contents;
  }
  .header__logout {
    order: -1;
  }
  .header__username {
    display: none;
  }
  .header__logout {
    padding-inline: var(--space-3);
  }
  .header__logout-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>

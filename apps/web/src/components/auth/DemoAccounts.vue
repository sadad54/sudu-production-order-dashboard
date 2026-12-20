<script setup lang="ts">
import { Eye, ShieldCheck } from 'lucide-vue-next';
import type { DemoAccount } from '../../config/demo-accounts';
import AppButton from '../common/AppButton.vue';

withDefaults(defineProps<{ accounts: readonly DemoAccount[]; disabled?: boolean }>(), {
  disabled: false,
});
defineEmits<{ use: [account: DemoAccount] }>();

const ROLE_ICONS = { manager: ShieldCheck, viewer: Eye } as const;
</script>

<template>
  <section class="demo" aria-labelledby="demo-title" data-test="demo-accounts">
    <div class="demo__head">
      <h2 id="demo-title">Demo accounts</h2>
      <p>For reviewers: sign in with one click, or copy the details below.</p>
    </div>

    <ul class="demo__list">
      <li v-for="account in accounts" :key="account.role" class="demo__account">
        <div class="demo__role">
          <component :is="ROLE_ICONS[account.role]" :size="18" aria-hidden="true" />
          <span class="demo__label">{{ account.label }}</span>
          <span class="demo__access">{{ account.access }}</span>
        </div>
        <dl class="demo__creds">
          <div>
            <dt>Username</dt>
            <dd>
              <code>{{ account.username }}</code>
            </dd>
          </div>
          <div>
            <dt>Password</dt>
            <dd>
              <code>{{ account.password }}</code>
            </dd>
          </div>
        </dl>
        <AppButton
          variant="ink"
          :disabled="disabled"
          :aria-label="`Sign in as ${account.label}`"
          @click="$emit('use', account)"
        >
          Sign in
        </AppButton>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.demo {
  display: grid;
  gap: var(--space-3);
  padding-top: var(--space-5);
  border-top: 1px solid var(--border);
}

.demo__head {
  display: grid;
  gap: var(--space-1);
}

.demo__head h2 {
  font-size: var(--text-base);
}

.demo__head p {
  color: var(--text-muted);
  font-size: var(--text-sm);
}

.demo__list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.demo__account {
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-areas:
    'role action'
    'creds action';
  align-items: center;
  gap: var(--space-2) var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  background: var(--bg);
  transition:
    background-color var(--duration-base) var(--ease-out),
    border-color var(--duration-base) var(--ease-out);
}

.demo__account:hover {
  border-color: var(--border-input);
  background: var(--hover-tint);
}

.demo__role {
  grid-area: role;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--text-accent);
}

.demo__label {
  color: var(--text);
  font-weight: var(--weight-semibold);
}

.demo__access {
  color: var(--text-muted);
  font-size: var(--text-xs);
}

.demo__creds {
  grid-area: creds;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-4);
  margin: 0;
  font-size: var(--text-sm);
}

.demo__creds div {
  display: flex;
  gap: var(--space-1);
}

.demo__creds dt {
  color: var(--text-muted);
}

.demo__creds dd {
  margin: 0;
}

.demo__creds code {
  font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
  user-select: all;
}

.demo__account :deep(.btn) {
  grid-area: action;
}
</style>

<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next';
import { nextTick, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { loginBodySchema } from '@sudu/shared';
import { ApiError } from '../api/http';
import DemoAccounts from '../components/auth/DemoAccounts.vue';
import AppAlert from '../components/common/AppAlert.vue';
import AppButton from '../components/common/AppButton.vue';
import FormField from '../components/common/FormField.vue';
import BrandWordmark from '../components/layout/BrandWordmark.vue';
import { demoAccounts as configuredDemoAccounts, type DemoAccount } from '../config/demo-accounts';
import { safeRedirect } from '../router';
import { useAuthStore } from '../stores/auth.store';
import { toFieldErrorMap, type FieldErrorMap } from '../utils/field-errors';

const props = withDefaults(defineProps<{ demoAccounts?: readonly DemoAccount[] }>(), {
  demoAccounts: () => configuredDemoAccounts,
});

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const form = reactive({ username: '', password: '' });
const fieldErrors = ref<FieldErrorMap>({});
const formError = ref<string | null>(null);
const pending = ref(false);
const showPassword = ref(false);
const formElement = ref<HTMLFormElement | null>(null);

async function focusFirstInvalid(): Promise<void> {
  await nextTick();
  formElement.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}

async function submit(): Promise<void> {
  formError.value = null;

  // Same schema the API uses, so the rules and the messages can never disagree.
  const parsed = loginBodySchema.safeParse(form);
  if (!parsed.success) {
    fieldErrors.value = toFieldErrorMap(parsed.error.issues);
    await focusFirstInvalid();
    return;
  }
  fieldErrors.value = {};

  pending.value = true;
  try {
    await auth.login(parsed.data);
    await router.replace(safeRedirect(route.query.redirect));
  } catch (error) {
    if (error instanceof ApiError) {
      fieldErrors.value = toFieldErrorMap(error.details);
      formError.value = error.message;
    } else {
      formError.value = 'Something went wrong. Please try again.';
    }
  } finally {
    pending.value = false;
  }
}
/** Fills the visible form first, so reviewers can see exactly which account was used. */
async function useDemoAccount(account: DemoAccount): Promise<void> {
  form.username = account.username;
  form.password = account.password;
  await submit();
}
</script>

<template>
  <div class="login">
    <section class="login__card" aria-labelledby="login-title">
      <BrandWordmark />
      <div class="login__intro">
        <h1 id="login-title">Sign in</h1>
        <p class="login__lead">Track, prioritise and update your production orders.</p>
      </div>

      <AppAlert v-if="auth.sessionMessage">{{ auth.sessionMessage }}</AppAlert>
      <AppAlert v-if="formError" tone="error">{{ formError }}</AppAlert>

      <form ref="formElement" class="login__form" novalidate @submit.prevent="submit">
        <FormField id="login-username" label="Username" :error="fieldErrors.username">
          <template #default="{ attrs }">
            <input
              v-bind="attrs"
              v-model="form.username"
              name="username"
              type="text"
              autocomplete="username"
              autocapitalize="none"
              spellcheck="false"
              required
            />
          </template>
        </FormField>

        <FormField id="login-password" label="Password" :error="fieldErrors.password">
          <template #default="{ attrs }">
            <div class="password">
              <input
                v-bind="attrs"
                v-model="form.password"
                name="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
              />
              <button
                type="button"
                class="password__toggle"
                :aria-pressed="showPassword"
                aria-label="Show password"
                @click="showPassword = !showPassword"
              >
                <component :is="showPassword ? EyeOff : Eye" :size="18" aria-hidden="true" />
              </button>
            </div>
          </template>
        </FormField>

        <AppButton type="submit" block :loading="pending" loading-label="Signing in…">
          Sign in
        </AppButton>
      </form>

      <DemoAccounts
        v-if="props.demoAccounts.length > 0"
        :accounts="props.demoAccounts"
        :disabled="pending"
        @use="useDemoAccount"
      />
    </section>
  </div>
</template>

<style scoped>
.login {
  display: grid;
  place-items: center;
  min-height: 100dvh;
  padding: var(--space-5) var(--space-4);
}

.login__card {
  display: grid;
  gap: var(--space-5);
  width: min(100%, 26rem);
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: calc(var(--radius-card) * 1.5);
  background: var(--surface);
  box-shadow: var(--shadow-highlight), var(--shadow-card-hover);
  backdrop-filter: var(--blur-surface);
}

.login__intro {
  display: grid;
  gap: var(--space-2);
}

.login__intro h1 {
  font-size: var(--text-3xl);
}

.login__lead {
  color: var(--text-muted);
}

.login__form {
  display: grid;
  gap: var(--space-4);
}

.password {
  position: relative;
}

.password :deep(input) {
  padding-right: calc(var(--touch-target) + var(--space-2));
}

.password__toggle {
  position: absolute;
  inset: 0 0 0 auto;
  display: grid;
  place-items: center;
  width: var(--touch-target);
  border: 0;
  border-radius: 0 var(--radius-input) var(--radius-input) 0;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}

.password__toggle:hover {
  color: var(--text);
  background: var(--hover-tint);
}
</style>

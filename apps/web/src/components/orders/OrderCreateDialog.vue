<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue';
import { Plus, X } from 'lucide-vue-next';
import {
  PRODUCT_NAME_MAX_LENGTH,
  QUANTITY_MAX,
  type CreateOrderInput,
  type OrderDto,
} from '@sudu/shared';
import { ORDER_FIELDS, useOrderForm, type OrderField } from '../../composables/useOrderForm';
import { formatQuantity } from '../../utils/format';
import { localToday } from '../../utils/today';
import AppAlert from '../common/AppAlert.vue';
import AppButton from '../common/AppButton.vue';
import FormField from '../common/FormField.vue';

/**
 * "New production order" in a native modal dialog. The page opens it with `open()`.
 * On a failed submit an error summary lists every problem with links to the fields (and takes
 * focus, so screen-reader users hear it); each field also shows its own message.
 */
const props = defineProps<{ submit: (input: CreateOrderInput) => Promise<OrderDto> }>();
const emit = defineEmits<{ created: [order: OrderDto] }>();

const FIELD_IDS: Record<OrderField, string> = {
  productName: 'order-product',
  quantity: 'order-quantity',
  dueDate: 'order-due',
};
const FIELD_LABELS: Record<OrderField, string> = {
  productName: 'Product name',
  quantity: 'Quantity',
  dueDate: 'Due date',
};

let created: OrderDto | null = null;
const form = useOrderForm(async (input) => {
  created = await props.submit(input);
});

const dialog = ref<HTMLDialogElement | null>(null);
const summary = ref<HTMLElement | null>(null);
const showSummary = ref(false);
const today = ref(localToday());
const titleId = useId();
let returnFocusTo: HTMLElement | null = null;

const summaryItems = computed(() =>
  ORDER_FIELDS.filter((field) => form.errors[field]).map((field) => ({
    field,
    href: `#${FIELD_IDS[field]}`,
    message: form.errors[field]!,
  })),
);

function focusField(field: OrderField) {
  document.getElementById(FIELD_IDS[field])?.focus();
}

async function open() {
  form.reset();
  showSummary.value = false;
  today.value = localToday();
  returnFocusTo = document.activeElement as HTMLElement | null;
  dialog.value?.showModal();
  await nextTick();
  focusField('productName');
}

function close() {
  dialog.value?.close();
}

function onClose() {
  returnFocusTo?.focus?.();
}

/** Check a field when leaving it, but only once there is something to check or an error to clear. */
function onBlur(field: OrderField) {
  if (form.values[field] !== '' || form.errors[field]) form.validateField(field);
}
function onInput(field: OrderField) {
  if (form.errors[field]) form.validateField(field);
}

async function onSubmit() {
  const saved = await form.submit();
  if (saved && created) {
    close();
    emit('created', created);
    return;
  }
  if (summaryItems.value.length > 0) {
    showSummary.value = true;
    await nextTick();
    summary.value?.focus();
  }
}

defineExpose({ open });
</script>

<template>
  <dialog
    ref="dialog"
    class="app-dialog"
    :aria-labelledby="titleId"
    @close="onClose"
    @cancel="form.submitting.value && $event.preventDefault()"
  >
    <form class="app-dialog__body" novalidate @submit.prevent="onSubmit">
      <div class="app-dialog__head">
        <div>
          <h2 :id="titleId" class="app-dialog__title">New production order</h2>
          <p class="app-dialog__subtitle">
            It starts as Pending. Its priority comes from the due date and quantity.
          </p>
        </div>
        <button type="button" class="app-dialog__close" aria-label="Close" @click="close">
          <X :size="20" aria-hidden="true" />
        </button>
      </div>

      <div
        v-if="showSummary && summaryItems.length > 0"
        ref="summary"
        class="summary"
        data-test="error-summary"
        tabindex="-1"
        role="group"
        aria-labelledby="order-error-summary-title"
      >
        <h3 id="order-error-summary-title" class="summary__title">
          {{ summaryItems.length === 1 ? 'Fix 1 problem' : `Fix ${summaryItems.length} problems` }}
          to create the order
        </h3>
        <ul class="summary__list">
          <li v-for="item in summaryItems" :key="item.field">
            <a :href="item.href" @click.prevent="focusField(item.field)">{{ item.message }}</a>
          </li>
        </ul>
      </div>

      <AppAlert v-if="form.formError.value" tone="error">{{ form.formError.value }}</AppAlert>

      <FormField
        :id="FIELD_IDS.productName"
        :label="FIELD_LABELS.productName"
        :hint="`Up to ${PRODUCT_NAME_MAX_LENGTH} characters`"
        :error="form.errors.productName"
      >
        <template #default="{ attrs }">
          <input
            v-bind="attrs"
            v-model="form.values.productName"
            type="text"
            autocomplete="off"
            :maxlength="PRODUCT_NAME_MAX_LENGTH"
            @blur="onBlur('productName')"
            @input="onInput('productName')"
          />
        </template>
      </FormField>

      <div class="row">
        <FormField
          :id="FIELD_IDS.quantity"
          :label="FIELD_LABELS.quantity"
          :hint="`Units, up to ${formatQuantity(QUANTITY_MAX)}`"
          :error="form.errors.quantity"
        >
          <template #default="{ attrs }">
            <input
              v-bind="attrs"
              v-model="form.values.quantity"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              @blur="onBlur('quantity')"
              @input="onInput('quantity')"
            />
          </template>
        </FormField>

        <FormField
          :id="FIELD_IDS.dueDate"
          :label="FIELD_LABELS.dueDate"
          hint="Today or later"
          :error="form.errors.dueDate"
        >
          <template #default="{ attrs }">
            <input
              v-bind="attrs"
              v-model="form.values.dueDate"
              type="date"
              :min="today"
              @blur="onBlur('dueDate')"
              @input="onInput('dueDate')"
            />
          </template>
        </FormField>
      </div>

      <div class="app-dialog__actions">
        <AppButton variant="ghost" data-test="cancel" @click="close">Cancel</AppButton>
        <AppButton type="submit" :loading="form.submitting.value" loading-label="Creating…">
          <Plus :size="18" aria-hidden="true" />
          Create order
        </AppButton>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: var(--space-5);
}
.summary {
  padding: var(--space-4);
  border: 1px solid color-mix(in srgb, var(--danger) 45%, transparent);
  border-inline-start-width: 4px;
  border-radius: var(--radius-input);
  background: var(--danger-bg);
}
.summary__title {
  margin-block-end: var(--space-2);
  font-size: var(--text-base);
}
.summary__list {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding-inline-start: var(--space-5);
}
.summary__list a {
  color: var(--danger);
  font-weight: var(--weight-semibold);
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>

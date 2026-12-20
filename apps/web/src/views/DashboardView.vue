<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { Plus } from 'lucide-vue-next';
import type { OrderDto, OrderStatus } from '@sudu/shared';
import { ApiError } from '../api/http';
import AppButton from '../components/common/AppButton.vue';
import ErrorState from '../components/common/ErrorState.vue';
import OrderCreateDialog from '../components/orders/OrderCreateDialog.vue';
import OrderStatusActions from '../components/orders/OrderStatusActions.vue';
import OrderSummaryCards from '../components/orders/OrderSummaryCards.vue';
import OrderTable from '../components/orders/OrderTable.vue';
import OrderToolbar from '../components/orders/OrderToolbar.vue';
import PaginationControls from '../components/orders/PaginationControls.vue';
import { useOrderQueryUrl } from '../composables/useOrderQueryUrl';
import { useToasts } from '../composables/useToasts';
import { useAuthStore } from '../stores/auth.store';
import { useOrdersStore } from '../stores/orders.store';
import { utcToday } from '../utils/today';

/**
 * The dashboard page: it wires the store to the components and turns outcomes into messages.
 * The components only display and report; the store talks to the API.
 */
const auth = useAuthStore();
const store = useOrdersStore();
const toasts = useToasts();
useOrderQueryUrl(store, useRouter());

const createDialog = ref<InstanceType<typeof OrderCreateDialog> | null>(null);
const panel = ref<HTMLElement | null>(null);
const canEdit = computed(() => auth.isManager);

// The server's "today" (UTC), refreshed with every load so a tab left open past midnight catches up.
const today = ref(utcToday());
watch(
  () => store.meta,
  () => (today.value = utcToday()),
);

/** What to tell the user when a status change fails, by HTTP status. */
const STATUS_CHANGE_FAILURES: Partial<Record<number, string>> = {
  409: 'This order was changed by someone else. The list has been refreshed.',
  404: 'This order no longer exists. The list has been refreshed.',
};
/** A 401 is handled once, centrally: the user is sent to sign in with an explanation. */
const SESSION_EXPIRED_STATUS = 401;

/**
 * The button just pressed disappears when the status changes, which would drop keyboard focus to the
 * top of the page. Put it on the same order's next action instead (or the list, if the order left it).
 */
async function restoreFocus(orderId: number) {
  await nextTick();
  const actions = document.querySelector<HTMLElement>(`[data-order-actions="${orderId}"]`);
  (actions?.querySelector<HTMLElement>('button') ?? actions ?? panel.value)?.focus();
}

async function changePage(page: number) {
  await store.setQuery({ page });
  const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  panel.value?.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
}

async function changeStatus(order: OrderDto, next: OrderStatus) {
  try {
    await store.updateStatus(order.id, next);
    toasts.success(`${order.orderNumber} is now ${next}`);
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === SESSION_EXPIRED_STATUS) return;
    const message =
      (caught instanceof ApiError && STATUS_CHANGE_FAILURES[caught.status]) ||
      (caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.');
    toasts.error(message);
  } finally {
    await restoreFocus(order.id);
  }
}

function onCreated(order: OrderDto) {
  toasts.success(`Order ${order.orderNumber} created`);
}

function clearFilters() {
  void store.setQuery({ status: undefined, search: undefined });
}
</script>

<template>
  <div class="dashboard">
    <header class="dashboard__head">
      <div class="dashboard__intro">
        <h1>Production orders</h1>
        <p class="dashboard__lead">
          {{
            canEdit
              ? 'Track every order, start work and mark it complete. The most urgent come first.'
              : 'Track every order and its priority. You have view-only access.'
          }}
        </p>
      </div>
      <AppButton v-if="canEdit" data-test="new-order" @click="createDialog?.open()">
        <Plus :size="18" aria-hidden="true" />
        New order
      </AppButton>
    </header>

    <OrderSummaryCards
      :meta="store.meta"
      :active-status="store.query.status"
      @select="(status) => store.setQuery({ status })"
    />

    <section ref="panel" class="dashboard__panel" aria-labelledby="orders-heading" tabindex="-1">
      <h2 id="orders-heading" class="visually-hidden">Orders</h2>
      <OrderToolbar
        :search="store.query.search"
        :sort-by="store.query.sortBy"
        :sort-dir="store.query.sortDir"
        @change="store.setQuery"
      />

      <ErrorState
        v-if="store.loadState === 'error' && store.error"
        :message="store.error.message"
        @retry="store.fetchOrders()"
      />
      <template v-else>
        <OrderTable
          :orders="store.items"
          :query="store.query"
          :load-state="store.loadState"
          :can-edit="canEdit"
          :filtered="store.hasActiveFilters"
          :today="today"
          @sort="store.sortBy"
          @clear-filters="clearFilters"
        >
          <template #actions="{ order }">
            <OrderStatusActions
              :order="order"
              :busy="store.updatingIds.has(order.id)"
              @change="(next) => changeStatus(order, next)"
            />
          </template>
          <template v-if="canEdit" #empty-action>
            <AppButton @click="createDialog?.open()">
              <Plus :size="18" aria-hidden="true" />
              Create the first order
            </AppButton>
          </template>
        </OrderTable>
        <PaginationControls
          v-if="store.meta && store.meta.total > 0"
          :meta="store.meta"
          @page="changePage"
          @page-size="(pageSize) => store.setQuery({ pageSize })"
        />
      </template>
    </section>

    <OrderCreateDialog
      v-if="canEdit"
      ref="createDialog"
      :submit="store.createOrder"
      @created="onCreated"
    />
  </div>
</template>

<style scoped>
.dashboard {
  display: grid;
  gap: var(--space-6);
  max-width: var(--content-max);
  margin: 0 auto;
  padding: var(--space-6) var(--space-4) var(--space-8);
}
.dashboard__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
}
.dashboard__intro {
  display: grid;
  gap: var(--space-2);
}
.dashboard__intro h1 {
  font-size: var(--text-3xl);
}
.dashboard__lead {
  max-width: 40rem;
  color: var(--text-muted);
}
.dashboard__panel {
  scroll-margin-top: var(--space-8);
  display: grid;
  gap: var(--space-4);
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  background: var(--surface);
  backdrop-filter: blur(var(--blur-surface));
  box-shadow: var(--shadow-card);
}
@media (max-width: 40rem) {
  .dashboard__head > :deep(.btn) {
    width: 100%;
  }
  .dashboard__panel {
    padding: var(--space-3);
  }
}
</style>

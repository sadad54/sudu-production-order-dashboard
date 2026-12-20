<script setup lang="ts">
import { computed, useId } from 'vue';
import { X } from 'lucide-vue-next';
import {
  addDays,
  PRIORITY_LEVEL_THRESHOLDS,
  PRIORITY_WEIGHT_PERCENT,
  type IsoDate,
  type PriorityBreakdown,
} from '@sudu/shared';
import { formatDueDate, formatQuantity } from '../../utils/format';

/**
 * "Why this priority?": the score broken into its two parts. It says plainly that this is a
 * rule-based estimate, so nobody mistakes it for a trained model (human-AI interaction guidelines).
 */
const props = defineProps<{ breakdown: PriorityBreakdown; quantity: number; today: IsoDate }>();
const emit = defineEmits<{ close: [] }>();

const titleId = useId();
const W = PRIORITY_WEIGHT_PERCENT;

const dueText = computed(
  () => formatDueDate(addDays(props.today, props.breakdown.daysUntilDue), props.today).relative,
);
const parts = computed(() => [
  {
    label: 'Due-date urgency',
    detail: dueText.value,
    points: props.breakdown.urgencyPoints,
    weight: W.urgency,
  },
  {
    label: 'Order size',
    detail: `${formatQuantity(props.quantity)} units`,
    points: props.breakdown.sizePoints,
    weight: W.size,
  },
]);
</script>

<template>
  <div class="explain" role="dialog" :aria-labelledby="titleId" tabindex="-1">
    <div class="explain__head">
      <h3 :id="titleId" class="explain__title">Why this priority?</h3>
      <button type="button" class="explain__close" aria-label="Close" @click="emit('close')">
        <X :size="16" aria-hidden="true" />
      </button>
    </div>

    <dl class="explain__parts">
      <div v-for="part in parts" :key="part.label" class="explain__part">
        <dt>
          {{ part.label }}
          <span class="explain__detail">{{ part.detail }}</span>
        </dt>
        <dd>
          <span class="explain__points tabular">{{ part.points }} pts × {{ part.weight }}%</span>
          <span class="explain__bar" aria-hidden="true"
            ><span :style="{ width: `${part.points}%` }"
          /></span>
        </dd>
      </div>
    </dl>

    <p class="explain__total">
      Score <strong class="tabular">{{ breakdown.score }}</strong> of 100 ·
      <strong>{{ breakdown.level }}</strong>
    </p>
    <p class="explain__note">
      Rule-based estimate: {{ W.urgency }}% due-date urgency, {{ W.size }}% order size. High is
      {{ PRIORITY_LEVEL_THRESHOLDS.high }}+, Medium {{ PRIORITY_LEVEL_THRESHOLDS.medium }}+.
    </p>
  </div>
</template>

<style scoped>
.explain {
  display: grid;
  gap: var(--space-3);
  width: min(19rem, calc(100vw - 2 * var(--space-4)));
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  background: var(--surface-solid);
  box-shadow: var(--shadow-card-hover);
  color: var(--text);
  text-align: start;
  white-space: normal;
}
.explain:focus-visible {
  outline-offset: 2px;
}
.explain__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.explain__title {
  font-size: var(--text-base);
}
.explain__close {
  display: inline-grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border: 0;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}
.explain__close:hover {
  background: var(--hover-tint);
  color: var(--text);
}
.explain__parts {
  display: grid;
  gap: var(--space-3);
  margin: 0;
}
.explain__part dt {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
}
.explain__detail {
  font-weight: var(--weight-regular);
  color: var(--text-muted);
}
.explain__part dd {
  display: grid;
  gap: var(--space-1);
  margin: var(--space-1) 0 0;
}
.explain__points {
  font-size: var(--text-xs);
  color: var(--text-muted);
}
.explain__bar {
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--hover-tint);
  overflow: hidden;
}
.explain__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--brand);
}
.explain__total {
  padding-block-start: var(--space-3);
  border-block-start: 1px solid var(--border);
  font-size: var(--text-sm);
}
.explain__note {
  font-size: var(--text-xs);
  color: var(--text-muted);
}
</style>

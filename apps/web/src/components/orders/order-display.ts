import type { Component } from 'vue';
import { CircleCheck, CircleDashed, LoaderCircle } from 'lucide-vue-next';
import type { OrderStatus, PriorityLevel, SortField } from '@sudu/shared';

/**
 * How each status and priority level looks. One table, used by the badges, the summary cards and
 * the filters, so a status never has two different icons or colours. Colour is never the only
 * signal: every entry also has an icon and a text label.
 */
export const STATUS_DISPLAY: Record<OrderStatus, { icon: Component; tone: string }> = {
  Pending: { icon: CircleDashed, tone: 'pending' },
  'In Progress': { icon: LoaderCircle, tone: 'progress' },
  Completed: { icon: CircleCheck, tone: 'done' },
};

export const PRIORITY_TONE: Record<PriorityLevel, string> = {
  High: 'high',
  Medium: 'medium',
  Low: 'low',
};

export const SORT_FIELD_LABELS: Record<SortField, string> = {
  priority: 'Priority',
  dueDate: 'Due date',
  createdAt: 'Date created',
  quantity: 'Quantity',
  productName: 'Product name',
};

/** Words for a sort direction that make sense for the field (dates read better as earliest/latest). */
export function sortDirectionWords(field: SortField): { asc: string; desc: string } {
  if (field === 'dueDate' || field === 'createdAt')
    return { asc: 'earliest first', desc: 'latest first' };
  if (field === 'productName') return { asc: 'A to Z', desc: 'Z to A' };
  return { asc: 'low to high', desc: 'high to low' };
}

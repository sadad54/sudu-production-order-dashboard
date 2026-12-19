import { calculatePriority, formatOrderNumber, type IsoDate, type OrderDto } from '@sudu/shared';
import type { OrderRecord } from './order.repository';

/** Adds the derived display fields (order number, priority) to a stored order. */
export function toOrderDto(record: OrderRecord, today: IsoDate): OrderDto {
  return {
    ...record,
    orderNumber: formatOrderNumber(record.id),
    priority: calculatePriority(record, today),
  };
}

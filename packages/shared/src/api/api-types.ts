/*
 * The JSON contract between the API and the web app. Both sides import these types, so a change
 * to a response shape is a compile error on whichever side has not been updated.
 */
import type { Role } from '../auth/auth.schemas';
import type { IsoDate } from '../dates/iso-date';
import type { OrderStatus } from '../orders/order-status';

export type PriorityLevel = 'High' | 'Medium' | 'Low';

export interface Priority {
  /** 0–100; higher means more urgent. */
  score: number;
  level: PriorityLevel;
}

export interface OrderDto {
  id: number;
  /** Display form of the id, e.g. "PO-00042". */
  orderNumber: string;
  productName: string;
  quantity: number;
  status: OrderStatus;
  dueDate: IsoDate;
  /** ISO-8601 UTC timestamp. */
  createdAt: string;
  /** ISO-8601 UTC timestamp. */
  updatedAt: string;
  /** Null once an order is Completed. */
  priority: Priority | null;
}

export type StatusCounts = Record<OrderStatus, number>;

export interface ListOrdersMeta {
  page: number;
  pageSize: number;
  /** Orders matching the current filters. */
  total: number;
  totalPages: number;
  /** Across all orders, ignoring filters, so summary cards stay correct. */
  countsByStatus: StatusCounts;
  /** Orders that are not Completed and are past their due date, across all orders. */
  overdueCount: number;
}

export interface ListOrdersResponse {
  data: OrderDto[];
  meta: ListOrdersMeta;
}

export interface UserDto {
  id: number;
  username: string;
  role: Role;
}

export interface LoginResponse {
  token: string;
  /** Seconds until the token expires. */
  expiresIn: number;
  user: UserDto;
}

export const API_ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'INVALID_STATUS_TRANSITION',
  'INTERNAL_ERROR',
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface FieldError {
  /** Dot path of the offending input, e.g. "quantity"; "body" for whole-request problems. */
  field: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: FieldError[];
  };
}

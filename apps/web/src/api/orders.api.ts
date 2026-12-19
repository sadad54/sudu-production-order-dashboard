import type {
  CreateOrderInput,
  ListOrdersQuery,
  ListOrdersResponse,
  OrderDto,
  OrderStatus,
} from '@sudu/shared';
import type { HttpClient } from './http';

export type OrdersApi = ReturnType<typeof createOrdersApi>;

export function createOrdersApi(http: HttpClient) {
  return {
    list: (query: Partial<ListOrdersQuery> = {}) =>
      http.get<ListOrdersResponse>('/api/orders', { ...query }),
    create: (input: CreateOrderInput) => http.post<OrderDto>('/api/orders', input),
    updateStatus: (id: number, status: OrderStatus) =>
      http.patch<OrderDto>(`/api/orders/${id}`, { status }),
  };
}

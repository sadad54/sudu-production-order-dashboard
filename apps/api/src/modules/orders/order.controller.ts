import type { Request, Response } from 'express';
import {
  createOrderBodySchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  updateOrderStatusBodySchema,
} from '@sudu/shared';
import { parseOrThrow } from '../../shared/http/parse-or-throw';
import type { OrderService } from './order.service';

/**
 * Translates HTTP to service calls and back. Each handler validates its input with a shared
 * schema and delegates; business rules live in OrderService, never here.
 */
export class OrderController {
  constructor(private readonly orders: OrderService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.orders.list(parseOrThrow(listOrdersQuerySchema, req.query)));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const order = await this.orders.create(parseOrThrow(createOrderBodySchema, req.body));
    res.status(201).location(`/api/orders/${order.id}`).json(order);
  };

  updateStatus = async (req: Request, res: Response): Promise<void> => {
    const { id } = parseOrThrow(orderIdParamSchema, req.params);
    const { status } = parseOrThrow(updateOrderStatusBodySchema, req.body);
    res.json(await this.orders.updateStatus(id, status));
  };
}

import {
  INITIAL_ORDER_STATUS,
  ORDER_STATUSES,
  STATUS_TRANSITIONS,
  allowedTransitions,
  canTransition,
  type OrderStatus,
} from '../../src';

describe('ORDER_STATUSES', () => {
  it('lists exactly the three supported statuses in workflow order', () => {
    expect(ORDER_STATUSES).toEqual(['Pending', 'In Progress', 'Completed']);
  });

  it('starts every new order as Pending', () => {
    expect(INITIAL_ORDER_STATUS).toBe('Pending');
  });

  it('has a transition entry for every status', () => {
    expect(Object.keys(STATUS_TRANSITIONS).sort()).toEqual([...ORDER_STATUSES].sort());
  });
});

describe('canTransition', () => {
  it.each<[OrderStatus, OrderStatus]>([
    ['Pending', 'In Progress'],
    ['In Progress', 'Pending'],
    ['In Progress', 'Completed'],
  ])('allows %s → %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it.each<[OrderStatus, OrderStatus]>([
    ['Pending', 'Completed'],
    ['Completed', 'Pending'],
    ['Completed', 'In Progress'],
  ])('rejects %s → %s', (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });

  it.each<OrderStatus>(['Pending', 'In Progress', 'Completed'])(
    'rejects a no-op change from %s to itself',
    (status) => {
      expect(canTransition(status, status)).toBe(false);
    },
  );
});

describe('allowedTransitions', () => {
  it('returns the next steps for Pending', () => {
    expect(allowedTransitions('Pending')).toEqual(['In Progress']);
  });

  it('returns both directions for In Progress', () => {
    expect(allowedTransitions('In Progress')).toEqual(['Pending', 'Completed']);
  });

  it('treats Completed as final', () => {
    expect(allowedTransitions('Completed')).toEqual([]);
  });
});

import {
  PRIORITY_WEIGHT_PERCENT,
  SIZE_BANDS,
  URGENCY_BANDS,
  calculatePriority,
  explainPriority,
  priorityLevel,
  sizePoints,
  urgencyPoints,
  weightedScore,
  type PriorityInput,
} from '../../src';

const TODAY = '2026-12-18';
const order = (overrides: Partial<PriorityInput>): PriorityInput => ({
  status: 'Pending',
  dueDate: '2026-12-28',
  quantity: 100,
  ...overrides,
});

describe('calculatePriority', () => {
  it.each([
    ['due tomorrow, 750 units', '2026-12-19', 750, 86, 'High'],
    ['3 days overdue, 5 units', '2026-12-15', 5, 73, 'High'],
    ['due in 10 days, 100 units', '2026-12-28', 100, 50, 'Medium'],
    ['due in 60 days, 2000 units', '2027-02-16', 2000, 37, 'Low'],
    ['due in 14 days, 1000 units', '2027-01-01', 1000, 65, 'Medium'],
  ] as const)('%s → %i %s', (_label, dueDate, quantity, score, level) => {
    expect(calculatePriority(order({ dueDate, quantity }), TODAY)).toEqual({ score, level });
  });

  it('gives in-progress orders a priority', () => {
    expect(calculatePriority(order({ status: 'In Progress' }), TODAY)).toEqual({
      score: 50,
      level: 'Medium',
    });
  });

  it('returns null for completed orders', () => {
    expect(calculatePriority(order({ status: 'Completed' }), TODAY)).toBeNull();
  });

  it('never leaves the 0–100 range', () => {
    const highest = calculatePriority(order({ dueDate: '2026-01-01', quantity: 1_000_000 }), TODAY);
    const lowest = calculatePriority(order({ dueDate: '2030-01-01', quantity: 1 }), TODAY);
    expect(highest?.score).toBe(100);
    expect(lowest?.score).toBe(10);
  });
});

describe('urgencyPoints (days until due)', () => {
  it.each([
    [-30, 100],
    [-1, 100],
    [0, 90],
    [2, 90],
    [3, 70],
    [7, 70],
    [8, 50],
    [14, 50],
    [15, 30],
    [30, 30],
    [31, 10],
    [365, 10],
  ])('%i days → %i points', (days, points) => {
    expect(urgencyPoints(days)).toBe(points);
  });
});

describe('sizePoints (quantity)', () => {
  it.each([
    [1, 10],
    [9, 10],
    [10, 25],
    [99, 25],
    [100, 50],
    [499, 50],
    [500, 75],
    [999, 75],
    [1000, 100],
    [1_000_000, 100],
  ])('%i units → %i points', (quantity, points) => {
    expect(sizePoints(quantity)).toBe(points);
  });
});

describe('weightedScore', () => {
  it('combines urgency and size with the 70/30 weights', () => {
    expect(weightedScore(90, 75)).toBe(86);
  });

  it('rounds exact halves up, where 0.7/0.3 floating-point maths would round down', () => {
    // 70% of 1 + 30% of 36 is exactly 11.5. With 0.7 and 0.3 as floats the sum is
    // 11.499999999999998, which rounds to 11. Integer percentages keep it exact.
    expect(weightedScore(1, 36)).toBe(12);
  });
});

describe('priorityLevel', () => {
  it.each([
    [100, 'High'],
    [70, 'High'],
    [69, 'Medium'],
    [40, 'Medium'],
    [39, 'Low'],
    [0, 'Low'],
  ] as const)('%i → %s', (score, level) => {
    expect(priorityLevel(score)).toBe(level);
  });
});

describe('explainPriority', () => {
  it('breaks the score into its parts for the "Why this priority?" view', () => {
    expect(explainPriority(order({ dueDate: '2026-12-19', quantity: 750 }), TODAY)).toEqual({
      daysUntilDue: 1,
      urgencyPoints: 90,
      sizePoints: 75,
      score: 86,
      level: 'High',
    });
  });

  it('returns null for completed orders', () => {
    expect(explainPriority(order({ status: 'Completed' }), TODAY)).toBeNull();
  });
});

describe('priority configuration', () => {
  it('weights add up to 100%', () => {
    expect(PRIORITY_WEIGHT_PERCENT.urgency + PRIORITY_WEIGHT_PERCENT.size).toBe(100);
  });

  it('ends each band table with a catch-all band', () => {
    expect(URGENCY_BANDS.at(-1)?.maxDaysUntilDue).toBe(Infinity);
    expect(SIZE_BANDS.at(-1)?.minQuantity).toBe(0);
  });
});

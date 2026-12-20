import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToasts } from '../../src/composables/useToasts';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  useToasts().clear();
  vi.useRealTimers();
});

describe('useToasts', () => {
  it('success messages disappear on their own after 5 seconds', () => {
    const toasts = useToasts();
    toasts.success('Order PO-00041 created');
    expect(toasts.toasts.value).toHaveLength(1);

    vi.advanceTimersByTime(5000);
    expect(toasts.toasts.value).toHaveLength(0);
  });

  it('error messages stay until dismissed, so nobody misses them', () => {
    const toasts = useToasts();
    toasts.error('Could not save');
    vi.advanceTimersByTime(60_000);
    expect(toasts.toasts.value).toHaveLength(1);

    toasts.dismiss(toasts.toasts.value[0]!.id);
    expect(toasts.toasts.value).toHaveLength(0);
  });

  it('every caller shares the same list (one region on the page shows them)', () => {
    useToasts().success('A');
    expect(useToasts().toasts.value.map((t) => t.message)).toEqual(['A']);
  });
});

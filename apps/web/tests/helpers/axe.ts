import axe from 'axe-core';
import { expect } from 'vitest';

/**
 * Fails the test on any axe-core accessibility violation inside `element`.
 * - color-contrast is off because jsdom does no layout or painting; contrast is checked by
 *   computed ratios for every token pair, and by Lighthouse in the browser.
 * - region (content outside landmarks) is off for single components; App.vue owns landmarks.
 */
export async function expectNoAxeViolations(element: Element): Promise<void> {
  const results = await axe.run(element, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

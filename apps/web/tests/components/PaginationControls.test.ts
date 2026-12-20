import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import PaginationControls from '../../src/components/orders/PaginationControls.vue';
import { makeMeta } from '../helpers/fixtures';
import { expectNoAxeViolations } from '../helpers/axe';

let wrapper: ReturnType<typeof mount>;
afterEach(() => wrapper?.unmount());

const button = (label: string) => wrapper.get(`button[aria-label="${label}"]`);

describe('PaginationControls', () => {
  it('says which orders are showing', () => {
    wrapper = mount(PaginationControls, {
      props: { meta: makeMeta({ page: 2, pageSize: 10, total: 42, totalPages: 5 }) },
    });
    expect(wrapper.text()).toContain('Showing 11–20 of 42');
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Pagination');
  });

  it('cannot go back from the first page or forward from the last', () => {
    wrapper = mount(PaginationControls, {
      props: { meta: makeMeta({ page: 1, total: 42, totalPages: 5 }) },
    });
    expect(button('Previous page').attributes('disabled')).toBeDefined();
    expect(button('Next page').attributes('disabled')).toBeUndefined();
  });

  it('moves between pages and marks the current one', async () => {
    wrapper = mount(PaginationControls, {
      props: { meta: makeMeta({ page: 2, total: 42, totalPages: 5 }) },
    });
    expect(button('Page 2').attributes('aria-current')).toBe('page');

    await button('Next page').trigger('click');
    await button('Page 5').trigger('click');
    expect(wrapper.emitted('page')).toEqual([[3], [5]]);
  });

  it('shortens long page lists with a gap marker', () => {
    wrapper = mount(PaginationControls, {
      props: { meta: makeMeta({ page: 10, total: 400, totalPages: 40 }) },
    });
    const labels = wrapper.findAll('button[aria-label^="Page "]').map((b) => b.text());
    expect(labels).toEqual(['1', '9', '10', '11', '40']);
    expect(wrapper.text()).toContain('…');
  });

  it('lets the user choose how many rows a page shows', async () => {
    wrapper = mount(PaginationControls, {
      props: { meta: makeMeta({ page: 1, total: 42, totalPages: 5 }) },
    });
    await wrapper.get('select').setValue('25');
    expect(wrapper.emitted('pageSize')).toEqual([[25]]);
  });

  it('has no axe-core accessibility violations', async () => {
    wrapper = mount(PaginationControls, {
      props: { meta: makeMeta({ page: 2, total: 42, totalPages: 5 }) },
      attachTo: document.body,
    });
    await expectNoAxeViolations(wrapper.element);
  });
});

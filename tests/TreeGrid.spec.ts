import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import TreeGrid from '../src/components/TreeGrid.vue';

describe('TreeGrid', () => {
  it('mounts', () => {
    const w = mount(TreeGrid);
    expect(w.exists()).toBe(true);
  });
});

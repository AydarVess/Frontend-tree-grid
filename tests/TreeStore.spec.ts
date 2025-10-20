import { describe, it, expect } from 'vitest';
import { TreeStore, type TreeNodeBase } from '../src/stores/TreeStore';

type Item = TreeNodeBase & { label: string };

const items: Item[] = [
  { id: 1, parent: null, label: 'A' },
  { id: 'x', parent: 1, label: 'B' },
  { id: 3, parent: 1, label: 'C' },
  { id: 4, parent: 'x', label: 'D' },
];

describe('TreeStore', () => {
  it('getAll returns stable list', () => {
    const s = new TreeStore(items);
    expect(s.getAll().map((i) => i.id)).toEqual([1, 'x', 3, 4]);
  });

  it('children and allChildren', () => {
    const s = new TreeStore(items);
    expect(
      s
        .getChildren(1)
        .map((i) => i.id)
        .sort()
    ).toEqual(['x', 3].sort());
    expect(
      s
        .getAllChildren(1)
        .map((i) => i.id)
        .sort()
    ).toEqual(['x', 3, 4].sort());
  });

  it('parents chain', () => {
    const s = new TreeStore(items);
    expect(s.getAllParents(4).map((i) => i.id)).toEqual([4, 'x', 1]);
  });

  it('add/update/remove', () => {
    const s = new TreeStore(items);
    s.addItem({ id: 5, parent: 3, label: 'E' });
    expect(s.getChildren(3).map((i) => i.id)).toContain(5);
    s.updateItem({ id: 5, parent: 'x', label: 'EE' });
    expect(s.getChildren('x').map((i) => i.id)).toContain(5);
    s.removeItem('x');
    expect(s.getItem('x')).toBeUndefined();
    expect(s.getItem(4)).toBeUndefined();
    expect(s.getItem(5)).toBeUndefined();
  });
});

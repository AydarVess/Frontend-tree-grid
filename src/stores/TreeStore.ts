export type Id = string | number;

export interface TreeNodeBase {
  id: Id;
  parent: Id | null;
  [key: string]: unknown;
}

export class TreeStore<T extends TreeNodeBase> {
  private nodeById: Map<Id, T> = new Map();
  private parentById: Map<Id, Id | null> = new Map();
  private childrenByParentId: Map<Id | null, Set<Id>> = new Map();

  private insertionOrderIds: Id[] = [];
  private activeIds: Set<Id> = new Set();

  constructor(items: readonly T[] = []) {
    for (const item of items) this.insertInternal(item);
  }

  private insertInternal(item: T) {
    const id = item.id;
    const parentId = item.parent ?? null;

    this.nodeById.set(id, item);
    this.parentById.set(id, parentId);

    let childBucket = this.childrenByParentId.get(parentId);
    if (!childBucket) {
      childBucket = new Set();
      this.childrenByParentId.set(parentId, childBucket);
    }
    childBucket.add(id);

    this.insertionOrderIds.push(id);
    this.activeIds.add(id);
  }

  getAll(): T[] {
    const result: T[] = [];
    for (const id of this.insertionOrderIds) {
      if (this.activeIds.has(id)) {
        const node = this.nodeById.get(id);
        if (node) result.push(node);
      }
    }
    return result;
  }

  getItem(id: Id): T | undefined {
    return this.nodeById.get(id);
  }

  getChildren(id: Id): T[] {
    const childBucket = this.childrenByParentId.get(id);
    if (!childBucket || childBucket.size === 0) return [];

    const result: T[] = new Array(childBucket.size);
    let i = 0;
    for (const childId of childBucket) {
      const node = this.nodeById.get(childId);
      if (node) result[i++] = node;
    }
    if (i !== result.length) result.length = i;
    return result;
  }

  getAllChildren(id: Id): T[] {
    const result: T[] = [];
    const stack: Id[] = [];
    const visited = new Set<Id>();

    const pushChildren = (nodeId: Id) => {
      const childBucket = this.childrenByParentId.get(nodeId);
      if (!childBucket) return;
      for (const childId of childBucket) stack.push(childId);
    };

    pushChildren(id);

    while (stack.length) {
      const currentId = stack.pop()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);

      const node = this.nodeById.get(currentId);
      if (node) result.push(node);

      pushChildren(currentId);
    }

    return result;
  }

  getAllParents(id: Id): T[] {
    const result: T[] = [];
    let currentId: Id | null | undefined = id;
    const visited = new Set<Id>();

    while (currentId != null) {
      if (visited.has(currentId)) break;
      visited.add(currentId);

      const node = this.nodeById.get(currentId);
      if (!node) break;

      result.push(node);
      currentId = this.parentById.get(currentId) ?? node.parent ?? null;
    }

    return result;
  }

  addItem(item: T): void {
    const id = item.id;

    if (this.nodeById.has(id) && this.activeIds.has(id)) {
      throw new Error(`Item with id "${String(id)}" already exists`);
    }

    if (this.nodeById.has(id) && !this.activeIds.has(id)) {
      this.nodeById.set(id, item);
      const parentId = item.parent ?? null;
      this.parentById.set(id, parentId);

      let childBucket = this.childrenByParentId.get(parentId);
      if (!childBucket) {
        childBucket = new Set();
        this.childrenByParentId.set(parentId, childBucket);
      }
      childBucket.add(id);

      this.activeIds.add(id);
      return;
    }

    this.insertInternal(item);
  }

  removeItem(id: Id): void {
    if (!this.activeIds.has(id)) return;

    const idsToDelete: Id[] = [id];
    const stack: Id[] = [id];

    while (stack.length) {
      const currentId = stack.pop()!;
      const childBucket = this.childrenByParentId.get(currentId);
      if (!childBucket) continue;

      for (const childId of childBucket) {
        if (this.activeIds.has(childId)) {
          idsToDelete.push(childId);
          stack.push(childId);
        }
      }
    }

    for (const delId of idsToDelete) {
      this.activeIds.delete(delId);

      const parentId = this.parentById.get(delId) ?? null;
      const parentBucket = this.childrenByParentId.get(parentId);
      if (parentBucket) parentBucket.delete(delId);

      this.nodeById.delete(delId);
      this.parentById.delete(delId);
      this.childrenByParentId.delete(delId);
    }
  }

  updateItem(patch: Partial<T> & Pick<T, 'id'>): void {
    const id = patch.id;
    const existing = this.nodeById.get(id);
    if (!existing || !this.activeIds.has(id)) {
      throw new Error(`Cannot update: item with id "${String(id)}" not found`);
    }

    const updated = { ...existing, ...patch } as T;
    const oldParentId = this.parentById.get(id) ?? existing.parent ?? null;
    const newParentId = updated.parent ?? null;

    if (oldParentId !== newParentId) {
      const oldBucket = this.childrenByParentId.get(oldParentId);
      if (oldBucket) oldBucket.delete(id);

      let newBucket = this.childrenByParentId.get(newParentId);
      if (!newBucket) {
        newBucket = new Set();
        this.childrenByParentId.set(newParentId, newBucket);
      }
      newBucket.add(id);

      this.parentById.set(id, newParentId);
    }

    this.nodeById.set(id, updated);
  }

  getDataPath(id: Id, labelPicker: (node: T) => string = (node) => String(node.id)): string[] {
    const parentChain = this.getAllParents(id).reverse(); // от корня к листу
    const dataPath: string[] = [];
    for (const node of parentChain) {
      try {
        dataPath.push(labelPicker(node));
      } catch {
        dataPath.push(String(node.id));
      }
    }
    return dataPath;
  }

  getRoots(): T[] {
    return this.getChildren(null as unknown as Id);
  }

  reset(items: readonly T[] = []) {
    this.nodeById.clear();
    this.parentById.clear();
    this.childrenByParentId.clear();
    this.insertionOrderIds.length = 0;
    this.activeIds.clear();

    for (const item of items) {
      this.insertInternal(item as T);
    }
  }
}

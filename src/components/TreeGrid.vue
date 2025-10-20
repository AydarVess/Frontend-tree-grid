<template>
  <div class="wrapper">
    <div class="toolbar">
      <button @click="resetData">Сброс</button>
      <button @click="addRandom">Добавить</button>
    </div>

    <ag-grid-vue
      class="ag-theme-alpine grid"
      :rowData="rowData"
      :columnDefs="columnDefs"
      :autoGroupColumnDef="autoGroupColumnDef"
      :treeData="true"
      :getDataPath="getDataPath"
      :getRowId="getRowId"
      :deltaRowDataMode="true"
      :rememberGroupStateWhenNewData="true"
      :animateRows="true"
      :rowSelection="'single'"
      @grid-ready="onGridReady"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { AgGridVue } from 'ag-grid-vue3';
import type {
  ColDef,
  GetDataPath,
  GridReadyEvent,
  ICellRendererParams,
  GetRowIdParams,
  GridApi,
} from 'ag-grid-community';
import { TreeStore, type Id } from '../stores/TreeStore';
import type { Item } from './types';

const initial: Item[] = [
  { id: 1, parent: null, label: 'Айтем 1' },
  { id: '91064cee', parent: 1, label: 'Айтем 2' },
  { id: 3, parent: 1, label: 'Айтем 3' },
  { id: 4, parent: '91064cee', label: 'Айтем 4' },
  { id: 5, parent: '91064cee', label: 'Айтем 5' },
  { id: 6, parent: '91064cee', label: 'Айтем 6' },
  { id: 7, parent: 4, label: 'Айтем 7' },
  { id: 8, parent: 4, label: 'Айтем 8' },
];

const getRowId = (params: GetRowIdParams<Item>) => String(params.data.id);

const store = new TreeStore<Item>(initial);
const rowData = ref<Item[]>(store.getAll());

const getDataPath: GetDataPath = (data: Item) =>
  store.getDataPath(data.id, (node) => String(node.label));

const columnDefs = ref<ColDef<Item>[]>([
  {
    headerName: '№ п/п',
    width: 90,
    valueGetter: (params) => (params.node?.rowIndex ?? 0) + 1,
    cellClass: 'text-center',
    sortable: false,
    suppressMenu: true,
  },
  {
    headerName: 'Категория',
    valueGetter: (params) => {
      const currentItem = params.data!;
      const hasChildren = store.getChildren(currentItem.id).length > 0;
      return hasChildren ? 'Группа' : 'Элемент';
    },
    width: 140,
  },
  { headerName: 'ID', field: 'id', width: 120 },
  { headerName: 'Label', field: 'label', flex: 1 },
  {
    headerName: 'Действия',
    width: 400,
    cellRenderer: (params: ICellRendererParams<Item, unknown>): HTMLElement => {
      const container = document.createElement('div');
      container.style.display = 'flex';
      container.style.gap = '8px';

      const createButton = (text: string, onClick: () => void) => {
        const button = document.createElement('button');
        button.textContent = text;
        button.addEventListener('click', onClick);

        return button;
      };

      const currentItem = params.data;
      if (!currentItem) return container;

      container.appendChild(createButton('Добавить дочерний', () => addChild(currentItem.id)));
      container.appendChild(createButton('Редактировать', () => rename(currentItem.id)));
      container.appendChild(createButton('Удалить', () => remove(currentItem.id)));

      return container;
    },
  },
]);

const autoGroupColumnDef = ref<ColDef<Item>>({
  headerName: 'Название',
  cellRendererParams: { suppressCount: true },
  valueGetter: (params) => params.data?.label ?? '',
  flex: 1,
});

const gridApi = ref<GridApi<Item>>();

function onGridReady(event: GridReadyEvent) {
  gridApi.value = event.api;
}

function refresh(): void {
  rowData.value = [...store.getAll()];
}

function resetData(): void {
  store.reset(initial);
  refresh();
}

function addRandom(): void {
  const id: Id = Math.random().toString(36).slice(2, 10);
  const roots = store.getRoots();
  const parentId = roots[0]?.id ?? null;
  store.addItem({ id, parent: null, label: `Новый ${id}` });
  refresh();
}

function addChild(parentId: Id): void {
  const id: Id = Math.random().toString(36).slice(2, 8);
  const newItem = { id, parent: parentId, label: `Child ${id}` };
  store.addItem(newItem);
  gridApi.value?.applyTransaction({ add: [newItem] });
}

function rename(id: Id): void {
  const currentItem = store.getItem(id);
  if (!currentItem) return;
  const nextLabel = prompt('Новое имя', String(currentItem.label));
  if (nextLabel && nextLabel !== currentItem.label) {
    const updated = { ...currentItem, label: nextLabel };
    store.updateItem({ id, label: nextLabel });
    gridApi.value?.applyTransaction({ update: [updated] });
  }
}

function remove(id: Id): void {
  const toRemove = [store.getItem(id)!, ...store.getAllChildren(id)].filter(Boolean);
  store.removeItem(id);
  gridApi.value?.applyTransaction({ remove: toRemove });
}
</script>

<style scoped>
.wrapper {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.toolbar {
  display: flex;
  gap: 8px;
}
.grid {
  width: 100%;
  height: 70vh;
}
.text-center {
  text-align: center;
}
button {
  padding: 4px 8px;
}
</style>

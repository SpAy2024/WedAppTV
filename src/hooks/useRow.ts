import { useSyncExternalStore } from 'react';
import { rowStore, type RowState } from '../store/rowStore';

export function useRow(id: string): RowState {
  return useSyncExternalStore(rowStore.subscribe, () => rowStore.get(id));
}

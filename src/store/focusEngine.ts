/**
 * Sistema central de enfoque. No depende de React ni del DOM.
 *
 * Cada "scope" (contenido de una pantalla, menú o diálogo) es una lista vertical
 * de filas y cada fila tiene N elementos horizontales. La posición se guarda por
 * scope y por fila, así se recuerda al volver. Las filas declaran cuántos
 * elementos tienen, por lo que el carrusel puede dibujar solo una parte.
 */
export type Direction = 'left' | 'right' | 'up' | 'down';

export const SIDEBAR_SCOPE = 'sidebar';

export interface FocusRow {
  scope: string;
  id: string;
  order: number;
  count: number;
  /** Filas del mismo grupo (rejilla, teclado) conservan la columna al subir y bajar. */
  group?: string;
  onSelect: (col: number) => void;
}

export interface FocusPosition {
  scope: string;
  rowId: string;
  col: number;
}

interface ScopeMemory {
  rowId: string | null;
  cols: Map<string, number>;
}

export class FocusEngine {
  private rows = new Map<string, Map<string, FocusRow>>();
  private memory = new Map<string, ScopeMemory>();
  private listeners = new Set<() => void>();
  private view = 'content:home';
  private sidebarOpen = false;
  private dialogs: string[] = [];

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  registerRow(row: FocusRow): () => void {
    let scopeRows = this.rows.get(row.scope);
    if (!scopeRows) {
      scopeRows = new Map();
      this.rows.set(row.scope, scopeRows);
    }
    scopeRows.set(row.id, row);
    this.emit();
    return () => {
      const current = this.rows.get(row.scope);
      if (current?.get(row.id) !== row) return;
      current.delete(row.id);
      this.emit();
    };
  }

  get activeScope(): string {
    if (this.dialogs.length) return this.dialogs[this.dialogs.length - 1];
    return this.sidebarOpen ? SIDEBAR_SCOPE : this.view;
  }

  isSidebarOpen = (): boolean => this.sidebarOpen;
  hasDialog = (): boolean => this.dialogs.length > 0;

  setView(scope: string): void {
    this.view = scope;
    this.sidebarOpen = false;
    this.emit();
  }

  openSidebar(selectedRowId: string): void {
    this.sidebarOpen = true;
    this.memoryFor(SIDEBAR_SCOPE).rowId = selectedRowId;
    this.emit();
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
    this.emit();
  }

  pushDialog(scope: string): () => void {
    this.dialogs.push(scope);
    this.emit();
    return () => {
      this.dialogs = this.dialogs.filter((d) => d !== scope);
      this.memory.delete(scope);
      this.emit();
    };
  }

  /** Posición efectiva dentro de un scope, aunque no sea el activo. */
  positionIn(scope: string): FocusPosition | null {
    const rows = this.sortedRows(scope);
    if (!rows.length) return null;
    const mem = this.memoryFor(scope);
    // Si la fila recordada aún no existe (carga asíncrona) no se borra la memoria.
    const row = rows.find((r) => r.id === mem.rowId) ?? rows[0];
    return { scope, rowId: row.id, col: this.colOf(scope, row.id, row.count) };
  }

  current(): FocusPosition | null {
    return this.positionIn(this.activeScope);
  }

  colOf(scope: string, rowId: string, count?: number): number {
    const total = count ?? this.rows.get(scope)?.get(rowId)?.count ?? 0;
    const saved = this.memoryFor(scope).cols.get(rowId) ?? 0;
    return Math.max(0, Math.min(saved, total - 1));
  }

  isFocused(scope: string, rowId: string, col: number): boolean {
    if (scope !== this.activeScope) return false;
    const pos = this.positionIn(scope);
    return !!pos && pos.rowId === rowId && pos.col === col;
  }

  focus(scope: string, rowId: string, col: number): void {
    if (scope !== this.activeScope) return;
    this.save(scope, rowId, col);
  }

  /** Define la posición inicial de un scope antes de que esté activo. */
  remember(scope: string, rowId: string, col = 0): void {
    this.save(scope, rowId, col);
  }

  /** Olvida todas las posiciones (cambio de perfil o de cuenta). */
  resetMemory(): void {
    this.memory.clear();
    this.sidebarOpen = false;
    this.emit();
  }

  /** Olvida un scope que ya no existe (pantalla cerrada). */
  forget(scope: string): void {
    this.memory.delete(scope);
    this.rows.delete(scope);
  }

  /** Devuelve false si el foco ya está en el borde en esa dirección. */
  move(direction: Direction): boolean {
    const pos = this.current();
    if (!pos) return false;
    const rows = this.sortedRows(pos.scope);
    const index = rows.findIndex((r) => r.id === pos.rowId);

    if (direction === 'left' || direction === 'right') {
      const next = pos.col + (direction === 'left' ? -1 : 1);
      if (next < 0 || next >= rows[index].count) return false;
      this.save(pos.scope, pos.rowId, next);
      return true;
    }

    const target = rows[index + (direction === 'up' ? -1 : 1)];
    if (!target) return false;
    const group = rows[index].group;
    const col =
      group && group === target.group
        ? Math.min(pos.col, target.count - 1)
        : this.colOf(pos.scope, target.id, target.count);
    this.save(pos.scope, target.id, col);
    return true;
  }

  select(): void {
    const pos = this.current();
    if (pos) this.rows.get(pos.scope)?.get(pos.rowId)?.onSelect(pos.col);
  }

  private save(scope: string, rowId: string, col: number): void {
    const mem = this.memoryFor(scope);
    mem.rowId = rowId;
    mem.cols.set(rowId, col);
    this.emit();
  }

  private sortedRows(scope: string): FocusRow[] {
    return Array.from(this.rows.get(scope)?.values() ?? [])
      .filter((r) => r.count > 0)
      .sort((a, b) => a.order - b.order);
  }

  private memoryFor(scope: string): ScopeMemory {
    let mem = this.memory.get(scope);
    if (!mem) {
      mem = { rowId: null, cols: new Map() };
      this.memory.set(scope, mem);
    }
    return mem;
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}

export const focusEngine = new FocusEngine();

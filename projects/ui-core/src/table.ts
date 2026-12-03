export type SortDirection = 'asc' | 'desc';

export interface TableSort {
    field: string;
    direction: SortDirection;
}

export interface TableColumn<T> {
    label: string;
    field?: keyof T & string;
    format?: (value: unknown, row: T) => string;
    render?: (row: T) => Node | string | null;
    sortable?: boolean;
    align?: 'start' | 'center' | 'end';
    width?: string;
    classes?: string;
    click?: (row: T, event: MouseEvent) => void;
}

export interface TableLabels {
    /** Text, or a function that builds the empty state (why it is empty and the action: create, clear the filter). */
    empty: string | (() => Node);
    loading: string;
    missing: string;
}

export interface TableOptions<T> {
    columns: TableColumn<T>[];
    rows?: T[];
    sort?: TableSort | null;
    loading?: boolean;
    onSort?: (sort: TableSort | null) => void;
    labels?: Partial<TableLabels>;
}

export interface TableState<T> {
    rows?: T[];
    loading?: boolean;
    sort?: TableSort | null;
}

export interface TableHandle<T> {
    update(state: TableState<T>): void;
    destroy(): void;
}

interface FocusedControl {
    row: number;
    cell: number;
    name: string;
}

function accessibleName(element: Element): string {
    return element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '';
}

const DEFAULT_LABELS: TableLabels = { empty: 'No data', loading: 'Loading…', missing: '—' };

const ARIA_SORT: Record<SortDirection, 'ascending' | 'descending'> = { asc: 'ascending', desc: 'descending' };

/**
 * Renders the header and body of a `<table>` from column definitions. Cell content is text,
 * or a `Node` built by `render`: never markup from a string.
 * Only its own `thead` and `tbody` are touched; other `thead`, `tbody` or `tfoot` of the table stay as they are.
 * Sorting does not reorder rows: a click on a sortable header calls `onSort` and the caller loads the rows again.
 */
export function createTable<T>(table: HTMLTableElement, options: TableOptions<T>): TableHandle<T> {
    const columns = options.columns;
    const labels: TableLabels = { ...DEFAULT_LABELS };
    for (const [key, value] of Object.entries(options.labels ?? {}) as [keyof TableLabels, string | undefined][]) {
        if (value !== undefined) {
            labels[key] = value;
        }
    }
    const rowOf = new WeakMap<HTMLTableRowElement, T>();
    let rows = options.rows ?? [];
    let loading = options.loading ?? false;
    let sort = options.sort ?? null;
    let ownTabIndex = false;
    let destroyed = false;

    const head = document.createElement('thead');
    const body = document.createElement('tbody');
    head.className = 'am-table-head';
    body.className = 'am-table-body';
    head.append(headerRow());
    table.insertBefore(head, firstSection());
    table.insertBefore(body, firstSection(head));
    table.classList.add('am-table');

    // ---------- header ----------

    function firstSection(after?: Element): ChildNode | null {
        const children = [...table.children];
        const from = after ? children.indexOf(after) + 1 : 0;
        return children.slice(from).find(child => (after ? child.localName !== 'thead' : child.localName !== 'caption' && child.localName !== 'colgroup')) ?? null;
    }

    function headerRow(): HTMLTableRowElement {
        const tr = document.createElement('tr');
        for (const column of columns) {
            const th = document.createElement('th');
            th.scope = 'col';
            decorate(th, column);
            if (column.width) {
                th.style.inlineSize = column.width;
            }
            if (column.sortable && column.field) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'am-table-sort';
                button.dataset['amField'] = column.field;
                button.textContent = column.label;
                th.append(button);
            } else {
                th.textContent = column.label;
            }
            tr.append(th);
        }
        return tr;
    }

    function paintSort(): void {
        head.querySelectorAll<HTMLButtonElement>('.am-table-sort').forEach(button => {
            const th = button.parentElement;
            if (!th) {
                return;
            }
            if (sort && sort.field === button.dataset['amField']) {
                th.setAttribute('aria-sort', ARIA_SORT[sort.direction]);
            } else {
                th.removeAttribute('aria-sort');
            }
        });
    }

    function nextSort(field: string): TableSort | null {
        if (!sort || sort.field !== field) {
            return { field, direction: 'asc' };
        }
        return sort.direction === 'asc' ? { field, direction: 'desc' } : null;
    }

    const onHeadClick = (event: MouseEvent): void => {
        const button = (event.target as Element).closest<HTMLButtonElement>('.am-table-sort');
        if (!button || !head.contains(button)) {
            return;
        }
        const field = button.dataset['amField'];
        if (!field) {
            return;
        }
        sort = nextSort(field);
        paintSort();
        options.onSort?.(sort);
    };

    // ---------- body ----------

    function paintBusy(): void {
        if (loading) {
            table.setAttribute('aria-busy', 'true');
        } else {
            table.removeAttribute('aria-busy');
        }
    }

    function paintBody(): void {
        paintBusy();
        const focused = focusedControl();
        if (rows.length === 0) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.className = 'am-table-empty';
            td.colSpan = columns.length;
            if (loading) {
                td.setAttribute('data-am-loading', '');
                td.textContent = labels.loading;
            } else if (typeof labels.empty === 'string') {
                td.textContent = labels.empty;
            } else {
                td.append(labels.empty());
            }
            tr.append(td);
            body.replaceChildren(tr);
        } else {
            body.replaceChildren(...rows.map(bodyRow));
        }
        restoreFocus(focused);
    }

    function focusedControl(): FocusedControl | null {
        const active = document.activeElement;
        const td = active instanceof HTMLElement && body.contains(active) ? active.closest('td') : null;
        if (!active || !td || !(td.parentElement instanceof HTMLTableRowElement)) {
            return null;
        }
        return { row: td.parentElement.sectionRowIndex, cell: td.cellIndex, name: accessibleName(active) };
    }

    function restoreFocus(focused: FocusedControl | null): void {
        if (!focused) {
            return;
        }
        const cell = body.rows[focused.row]?.cells[focused.cell];
        const controls = cell ? [...cell.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea')] : [];
        const same = controls.find(control => accessibleName(control) === focused.name);
        if (same) {
            same.focus();
            return;
        }
        if (!table.hasAttribute('tabindex')) {
            table.tabIndex = -1;
            ownTabIndex = true;
        }
        table.focus();
    }

    function bodyRow(row: T): HTMLTableRowElement {
        const tr = document.createElement('tr');
        rowOf.set(tr, row);
        for (const column of columns) {
            const td = document.createElement('td');
            td.dataset['label'] = column.label;
            decorate(td, column);
            const value = content(row, column);
            if (value !== '') {
                td.append(value);
            }
            tr.append(td);
        }
        return tr;
    }

    function content(row: T, column: TableColumn<T>): Node | string {
        if (column.render) {
            return column.render(row) ?? '';
        }
        const value = column.field ? row[column.field] : undefined;
        if (column.format) {
            return column.format(value, row);
        }
        return value === null || value === undefined || value === '' ? labels.missing : String(value);
    }

    const onBodyClick = (event: MouseEvent): void => {
        const control = (event.target as Element).closest('button, a');
        if (!control || control.closest('table') !== table) {
            return;
        }
        const td = control.closest('td');
        const tr = td?.parentElement as HTMLTableRowElement | null | undefined;
        if (!td || !tr || tr.parentElement !== body) {
            return;
        }
        const column = columns[td.cellIndex];
        const row = rowOf.get(tr);
        if (column?.click && row !== undefined) {
            column.click(row, event);
        }
    };

    // ---------- shared ----------

    function decorate(cell: HTMLTableCellElement, column: TableColumn<T>): void {
        if (column.align) {
            cell.dataset['amAlign'] = column.align;
        }
        if (column.classes) {
            cell.classList.add(...column.classes.split(/\s+/).filter(Boolean));
        }
    }

    head.addEventListener('click', onHeadClick);
    body.addEventListener('click', onBodyClick);
    paintSort();
    paintBody();

    return {
        update(state: TableState<T>): void {
            if (destroyed) {
                return;
            }
            if (state.sort !== undefined) {
                sort = state.sort;
                paintSort();
            }
            loading = state.loading ?? loading;
            if (state.rows !== undefined || (state.loading !== undefined && rows.length === 0)) {
                rows = state.rows ?? rows;
                paintBody();
            } else if (state.loading !== undefined) {
                paintBusy();
            }
        },
        destroy(): void {
            destroyed = true;
            head.removeEventListener('click', onHeadClick);
            body.removeEventListener('click', onBodyClick);
            head.remove();
            body.remove();
            table.classList.remove('am-table');
            table.removeAttribute('aria-busy');
            if (ownTabIndex) {
                table.removeAttribute('tabindex');
            }
        },
    };
}

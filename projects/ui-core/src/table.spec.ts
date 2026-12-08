import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTable, type TableColumn, type TableHandle } from './table';

interface Plant {
    id: number;
    name: string;
    water: number | null;
}

const PLANTS: Plant[] = [
    { id: 1, name: 'Jiboia', water: 7 },
    { id: 2, name: '<b>Costela</b>', water: null },
];

let table: HTMLTableElement;
let handle: TableHandle<Plant> | undefined;

function cells(): string[][] {
    return [...table.querySelectorAll('.am-table-body tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.textContent ?? ''));
}

function sortButton(label: string): HTMLButtonElement {
    return [...table.querySelectorAll<HTMLButtonElement>('.am-table-sort')].find(b => b.textContent === label)!;
}

beforeEach(() => {
    table = document.createElement('table');
    document.body.append(table);
});

afterEach(() => {
    handle?.destroy();
    handle = undefined;
    table.remove();
});

describe('createTable', () => {

    it('renders headers and cells as text, with the label for card mode', () => {
        handle = createTable(table, {
            columns: [{ label: 'Nome', field: 'name' }, { label: 'Rega', field: 'water', format: v => (v === null ? 'sem' : `${v} dias`) }],
            rows: PLANTS,
        });
        expect([...table.querySelectorAll('th')].map(th => th.textContent)).toEqual(['Nome', 'Rega']);
        expect(table.querySelector('th')!.scope).toBe('col');
        expect(cells()).toEqual([['Jiboia', '7 dias'], ['<b>Costela</b>', 'sem']]);
        expect(table.querySelector('b')).toBeNull();
        expect(table.querySelector('.am-table-body td')!.dataset['label']).toBe('Nome');
    });

    it('shows the missing label for empty values and accepts a Node from render', () => {
        handle = createTable(table, {
            columns: [
                { label: 'Rega', field: 'water' },
                { label: 'Ação', render: row => Object.assign(document.createElement('button'), { textContent: `Editar ${row.id}` }) },
            ],
            rows: PLANTS,
            labels: { missing: '---' },
        });
        expect(cells()).toEqual([['7', 'Editar 1'], ['---', 'Editar 2']]);
        expect(table.querySelectorAll('.am-table-body button')).toHaveLength(2);
        handle.update({ rows: [PLANTS[0]] });
        handle.destroy();
        handle = createTable(table, { columns: [{ label: 'Selo', render: () => null }], rows: PLANTS });
        expect(table.querySelector('.am-table-body td')!.childNodes).toHaveLength(0);
    });

    it('empty and loading states span all columns', () => {
        handle = createTable(table, { columns: [{ label: 'A' }, { label: 'B' }], loading: true, labels: { empty: 'Nada', loading: 'Carregando' } });
        const td = table.querySelector<HTMLTableCellElement>('.am-table-empty')!;
        expect(td.colSpan).toBe(2);
        expect(td.textContent).toBe('Carregando');
        expect(td.hasAttribute('data-am-loading')).toBe(true);
        expect(table.getAttribute('aria-busy')).toBe('true');
        handle.update({ loading: false });
        expect(table.querySelector('.am-table-empty')!.textContent).toBe('Nada');
        expect(table.querySelector('.am-table-empty')!.hasAttribute('data-am-loading')).toBe(false);
        expect(table.hasAttribute('aria-busy')).toBe(false);
    });

    it('empty state built by a function: text and action', () => {
        const create = vi.fn();
        handle = createTable(table, {
            columns: [{ label: 'A' }],
            labels: {
                empty: () => {
                    const block = document.createElement('div');
                    const button = document.createElement('button');
                    button.textContent = 'Criar o primeiro';
                    button.addEventListener('click', create);
                    block.append('Nenhum cliente ainda. ', button);
                    return block;
                },
            },
        });
        const button = table.querySelector<HTMLButtonElement>('.am-table-empty button')!;
        expect(table.querySelector('.am-table-empty')!.textContent).toBe('Nenhum cliente ainda. Criar o primeiro');
        button.click();
        expect(create).toHaveBeenCalledOnce();
        handle.update({ loading: true });
        expect(table.querySelector('.am-table-empty')!.textContent).toBe('Loading…');
    });

    it('update keeps the rows while loading and replaces them after', () => {
        handle = createTable(table, { columns: [{ label: 'Nome', field: 'name' }], rows: PLANTS });
        handle.update({ loading: true });
        expect(cells()).toHaveLength(2);
        expect(table.getAttribute('aria-busy')).toBe('true');
        handle.update({ rows: [PLANTS[0]], loading: false });
        expect(cells()).toEqual([['Jiboia']]);
    });

    it('sort cycles ascending, descending, none, calls onSort and never reorders', () => {
        const onSort = vi.fn();
        handle = createTable(table, { columns: [{ label: 'Nome', field: 'name', sortable: true }, { label: 'Rega', field: 'water', sortable: true }], rows: PLANTS, onSort });
        const th = sortButton('Nome').parentElement!;
        expect(th.hasAttribute('aria-sort')).toBe(false);

        sortButton('Nome').click();
        expect(onSort).toHaveBeenLastCalledWith({ field: 'name', direction: 'asc' });
        expect(th.getAttribute('aria-sort')).toBe('ascending');
        sortButton('Nome').click();
        expect(onSort).toHaveBeenLastCalledWith({ field: 'name', direction: 'desc' });
        expect(th.getAttribute('aria-sort')).toBe('descending');
        sortButton('Nome').click();
        expect(onSort).toHaveBeenLastCalledWith(null);
        expect(th.hasAttribute('aria-sort')).toBe(false);

        sortButton('Nome').click();
        sortButton('Rega').click();
        expect(onSort).toHaveBeenLastCalledWith({ field: 'water', direction: 'asc' });
        expect(th.hasAttribute('aria-sort')).toBe(false);
        expect(cells().map(r => r[0])).toEqual(['Jiboia', '<b>Costela</b>']);
    });

    it('update sets the sort without rebuilding the header, so focus stays', () => {
        handle = createTable(table, { columns: [{ label: 'Nome', field: 'name', sortable: true }], sort: { field: 'name', direction: 'desc' } });
        const button = sortButton('Nome');
        expect(button.parentElement!.getAttribute('aria-sort')).toBe('descending');
        button.focus();
        handle.update({ sort: { field: 'name', direction: 'asc' }, rows: PLANTS });
        expect(document.activeElement).toBe(button);
        expect(button.parentElement!.getAttribute('aria-sort')).toBe('ascending');
    });

    it('column click fires only from a button or link in the cell, with the row', () => {
        const click = vi.fn();
        const columns: TableColumn<Plant>[] = [
            { label: 'Nome', field: 'name', click },
            { label: 'Ação', render: () => Object.assign(document.createElement('button'), { textContent: 'Editar' }), click },
        ];
        handle = createTable(table, { columns, rows: PLANTS });
        const second = table.querySelectorAll('.am-table-body tr')[1];
        (second.querySelector('td') as HTMLElement).click();
        expect(click).not.toHaveBeenCalled();
        second.querySelector('button')!.click();
        expect(click).toHaveBeenCalledTimes(1);
        expect(click.mock.calls[0][0]).toBe(PLANTS[1]);
    });

    it('leaves the table own sections and restores it on destroy', () => {
        const caption = table.createCaption();
        const tfoot = table.createTFoot();
        handle = createTable(table, { columns: [{ label: 'Nome', field: 'name', align: 'end', width: '10rem', classes: 'text-nowrap  x' }], rows: PLANTS });
        expect([...table.children].map(c => c.localName)).toEqual(['caption', 'thead', 'tbody', 'tfoot']);
        const th = table.querySelector('th')!;
        expect(th.dataset['amAlign']).toBe('end');
        expect(th.style.inlineSize).toBe('10rem');
        expect([...th.classList]).toEqual(['text-nowrap', 'x']);
        handle.destroy();
        handle = undefined;
        expect([...table.children]).toEqual([caption, tfoot]);
        expect(table.classList.contains('am-table')).toBe(false);
    });

    it('loading with rows keeps the row nodes, so focus and input state stay', () => {
        handle = createTable(table, { columns: [{ label: 'Ação', render: () => Object.assign(document.createElement('button'), { textContent: 'Apagar' }) }], rows: PLANTS });
        const button = table.querySelector<HTMLButtonElement>('.am-table-body button')!;
        button.focus();
        handle.update({ loading: true });
        expect(document.activeElement).toBe(button);
        expect(table.getAttribute('aria-busy')).toBe('true');
    });

    it('new rows keep focus on the same control of the same row and cell', () => {
        const action = (label: string) => () => Object.assign(document.createElement('button'), { textContent: label });
        handle = createTable(table, { columns: [{ label: 'Editar', render: action('Editar') }, { label: 'Apagar', render: action('Apagar') }], rows: PLANTS });
        table.querySelectorAll<HTMLButtonElement>('.am-table-body tr')[1].querySelectorAll('button')[1].focus();
        handle.update({ rows: [...PLANTS] });
        const focused = document.activeElement as HTMLButtonElement;
        expect(focused.textContent).toBe('Apagar');
        expect((focused.closest('tr') as HTMLTableRowElement).sectionRowIndex).toBe(1);
    });

    it('focus goes to the table when the focused row is gone, and destroy removes the tabindex it added', () => {
        handle = createTable(table, { columns: [{ label: 'Ação', render: () => Object.assign(document.createElement('button'), { textContent: 'Apagar' }) }], rows: PLANTS });
        table.querySelectorAll<HTMLButtonElement>('.am-table-body button')[1].focus();
        handle.update({ rows: [PLANTS[0]] });
        expect(document.activeElement).toBe(table);
        expect(table.getAttribute('tabindex')).toBe('-1');
        handle.destroy();
        handle = undefined;
        expect(table.hasAttribute('tabindex')).toBe(false);
    });

    it('focus outside the table is left alone', () => {
        const outside = document.body.appendChild(document.createElement('button'));
        handle = createTable(table, { columns: [{ label: 'Nome', field: 'name' }], rows: PLANTS });
        outside.focus();
        handle.update({ rows: [] });
        expect(document.activeElement).toBe(outside);
        outside.remove();
    });

    it('update after destroy does nothing', () => {
        handle = createTable(table, { columns: [{ label: 'Nome', field: 'name' }], rows: PLANTS });
        handle.destroy();
        handle.update({ loading: true, rows: PLANTS });
        handle = undefined;
        expect(table.hasAttribute('aria-busy')).toBe(false);
        expect(table.children).toHaveLength(0);
    });

    it('a control of a nested table does not fire the outer column click', () => {
        const click = vi.fn();
        handle = createTable(table, {
            columns: [{
                label: 'Detalhe',
                click,
                render: () => {
                    const inner = document.createElement('table');
                    createTable(inner, { columns: [{ label: 'X', field: 'name', sortable: true }], rows: PLANTS });
                    return inner;
                },
            }],
            rows: PLANTS,
        });
        table.querySelector<HTMLButtonElement>('.am-table-body .am-table-sort')!.click();
        expect(click).not.toHaveBeenCalled();
    });

    it('width only on the header cell; undefined labels keep the defaults', () => {
        handle = createTable(table, { columns: [{ label: 'Nome', field: 'name', width: '10rem' }], labels: { empty: undefined } });
        expect(table.querySelector('th')!.style.inlineSize).toBe('10rem');
        expect(table.querySelector('.am-table-empty')!.textContent).toBe('No data');
        handle.update({ rows: PLANTS });
        expect(table.querySelector<HTMLElement>('.am-table-body td')!.style.inlineSize).toBe('');
    });

    it('goes after caption and colgroup; a project thead stays above the rows', () => {
        table.createCaption();
        table.append(document.createElement('colgroup'));
        const filters = document.createElement('thead');
        table.append(filters, document.createElement('tfoot'));
        handle = createTable(table, { columns: [{ label: 'Nome', field: 'name' }], rows: PLANTS });
        expect([...table.children].map(c => c.className || c.localName)).toEqual(['caption', 'colgroup', 'am-table-head', 'thead', 'am-table-body', 'tfoot']);
    });

    it('sort control without a sort shows only its label, even with a column without field', () => {
        const element = document.createElement('table');
        document.body.append(element);
        createTable(element, { columns: [{ field: 'name', label: 'Name', sortable: true }, { label: 'Actions', render: () => '' }], sortControl: true });
        expect(document.querySelector('.am-table-sortbar-button')!.textContent).toBe('Sort by');
    });
});

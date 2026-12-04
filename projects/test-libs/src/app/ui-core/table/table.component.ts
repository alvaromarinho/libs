import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { createTable } from '@alvaromarinho/ui-core/table';
import type { TableHandle, TableSort } from '@alvaromarinho/ui-core/table';
import { pageCount, pageRange, pages } from '@alvaromarinho/ui-core/pagination';
import { toast } from '@alvaromarinho/ui-core/toast';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { DemoCardComponent } from '../shared/demo-card.component';
import { PageIndexComponent } from '../shared/page-index.component';
import type { PageSection } from '../shared/page-index.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { SNIPPETS } from './table.snippets';

interface Client {
    id: number;
    name: string;
    city: string;
    term: number | null;
}

interface Invoice {
    id: number;
    customer: string;
    amount: number | null;
    status: 'paga' | 'aberta' | 'atrasada';
    note: string;
}

type StateMode = 'dados' | 'carregando' | 'carregando-vazio' | 'vazio' | 'vazio-acao';

const PER_PAGE = 5;
const CITIES = ['Brasília', 'Goiânia', 'São Paulo', 'Recife'];
const NAMES = [
    'Acme Indústria', 'Bema Serviços', 'Cora Logística', 'Duna Consultoria', 'Eixo Engenharia', 'Faro Contabilidade',
    'Gama Tecnologia', 'Horizonte Imóveis', 'Ímpar Comércio', 'Júpiter Transportes', 'Kappa Saúde', 'Lume Educação',
    'Marco Construções', 'Norte Alimentos', 'Órbita Telecom', 'Prisma Design', 'Quadra Advocacia', 'Rota Turismo',
    'Sigma Energia', 'Trama Têxtil', 'Unir Seguros', 'Vetor Marketing', 'Zênite Agro',
];
const CLIENTS: Client[] = NAMES.map((name, index) => ({ id: index + 1, name, city: CITIES[index % CITIES.length], term: index % 6 === 0 ? null : ((index % 7) + 2) * 5 }));
const INVOICES: Invoice[] = [
    { id: 1, customer: 'Acme Indústria', amount: 1234.5, status: 'paga', note: 'Pago no vencimento.' },
    { id: 2, customer: 'Bema Serviços', amount: 89.9, status: 'aberta', note: '' },
    { id: 3, customer: 'Cora Logística', amount: null, status: 'atrasada', note: 'Valor a confirmar com o cliente antes do reenvio.' },
    { id: 4, customer: 'Duna Consultoria', amount: 15000, status: 'aberta', note: 'Parcela 2 de 6.' },
];
const WORST: Client[] = Array.from({ length: 100 }, (_, index) => ({
    id: index + 1,
    name: index % 9 === 0 ? `Cliente ${index + 1} com um nome bem comprido que precisa quebrar linha sem estourar a coluna` : index % 13 === 0 ? 'Semespaçoquebrarsemespaçoquebrarsemespaçoquebrarsemespaçoquebrar' : `Cliente ${index + 1}`,
    city: CITIES[index % CITIES.length],
    term: index % 5 === 0 ? null : index,
}));
const WIDTHS = [
    { id: 'full', label: 'Largura toda', css: '' },
    { id: 'md', label: '30 rem', css: 'demo-w-md' },
    { id: 'sm', label: '20 rem', css: 'demo-w-sm' },
];

@Component({
    selector: 'ui-table-example',
    imports: [NgTemplateOutlet, DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './table.component.html'
})
export class TableExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'tb-lista', label: 'Ordenar e paginar' },
        { id: 'tb-estados', label: 'Estados' },
        { id: 'tb-colunas', label: 'Colunas' },
        { id: 'tb-cartao', label: 'Modo cartão' },
        { id: 'tb-pior', label: 'Pior caso' },
        { id: 'tb-paginacao', label: 'Paginação' },
        { id: 'tb-teclado', label: 'Teclado' },
        { id: 'tb-opcoes', label: 'Opções' },
    ];
    readonly widths = WIDTHS;

    page = signal(1);
    sort = signal<TableSort | null>(null);
    loading = signal(false);
    empty = signal(false);
    total = computed(() => (this.empty() ? 0 : CLIENTS.length));
    lastPage = computed(() => pageCount(this.total(), PER_PAGE));
    items = computed(() => pages(this.page(), this.lastPage()));
    range = computed(() => pageRange(this.page(), PER_PAGE, this.total()));

    stateMode = signal<StateMode>('dados');
    cardWidth = signal('full');
    cardSort = signal<TableSort | null>(null);

    worstPage = signal(1);
    worstSort = signal<TableSort | null>(null);
    worstMode = signal<'cem' | 'um' | 'vazio'>('cem');
    worstTotal = computed(() => (this.worstMode() === 'cem' ? WORST.length : this.worstMode() === 'um' ? 1 : 0));
    worstLast = computed(() => pageCount(this.worstTotal(), 10));
    worstItems = computed(() => pages(this.worstPage(), this.worstLast()));
    worstRange = computed(() => pageRange(this.worstPage(), 10, this.worstTotal()));

    pgTotal = signal(250);
    pgPer = signal(10);
    pgSpan = signal(5);
    pgPage = signal(1);
    pgLast = computed(() => pageCount(this.pgTotal(), this.pgPer()));
    pgItems = computed(() => pages(this.pgPage(), this.pgLast(), this.pgSpan()));
    pgRange = computed(() => pageRange(this.pgPage(), this.pgPer(), this.pgTotal()));
    pgJson = computed(() => JSON.stringify(this.pgItems()).replaceAll('"', "'").replaceAll(',', ', '));

    clicked = signal('nenhum');

    private tableRef = viewChild.required<ElementRef<HTMLTableElement>>('table');
    private stateRef = viewChild.required<ElementRef<HTMLTableElement>>('stateTable');
    private colsRef = viewChild.required<ElementRef<HTMLTableElement>>('colsTable');
    private cardRef = viewChild.required<ElementRef<HTMLTableElement>>('cardTable');
    private worstRef = viewChild.required<ElementRef<HTMLTableElement>>('worstTable');
    private handles: TableHandle<never>[] = [];
    private table: TableHandle<Client> | null = null;
    private stateTable: TableHandle<Client> | null = null;
    private cardTable: TableHandle<Client> | null = null;
    private worstTable: TableHandle<Client> | null = null;

    // ---------- ciclo de vida ----------

    constructor() {
        afterNextRender(() => {
            this.table = createTable<Client>(this.tableRef().nativeElement, {
                columns: [
                    { label: 'Nome', field: 'name', sortable: true },
                    { label: 'Cidade', field: 'city', sortable: true },
                    { label: 'Prazo', field: 'term', sortable: true, align: 'end', format: value => this.term(value) },
                    { label: 'Ações', align: 'end', render: client => this.editButton(client), click: client => this.edit(client) },
                ],
                labels: { empty: 'Nenhum cliente cadastrado', loading: 'Carregando…' },
                onSort: sort => {
                    this.sort.set(sort);
                    this.page.set(1);
                    this.render();
                },
            });
            this.render();

            this.stateTable = createTable<Client>(this.stateRef().nativeElement, {
                columns: [
                    { label: 'Nome', field: 'name' },
                    { label: 'Cidade', field: 'city' },
                ],
                labels: { empty: () => this.emptyAction(), loading: 'Carregando clientes…' },
            });
            this.renderStates();

            const columns = this.colsRef().nativeElement;
            this.handles.push(createTable<Invoice>(columns, {
                columns: [
                    { label: 'Cliente', field: 'customer', width: '10rem' },
                    { label: 'Valor', field: 'amount', align: 'end', format: value => (typeof value === 'number' ? formatBrl(value) : '') },
                    { label: 'Situação', align: 'center', render: invoice => this.badge(invoice.status) },
                    { label: 'Observação', field: 'note', classes: 'text-body-secondary' },
                    { label: 'Ação', align: 'end', render: invoice => this.actionButton(invoice), click: invoice => this.pay(invoice) },
                ],
                rows: INVOICES,
            }) as unknown as TableHandle<never>);

            this.cardTable = createTable<Client>(this.cardRef().nativeElement, {
                columns: [
                    { label: 'Nome', field: 'name', sortable: true },
                    { label: 'Cidade', field: 'city', sortable: true },
                    { label: 'Prazo', field: 'term', align: 'end', format: value => this.term(value) },
                    { label: 'Ações', align: 'end', render: client => this.editButton(client), click: client => this.edit(client) },
                ],
                onSort: sort => {
                    this.cardSort.set(sort);
                    this.renderCards();
                },
            });
            this.renderCards();

            this.worstTable = createTable<Client>(this.worstRef().nativeElement, {
                columns: [
                    { label: 'Nome', field: 'name', sortable: true },
                    { label: 'Cidade', field: 'city', sortable: true },
                    { label: 'Prazo', field: 'term', sortable: true, align: 'end', format: value => this.term(value) },
                ],
                labels: { empty: 'Nenhum cliente' },
                onSort: sort => {
                    this.worstSort.set(sort);
                    this.worstPage.set(1);
                    this.renderWorst();
                },
            });
            this.renderWorst();
        });
        inject(DestroyRef).onDestroy(() => {
            this.table?.destroy();
            this.stateTable?.destroy();
            this.cardTable?.destroy();
            this.worstTable?.destroy();
            this.handles.forEach(handle => {
                handle.destroy();
            });
        });
    }

    // ---------- lista principal ----------

    goTo(page: number): void {
        this.page.set(page);
        this.render();
    }

    setLoading(loading: boolean): void {
        this.loading.set(loading);
        this.table?.update({ loading });
    }

    setEmpty(empty: boolean): void {
        this.empty.set(empty);
        this.page.set(1);
        this.render();
    }

    // ---------- estados ----------

    setState(mode: StateMode): void {
        this.stateMode.set(mode);
        this.renderStates();
    }

    // ---------- cartão ----------

    setCardWidth(id: string): void {
        this.cardWidth.set(id);
    }

    // ---------- pior caso ----------

    setWorstMode(mode: 'cem' | 'um' | 'vazio'): void {
        this.worstMode.set(mode);
        this.worstPage.set(1);
        this.renderWorst();
    }

    goToWorst(page: number): void {
        this.worstPage.set(page);
        this.renderWorst();
    }

    // ---------- paginação ----------

    setPg(field: 'pgTotal' | 'pgPer' | 'pgSpan', input: HTMLInputElement): void {
        const value = Math.max(Number(input.min || 0), Math.floor(Number(input.value)) || 0);
        this[field].set(value);
        input.value = String(value);
        this.pgPage.set(Math.min(this.pgPage(), this.pgLast()));
    }

    goToPg(page: number): void {
        this.pgPage.set(page);
    }

    // ---------- render ----------

    private render(): void {
        const sort = this.sort();
        const list = this.empty() ? [] : this.sorted(CLIENTS, sort);
        const start = (this.page() - 1) * PER_PAGE;
        this.table?.update({ rows: list.slice(start, start + PER_PAGE), sort });
    }

    private renderStates(): void {
        const mode = this.stateMode();
        this.stateTable?.update({ rows: mode === 'dados' || mode === 'carregando' ? CLIENTS.slice(0, 4) : [], loading: mode === 'carregando' || mode === 'carregando-vazio' });
    }

    private renderCards(): void {
        const sort = this.cardSort();
        this.cardTable?.update({ rows: this.sorted(CLIENTS, sort).slice(0, 4), sort });
    }

    private renderWorst(): void {
        const sort = this.worstSort();
        const mode = this.worstMode();
        const list = mode === 'cem' ? this.sorted(WORST, sort) : mode === 'um' ? [WORST[0]] : [];
        const start = (this.worstPage() - 1) * 10;
        this.worstTable?.update({ rows: list.slice(start, start + 10), sort });
    }

    private sorted(list: Client[], sort: TableSort | null): Client[] {
        return sort ? list.toSorted((a, b) => this.compare(a, b, sort)) : list;
    }

    private compare(a: Client, b: Client, sort: TableSort): number {
        const field = sort.field as keyof Client;
        const order = String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'pt-BR', { numeric: true });
        return sort.direction === 'asc' ? order : -order;
    }

    private term(value: unknown): string {
        return value == null ? 'sem prazo' : `${value} dias`;
    }

    // ---------- elementos das células ----------

    private editButton(client: Client): HTMLButtonElement {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-sm btn-outline-secondary';
        button.textContent = 'Editar';
        button.setAttribute('aria-label', `Editar ${client.name}`);
        return button;
    }

    private actionButton(invoice: Invoice): HTMLButtonElement {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-sm btn-outline-secondary';
        button.textContent = 'Registrar pagamento';
        button.disabled = invoice.status === 'paga';
        button.setAttribute('aria-label', `Registrar pagamento de ${invoice.customer}`);
        return button;
    }

    private badge(status: Invoice['status']): HTMLElement {
        const badge = document.createElement('span');
        badge.className = `badge text-bg-${status === 'paga' ? 'success' : status === 'atrasada' ? 'danger' : 'secondary'}`;
        badge.textContent = status;
        return badge;
    }

    private emptyAction(): Node {
        if (this.stateMode() === 'vazio') {
            return document.createTextNode('Nenhum cliente cadastrado.');
        }
        const box = document.createElement('div');
        const text = document.createElement('p');
        text.className = 'mb-2';
        text.textContent = 'Nenhum cliente com esse filtro.';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-sm btn-outline-secondary';
        button.textContent = 'Limpar filtro';
        button.addEventListener('click', () => {
            this.setState('dados');
        });
        box.append(text, button);
        return box;
    }

    private edit(client: Client): void {
        this.clicked.set(`Editar ${client.name}`);
        toast.send(`Editar ${client.name}`, 'Aqui abriria o formulário.', 'info');
    }

    private pay(invoice: Invoice): void {
        if (invoice.status !== 'paga') {
            this.clicked.set(`Pagamento de ${invoice.customer}`);
        }
    }

}

function formatBrl(value: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { createTable } from '@alvaromarinho/ui-core/table';
import type { TableHandle, TableSort } from '@alvaromarinho/ui-core/table';
import { pageCount, pageRange, pages } from '@alvaromarinho/ui-core/pagination';
import { toast } from '@alvaromarinho/ui-core/toast';
import { NgCollapseComponent } from 'ng-collapse';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { highlightCode } from '../shared/prism';

interface Client {
    id: number;
    name: string;
    city: string;
    term: number | null;
}

const PER_PAGE = 5;
const CITIES = ['Brasília', 'Goiânia', 'São Paulo', 'Recife'];
const CLIENTS: Client[] = [
    'Acme Indústria', 'Bema Serviços', 'Cora Logística', 'Duna Consultoria', 'Eixo Engenharia', 'Faro Contabilidade',
    'Gama Tecnologia', 'Horizonte Imóveis', 'Ímpar Comércio', 'Júpiter Transportes', 'Kappa Saúde', 'Lume Educação',
    'Marco Construções', 'Norte Alimentos', 'Órbita Telecom', 'Prisma Design', 'Quadra Advocacia', 'Rota Turismo',
    'Sigma Energia', 'Trama Têxtil', 'Unir Seguros', 'Vetor Marketing', 'Zênite Agro',
].map((name, index) => ({ id: index + 1, name, city: CITIES[index % CITIES.length], term: index % 6 === 0 ? null : ((index % 7) + 2) * 5 }));

@Component({
    selector: 'ui-table-example',
    imports: [NgCollapseComponent, PageHeaderComponent, PageIntroComponent],
    templateUrl: './table.component.html'
})
export class TableExampleComponent {

    toggleCode = signal(false);
    page = signal(1);
    sort = signal<TableSort | null>(null);
    loading = signal(false);
    empty = signal(false);

    total = computed(() => (this.empty() ? 0 : CLIENTS.length));
    lastPage = computed(() => pageCount(this.total(), PER_PAGE));
    items = computed(() => pages(this.page(), this.lastPage()));
    range = computed(() => pageRange(this.page(), PER_PAGE, this.total()));

    private tableRef = viewChild.required<ElementRef<HTMLTableElement>>('table');
    private table: TableHandle<Client> | null = null;

    constructor() {
        afterNextRender(() => {
            this.table = createTable<Client>(this.tableRef().nativeElement, {
                columns: [
                    { label: 'Nome', field: 'name', sortable: true },
                    { label: 'Cidade', field: 'city', sortable: true },
                    { label: 'Prazo', field: 'term', sortable: true, align: 'end', format: value => (value == null ? 'sem prazo' : `${value} dias`) },
                    { label: '', align: 'end', render: client => this.editButton(client), click: client => this.edit(client) },
                ],
                labels: { empty: 'Nenhum cliente cadastrado', loading: 'Carregando…' },
                onSort: sort => {
                    this.sort.set(sort);
                    this.page.set(1);
                    this.render();
                },
            });
            this.render();
            highlightCode();
        });
        inject(DestroyRef).onDestroy(() => {
            this.table?.destroy();
        });
    }

    goTo(page: number) {
        this.page.set(page);
        this.render();
    }

    setLoading(loading: boolean) {
        this.loading.set(loading);
        this.table?.update({ loading });
    }

    setEmpty(empty: boolean) {
        this.empty.set(empty);
        this.page.set(1);
        this.render();
    }

    private render() {
        const sort = this.sort();
        const list = this.empty() ? [] : sort ? CLIENTS.toSorted((a, b) => this.compare(a, b, sort)) : CLIENTS;
        const start = (this.page() - 1) * PER_PAGE;
        this.table?.update({ rows: list.slice(start, start + PER_PAGE), sort });
    }

    private compare(a: Client, b: Client, sort: TableSort): number {
        const field = sort.field as keyof Client;
        const order = String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'pt-BR', { numeric: true });
        return sort.direction === 'asc' ? order : -order;
    }

    private editButton(client: Client): HTMLButtonElement {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-sm btn-outline-secondary';
        button.textContent = 'Editar';
        button.setAttribute('aria-label', `Editar ${client.name}`);
        return button;
    }

    private edit(client: Client) {
        toast.send(`Editar ${client.name}`, 'Aqui abriria o formulário.', 'info');
    }

}

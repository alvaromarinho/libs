import { DatePipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { NgGenerateTableComponent } from 'ng-generate-table';
import type { NgGenerateTableColumns, SortDirection } from 'ng-generate-table';
import { PageHeaderComponent } from '../shared/page-header/page-header.component';
import { DemoCardComponent } from '../ui-core/shared/demo-card.component';
import { PageIndexComponent } from '../ui-core/shared/page-index.component';
import type { PageSection } from '../ui-core/shared/page-index.component';
import { PageIntroComponent } from '../ui-core/shared/page-intro.component';
import { SNIPPETS } from './ng-generate-table.snippets';

interface Person {
    id: number;
    name: string;
    email: string;
    date: string | null;
    role: string;
    badge: string;
}

interface Order {
    id: number;
    customer: string;
    total: string;
    address: string;
    items: string[];
}

type WorstKind = 'empty' | 'nulls' | 'long' | 'many' | 'noid' | 'html' | 'reset';

const PEOPLE: Person[] = [
    { id: 1, name: 'Álvaro', email: 'alvaro@email.com', date: '2023-08-23', role: 'Admin', badge: 'danger' },
    { id: 2, name: 'Marinho', email: 'marinho@email.com', date: '2024-03-22', role: 'Editor', badge: 'primary' },
    { id: 3, name: 'Fernanda', email: 'fern@email.com', date: '2022-01-15', role: 'Viewer', badge: 'success' },
];

const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]!));

@Component({
    selector: 'generate-table-examples',
    imports: [DemoCardComponent, NgGenerateTableComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './ng-generate-table.component.html'
})
export class GenerateTableExamplesComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'gt-basico', label: 'Colunas e ordenação' },
        { id: 'gt-pipes', label: 'Pipes, classes e alinhamento' },
        { id: 'gt-cliques', label: 'Cliques' },
        { id: 'gt-estados', label: 'Carregando e vazio' },
        { id: 'gt-slots', label: 'Cabeçalho, rodapé e linhas extras' },
        { id: 'gt-expandir', label: 'Linhas expansíveis' },
        { id: 'gt-mobile', label: 'Cards no celular' },
        { id: 'gt-pior', label: 'Pior caso' },
        { id: 'gt-teclado', label: 'Teclado' },
        { id: 'gt-api', label: 'Entradas e saídas' },
    ];

    readonly people = PEOPLE;
    readonly orders: Order[] = [
        { id: 1, customer: 'Álvaro', total: 'R$ 150,00', address: 'Rua A, 123, São Paulo/SP', items: ['Teclado', 'Mouse'] },
        { id: 2, customer: 'Marinho', total: 'R$ 89,90', address: 'Rua B, 456, Rio de Janeiro/RJ', items: ['Monitor'] },
        { id: 3, customer: 'Fernanda', total: 'R$ 320,00', address: 'Rua C, 789, Belo Horizonte/MG', items: ['Notebook', 'Mochila', 'Mouse'] },
    ];
    readonly worstKinds: { kind: WorstKind; label: string }[] = [
        { kind: 'empty', label: 'Sem linhas' },
        { kind: 'nulls', label: 'Valores nulos' },
        { kind: 'long', label: 'Texto longo' },
        { kind: 'many', label: '300 linhas' },
        { kind: 'noid', label: 'Sem id e repetidos' },
        { kind: 'html', label: 'HTML nos dados' },
        { kind: 'reset', label: 'Voltar ao normal' },
    ];

    readonly basicColumns: NgGenerateTableColumns<Person>[] = [
        { label: 'Nome', field: 'name', sortable: true },
        { label: 'E-mail', field: 'email', sortable: true },
        { label: 'Data', field: 'date', sortable: true },
        {
            isAction: true,
            label: 'Ação',
            template: (row: Person) => `<button class="btn btn-sm btn-success" type="button">Ver ${escapeHtml(row.name)}</button>`,
            click: (row: Person) => this.last.set(`click da coluna: ${row.email}`),
        },
    ];

    readonly pipeColumns: NgGenerateTableColumns<Person>[] = [
        { label: 'Nome', field: 'name', thClass: 'text-bg-secondary', tdClass: 'text-danger', width: '30%' },
        { label: 'E-mail', field: 'email', thClass: 'text-bg-secondary', tdClass: 'text-success' },
        { label: 'Data', field: 'date', thClass: 'text-bg-warning', pipe: DatePipe },
        { label: 'Data formatada', field: 'date', thClass: 'text-bg-warning', pipe: DatePipe, pipeArgs: ['dd MMM yyyy'], align: 'right' },
    ];

    readonly plainColumns: NgGenerateTableColumns<Person>[] = [
        { label: 'Nome', field: 'name' },
        { label: 'E-mail', field: 'email' },
        { label: 'Data', field: 'date' },
    ];

    readonly cardColumns: NgGenerateTableColumns<Person>[] = [
        { label: 'Nome', field: 'name' },
        { label: 'E-mail', field: 'email' },
        { label: 'Papel', field: 'role' },
    ];

    readonly orderColumns: NgGenerateTableColumns<Order>[] = [
        { label: 'Cliente', field: 'customer' },
        { label: 'Total', field: 'total', align: 'right' },
    ];

    readonly worstColumns: NgGenerateTableColumns<Record<string, unknown>>[] = [
        { label: 'Nome', field: 'name' },
        { label: 'E-mail', field: 'email' },
        { label: 'Data', field: 'date' },
        { label: 'Nome (template)', template: (row: Record<string, unknown>) => `<span>${escapeHtml(String(row['name'] ?? '---'))}</span>` },
    ];

    readonly expandableRow = (order: Order): boolean => order.customer === 'Marinho' || order.customer === 'Álvaro';

    // ---------- basico ----------

    sort = signal<{ field: string; direction: SortDirection } | null>(null);
    last = signal('');
    sortedPeople = computed(() => {
        const sort = this.sort();
        if (!sort || !sort.direction) {
            return this.people;
        }
        const field = sort.field as keyof Person;
        const sign = sort.direction === 'ASC' ? 1 : -1;
        return this.people.toSorted((a, b) => String(a[field] ?? '').localeCompare(String(b[field] ?? '')) * sign);
    });

    // ---------- cliques ----------

    clicks = signal<string[]>([]);

    // ---------- estados ----------

    loading = signal(false);
    hasRows = signal(true);
    customMessages = signal(false);

    // ---------- expandir ----------

    expanded = signal(new Set<number>([2]));

    // ---------- pior caso ----------

    worstRows = signal<Record<string, unknown>[]>(PEOPLE as unknown as Record<string, unknown>[]);
    worstLabel = signal('Normal');

    // ---------- ações ----------

    onSort(change: { field: string; direction: SortDirection }): void {
        this.sort.set(change);
    }

    record(line: string): void {
        this.clicks.update(lines => [line, ...lines].slice(0, 5));
    }

    setExpanded(rows: Set<unknown>): void {
        this.expanded.set(rows as Set<number>);
    }

    setWorst(kind: WorstKind): void {
        this.worstLabel.set(this.worstKinds.find(item => item.kind === kind)!.label);
        const rows: Record<WorstKind, Record<string, unknown>[]> = {
            empty: [],
            nulls: [{ id: 1, name: null, email: null, date: null }, { id: 2, name: 'Sem e-mail', email: '', date: null }],
            long: [{ id: 1, name: 'Nome muito longo '.repeat(8), email: 'um-endereco-de-email-extremamente-comprido-sem-nenhum-ponto-de-quebra@dominio-longo.example.com', date: '2023-08-23' }],
            many: Array.from({ length: 300 }, (_, index) => ({ id: index + 1, name: `Pessoa ${index + 1}`, email: `pessoa${index + 1}@email.com`, date: '2024-01-15' })),
            noid: [{ name: 'A', email: 'a@email.com', date: '2024-01-01' }, { name: 'B', email: 'b@email.com', date: '2024-01-02' }, { id: 7, name: 'C', email: 'c@email.com', date: '2024-01-03' }, { id: 7, name: 'D (mesmo id)', email: 'd@email.com', date: '2024-01-04' }],
            html: [{ id: 1, name: '<b>negrito</b> & <i>itálico</i>', email: '"aspas" e \'apóstrofo\'', date: '2024-01-01' }],
            reset: PEOPLE as unknown as Record<string, unknown>[],
        };
        this.worstRows.set(rows[kind]);
    }

}

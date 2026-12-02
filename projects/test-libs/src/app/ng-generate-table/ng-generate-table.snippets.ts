export const SNIPPETS: Record<string, string> = {

    'gt-basico': `columns: NgGenerateTableColumns<Person>[] = [
    { label: 'Nome', field: 'name', sortable: true },
    { label: 'E-mail', field: 'email', sortable: true },
    {
        isAction: true, label: 'Ação',
        template: row => \`<button class="btn btn-sm btn-success" type="button">Ver \${escapeHtml(row.name)}</button>\`,
        click: row => this.open(row),
    },
];

<ng-generate-table [columns]="columns" [data]="sorted()" tableClass="table table-sm table-bordered" (sortChange)="sort.set($event)" />

// sortChange: { field, direction: 'ASC' | 'DESC' | null }. O componente não ordena: quem usa ordena os dados.`,

    'gt-pipes': `columns: NgGenerateTableColumns<Person>[] = [
    { label: 'Nome', field: 'name', thClass: 'text-bg-secondary', tdClass: 'text-danger', width: '30%' },
    { label: 'Data', field: 'date', pipe: DatePipe },
    { label: 'Data formatada', field: 'date', pipe: DatePipe, pipeArgs: ['dd MMM yyyy'], align: 'right' },
];

// thClass e tdClass: texto, lista ou objeto { classe: boolean }. Valor nulo aparece como "---".`,

    'gt-cliques': `<ng-generate-table [columns]="columns" [data]="people" (cellClick)="open($event.row, $event.column)" />

<ng-generate-table [columns]="columns" [data]="people" [rowClickable]="true" (rowClick)="open($event.row)" />

// Com rowClickable a linha vira botão (Enter e Espaço) e a célula não emite cellClick.
// click da coluna e cellClick não disparam rowClick.`,

    'gt-estados': `<ng-generate-table
    [columns]="columns" [data]="rows()" [loading]="loading()"
    emptyMessage="Nada por aqui ainda." loadingMessage="Buscando pessoas..." />

// Mensagens também por [config]="{ emptyMessage, loadingMessage }"; a entrada vence o config.`,

    'gt-slots': `<ng-generate-table [columns]="columns" [data]="people">
    <thead position="top"><tr><th colspan="3">acima do cabeçalho</th></tr></thead>
    <thead position="bottom"><tr><th colspan="3">abaixo do cabeçalho</th></tr></thead>
    <tbody position="top"><tr><td colspan="3">antes das linhas</td></tr></tbody>
    <tbody position="bottom"><tr><td colspan="3">depois das linhas</td></tr></tbody>
    <tfoot><tr><td colspan="3">rodapé</td></tr></tfoot>
</ng-generate-table>`,

    'gt-expandir': `expanded = signal(new Set<number>([2]));
expandableRow = (order: Order) => order.customer === 'Marinho';

<ng-generate-table
    [columns]="columns" [data]="orders"
    [expandedRows]="expanded()" (expandedRowsChange)="expanded.set($event)"
    [expandableRow]="expandableRow">
    <ng-template #rowDetail let-order>
        <p><strong>Endereço:</strong> {{ order.address }}</p>
    </ng-template>
</ng-generate-table>

// A chave de cada linha é row.id; sem id, o índice.`,

    'gt-mobile': `<ng-generate-table [columns]="columns" [data]="people" [mobileView]="isMobile()" />

<ng-generate-table [columns]="columns" [data]="people" [mobileView]="true">
    <ng-template #cardMobile let-row>
        <div class="card mb-2" role="listitem">
            <div class="card-body py-2">
                <div class="fw-bold">{{ row.name }}</div>
                <div class="text-body-secondary small">{{ row.email }}</div>
            </div>
        </div>
    </ng-template>
</ng-generate-table>`,

    'gt-pior': `// template() é inserido como HTML confiável: escape o que vem dos dados.
template: row => \`<span>\${escapeHtml(row.name)}</span>\`

// Linhas sem id usam o índice como chave; id repetido gera o aviso NG0955 no console, em desenvolvimento.`,

};

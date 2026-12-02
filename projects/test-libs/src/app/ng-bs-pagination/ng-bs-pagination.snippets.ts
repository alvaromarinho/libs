export const SNIPPETS: Record<string, string> = {

    'pg-layouts': `<ng-bs-pagination
    [total]="124" [current]="page()" [itemPerPage]="10"
    [layout]="{ type: 'split', infoPosition: 'end', showInfo: true }"
    (change)="page.set($event)" (first)="page.set($event)" (last)="page.set($event)" />

// current é de mão única: o componente nunca o altera, só emite change, first e last.
// type: 'stacked' (padrão) | 'split' | 'center'; infoPosition: 'start' | 'end'`,

    'pg-janela': `<ng-bs-pagination [total]="124" [current]="page()" [maxPagesToShow]="9" (change)="page.set($event)" />

// maxPagesToShow: quantos números aparecem (padrão 5); a janela acompanha a página atual.`,

    'pg-botoes': `<ng-bs-pagination
    [total]="124" [current]="page()" size="sm"
    [firstLast]="{ show: false }"
    [prevNext]="{ mode: 'text', labels: { prev: 'Anterior', next: 'Próxima' } }"
    (change)="page.set($event)" />

<ng-bs-pagination size="lg" [firstLast]="{ mode: 'text', labels: { first: 'Início', last: 'Fim' } }" ... />`,

    'pg-info': `<ng-bs-pagination [total]="124" [current]="page()" (change)="page.set($event)">
    <ng-template let-start="start" let-end="end" let-total="total" let-current="current" let-totalPages="totalPages">
        Registros <strong>{{ start }}</strong> a <strong>{{ end }}</strong> de <strong>{{ total }}</strong>
    </ng-template>
</ng-bs-pagination>

<ng-bs-pagination [layout]="{ showInfo: false }" ... />`,

    'pg-controle': `<ng-bs-pagination
    [total]="total()" [current]="current()" [itemPerPage]="perPage()" [maxPagesToShow]="maxPages()"
    (change)="current.set($event)" (first)="current.set($event)" (last)="current.set($event)" />

// change: número, anterior ou próximo. first e last: botões das pontas.
// Nenhum dispara na página atual nem fora do intervalo.`,

    'pg-pior': `<ng-bs-pagination [total]="0" ... />                          // some, junto com a informação
<ng-bs-pagination [total]="5" [itemPerPage]="10" ... />        // uma página só: some também
<ng-bs-pagination [total]="124" [current]="99" ... />          // current vira 13, a última página
<ng-bs-pagination [total]="124" [itemPerPage]="0" ... />       // vale 1 por página
<ng-bs-pagination [total]="987654321" [current]="49382716" />  // números enormes: a janela segue a página`,

};

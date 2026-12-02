export const SNIPPETS: Record<string, string> = {

    'col-basico': `<button type="button" [attr.aria-expanded]="open()" aria-controls="body" (click)="open.set(!open())">Mostrar</button>

<ng-collapse [toggle]="open()">
    <div id="body" class="card card-body">...</div>
</ng-collapse>

// toggle é de mão única: o componente nunca o altera.`,

    'col-duracao': `<ng-collapse [toggle]="open()" [transitionDuration]="1000">
    ...
</ng-collapse>

// transitionDuration em milissegundos (padrão 500).`,

    'col-acordeao': `openFaq = signal<string | null>('faq-1');

<ng-collapse [toggle]="openFaq() === faq.id">
    <div [id]="faq.id">{{ faq.answer }}</div>
</ng-collapse>

pick(id: string): void {
    this.openFaq.update(current => current === id ? null : id);
}`,

    'col-conteudo': `<ng-collapse [toggle]="open()">
    <ul>@for (item of items(); track item) { <li>{{ item }}</li> }</ul>
    <ng-collapse [toggle]="innerOpen()">...</ng-collapse>
</ng-collapse>

// A altura acompanha o conteúdo enquanto o collapse está aberto (ResizeObserver).`,

    'col-sobreposto': `<ng-collapse [toggle]="open()">
    <ng-month-year-picker [value]="month()" (valueChange)="month.set($event)" />
</ng-collapse>

// Depois da animação de abrir, o overflow passa a visível: o conteúdo que sai da caixa não é cortado.`,

    'col-inicial': `<ng-collapse [toggle]="true">...</ng-collapse>

// toggle verdadeiro na criação: já abre aberto, sem animar.`,

    'col-pior': `<ng-collapse [toggle]="open()"></ng-collapse>                      // vazio: altura zero
<ng-collapse [toggle]="open()">@for (n of lines) {...}</ng-collapse>   // conteúdo grande
<ng-collapse [toggle]="open()"><input type="text"></ng-collapse>       // campo dentro de collapse fechado`,

};

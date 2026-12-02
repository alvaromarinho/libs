export const SNIPPETS: Record<string, string> = {

    'mym-basico': `<ng-month-year-picker [value]="month()" (valueChange)="month.set($event)" />

month = signal(dayjs().format('YYYY-MM'));

// value é 'YYYY-MM'. O componente nunca altera value: só emite valueChange, e quem usa decide.`,

    'mym-textos': `<ng-month-year-picker [value]="month()" [monthNames]="months" todayLabel="Today" (valueChange)="month.set($event)" />

<ng-month-year-picker [value]="month()" label="Competência" (valueChange)="month.set($event)" />

// monthNames: 12 nomes, de janeiro a dezembro. label tem prioridade sobre o texto derivado de value.`,

    'mym-estados': `<ng-month-year-picker [value]="month()" [disabled]="true" />
<ng-month-year-picker value="" (valueChange)="month.set($event)" />

// Desabilitado não abre. Sem value, o botão fica sem texto: use label para mostrar um aviso.`,

    'mym-varios': `<ng-month-year-picker [value]="start()" (valueChange)="start.set($event)" />
<ng-month-year-picker [value]="end()" (valueChange)="end.set($event)" />

// Clicar fora fecha o seletor aberto.`,

    'mym-tema': `ng-month-year-picker {
    --ng-month-year-picker-primary: #6f42c1;
    --ng-month-year-picker-primary-color: #fff;
    --ng-month-year-picker-bg: #f8f9fa;
    --ng-month-year-picker-hover-bg: #e9ecef;
    --ng-month-year-picker-border-color: #ced4da;
    --ng-month-year-picker-color: #212529;
    --ng-month-year-picker-radius: 0.375rem;
}`,

    'mym-pior': `<ng-month-year-picker value="2024-13" />   // mês fora de 1 a 12
<ng-month-year-picker value="abc" />       // texto
<ng-month-year-picker value="2024-1" />    // mês sem zero à esquerda`,

};

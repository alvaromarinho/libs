export const SNIPPETS: Record<string, string> = {

    'cal-visao': `<ng-bs-calendar
    [data]="agenda" [view]="view()"
    (changeWeek)="load($event)" (clickCell)="open($event)" (clickEmptyCell)="create($event)" />

// agenda: { id, title, start: '2026-12-02T09:00:00', end: '2026-12-02T10:30:00', color: '#0d6efd', description? }[]
// changeWeek: { start, end } do intervalo exibido; clickEmptyCell: { day, hour }`,

    'cal-horario': `<ng-bs-calendar
    [data]="workday" view="day"
    startHour="08:00" endHour="17:00" [slotMinutes]="15"
    [breakHours]="[{ start: '12:00', end: '13:00' }]" />

// startHour e endHour precisam bater com um slot ('24:00' vale para o fim);
// slotMinutes divide 1440 (10, 15, 20, 30, 60); valor inválido cai no padrão e avisa no console.`,

    'cal-eventos': `agenda = [
    { id: 1, title: 'Viagem', color: '#6f42c1', start: '2026-12-01T19:00:00', end: '2026-12-03T21:00:00' },
    { id: 2, title: 'A', color: '#0d6efd', start: '2026-12-02T09:00:00', end: '2026-12-02T12:00:00' },
    { id: 3, title: 'B', color: '#198754', start: '2026-12-02T10:00:00', end: '2026-12-02T11:00:00' },
];

// Eventos sobrepostos dividem a coluna (no máximo em cinco); evento de vários dias aparece na linha "Dia".`,

    'cal-codigo': `<ng-bs-calendar #cal [data]="agenda" [start]="start()" [showButtons]="false" (changeWeek)="load($event)" />

readonly cal = viewChild.required(NgBsCalendarComponent);

prev(): void { this.cal().prevWeek(); }
today(): void { this.cal().todayWeek(); }
next(): void { this.cal().nextWeek(); }`,

    'cal-pior': `<ng-bs-calendar [data]="null" />                            // sem dados: grade vazia
<ng-bs-calendar [loading]="true" />                          // indicador no lugar da grade
<ng-bs-calendar [slotMinutes]="17" />                        // inválido: usa 30 e avisa no console
<ng-bs-calendar startHour="8:00" endHour="25:00" />          // inválidos: usam 00:00 e 24:00
<ng-bs-calendar [breakHours]="[{ start: '15:00', end: '14:00' }]" />  // faixa ignorada, as válidas valem`,

};

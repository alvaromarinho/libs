export const SNIPPETS: Record<string, string> = {

    'cl-grade': `import { createCalendarGrid, today, addDays } from '@alvaromarinho/ui-core/calendar-grid';

const day = today();
const grid = createCalendarGrid(element, {
    value: day,
    min: addDays(day, -30),
    max: addDays(day, 60),   // fora do intervalo: aria-disabled, mas recebe o foco
    locale: 'pt-BR',
    labels: { previous: 'Mês anterior', next: 'Próximo mês' },
    onSelect: date => grid.update({ value: date }),
    onMonthChange: month => load(month),   // '2026-12'
});`,

    'cl-eventos': `import { createCalendar } from '@alvaromarinho/ui-core/calendar';

const agenda = createCalendar<Visit>(container, {
    events,
    locale: 'pt-BR',
    maxPerDay: 3,                       // o resto vira "+N"
    labels: { count: n => \`\${n} eventos\`, empty: 'Nenhum evento neste dia', allDay: 'Dia todo' },
    onEventClick: visit => open(visit),
    onMonthChange: ({ first, last }) => load(first, last),
});
agenda.update({ events: [...events, novo] });`,

    'cl-idioma': `createCalendarGrid(element, { locale: 'de-DE' });              // semana começa na segunda
createCalendarGrid(element, { locale: 'en-US' });              // domingo
createCalendarGrid(element, { locale: 'ar-EG', firstDay: 6 }); // sábado; dir="rtl" no elemento
createCalendarGrid(element, { locale: 'pt-BR', firstDay: 1 }); // firstDay vence o idioma (1 = segunda … 7 = domingo)`,

    'cl-render': `createCalendarGrid(element, {
    renderDay: date => (holidays.has(date) ? badge(holidays.get(date)!) : null),   // depois do número do dia
    describeDay: date => holidays.get(date) ?? null,                               // vai no nome acessível do dia
});`,

    'cl-controle': `agenda.update({ value: today() });                 // escolhe e mostra o dia
agenda.update({ month: addMonths(month, 1) });    // só troca o mês
agenda.update({ events: [] });                    // redesenha e mantém o foco
agenda.value();     // '2026-12-02'
agenda.range();     // { month: '2026-12', first: '2026-11-29', last: '2027-01-02' }`,

    'cl-pior': `// 12 eventos no mesmo dia: a célula mostra 3 e "+9"; a lista mostra os 12
// evento de vários dias atravessando a virada do mês; título comprido; mês sem evento
agenda.update({ month: addMonths(today(), 6) });`,

    'cl-estreito': `<div class="demo-w-sm">   <!-- abaixo de 36rem de largura do contêiner -->
    <div #agenda></div>
</div>
<!-- cada evento vira um ponto na célula; a lista do dia continua embaixo -->`,

};

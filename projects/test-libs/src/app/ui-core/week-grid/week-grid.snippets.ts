export const SNIPPETS: Record<string, string> = {

    'sg-semana': `<div id="agenda"></div>

import { createWeekGrid } from '@alvaromarinho/ui-core/week-grid';

const week = createWeekGrid(document.querySelector('#agenda'), {
    events, view: 'week', startHour: '07:00', endHour: '19:00',
    header: legend,                                      // nó antes do título
    onRangeChange: ({ start, end }) => load(start, end),
    onEventClick: event => open(event),
    onSlotClick: ({ day, time }) => create(day, time),   // '2026-12-02', '09:30'
});
week.update({ view: 'day' });                            // em celular`,

    'sg-horario': `createWeekGrid(container, {
    startHour: '07:00', endHour: '17:00', slotMinutes: 30,
    breakHours: [{ start: '12:00', end: '13:00' }],
});

// startHour e endHour ('24:00' vale) precisam estar num horário do passo; slotMinutes divide 1440.
// Valor inválido cai no padrão e avisa no console, uma vez; uma pausa inválida é ignorada e as outras valem.`,

    'sg-eventos': `events = [
    { start: '2026-12-02T09:00', end: '2026-12-02T12:00', title: 'A' },
    { start: '2026-12-02T10:00', end: '2026-12-02T11:00', title: 'B' },      // lado a lado com A
    { start: '2026-12-01', end: '2026-12-03', title: 'Feriado' },            // só a data: linha de dia inteiro
    { start: '2026-12-01T11:00', end: '2026-12-03T09:00', title: 'Congresso' }, // 11:00 até 24:00, dia inteiro, 00:00 até 09:00
    { start: '2026-12-02T14:00', title: 'Sem fim' },                         // uma linha
];

// Sem id: as colunas saem da ordem de início e da duração, iguais a cada desenho.`,

    'sg-codigo': `const week = createWeekGrid(container, { events, showButtons: false, onRangeChange: ({ start, end }) => load(start, end) });
load(week.range().start, week.range().end);              // primeira busca

week.update({ start: '2026-12-20' });                    // reposiciona e chama onRangeChange
week.update({ view: 'day' });                            // mantém hoje, se estava na tela
week.update({ events, loading: false });                 // não chama onRangeChange`,

    'sg-pior': `createWeekGrid(container, { events: [] });                      // grade vazia
createWeekGrid(container, { loading: true });                      // aviso no lugar da grade
createWeekGrid(container, { slotMinutes: 17 });                    // usa 30 e avisa no console
createWeekGrid(container, { startHour: '8:00', endHour: '25:00' }); // usa 00:00 e 24:00
createWeekGrid(container, { breakHours: [{ start: '15:00', end: '14:00' }] }); // faixa ignorada`,

};

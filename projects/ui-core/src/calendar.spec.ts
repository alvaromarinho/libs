import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCalendar } from './calendar';
import type { CalendarEvent, CalendarHandle, CalendarOptions } from './calendar';

interface Visit extends CalendarEvent {
    id: number;
}

describe('createCalendar', () => {
    let container: HTMLDivElement;
    let calendar: CalendarHandle<Visit> | undefined;

    const cell = (date: string): HTMLTableCellElement => container.querySelector<HTMLTableCellElement>(`td[data-am-date="${date}"]`)!;
    const titles = (date: string): string[] => [...cell(date).querySelectorAll('.am-event')].map(mark => mark.textContent ?? '');
    const listed = (): string[] => [...container.querySelectorAll('.am-events-list .am-event-title')].map(title => title.textContent ?? '');
    const create = (options: Partial<CalendarOptions<Visit>> = {}): CalendarHandle<Visit> => {
        const created = createCalendar<Visit>(container, { locale: 'pt-BR', today: '2026-11-15', firstDay: 1, ...options });
        calendar = created;
        return created;
    };

    beforeEach(() => {
        container = document.createElement('div');
        document.body.append(container);
    });

    afterEach(() => {
        calendar?.destroy();
        container.remove();
    });

    it('shows an event on every day from start to end, by the date part only', () => {
        create({ events: [{ id: 1, start: '2026-11-03T23:00', end: '2026-11-05T01:00', title: 'Viagem' }] });
        expect(titles('2026-11-02')).toEqual([]);
        expect(titles('2026-11-03')).toEqual(['Viagem']);
        expect(titles('2026-11-04')).toEqual(['Viagem']);
        expect(titles('2026-11-05')).toEqual(['Viagem']);
        expect(titles('2026-11-06')).toEqual([]);
    });

    it('starts an event from before the screen on the first day shown', () => {
        create({ events: [{ id: 1, start: '2026-09-20', end: '2026-10-27', title: 'Obra' }] });
        expect(titles('2026-10-26')).toEqual(['Obra']);
        expect(titles('2026-10-27')).toEqual(['Obra']);
        expect(titles('2026-10-28')).toEqual([]);
    });

    it('sorts the events of a day by start and caps them with +N', () => {
        create({
            maxPerDay: 2,
            events: [
                { id: 1, start: '2026-11-10T15:00', title: 'C' },
                { id: 2, start: '2026-11-10T08:00', title: 'A' },
                { id: 3, start: '2026-11-10T09:00', title: 'B' },
                { id: 4, start: '2026-11-10T18:00', title: 'D' },
            ],
        });
        expect(titles('2026-11-10')).toEqual(['A', 'B']);
        expect(cell('2026-11-10').querySelector('.am-events-more')!.textContent).toBe('+2');
    });

    it('adds the count to the day name; the cell content is hidden and takes no focus', () => {
        create({
            labels: { count: count => `${count} eventos` },
            events: [{ id: 1, start: '2026-11-03', title: 'A' }, { id: 2, start: '2026-11-03', title: 'B' }],
        });
        expect(cell('2026-11-03').getAttribute('aria-label')).toBe('terça-feira, 3 de novembro de 2026, 2 eventos');
        expect(cell('2026-11-04').getAttribute('aria-label')).toBe('quarta-feira, 4 de novembro de 2026');
        expect(cell('2026-11-03').querySelector('.am-events-cell')!.getAttribute('aria-hidden')).toBe('true');
        expect(container.querySelector('.am-calendar-grid button, .am-calendar-grid [tabindex]:not(td)')).toBeNull();
    });

    it('lists the selected day as buttons with time, title and description', () => {
        create({
            labels: { empty: 'Nada', allDay: 'Dia todo' },
            events: [
                { id: 1, start: '2026-11-03T09:00', end: '2026-11-03T10:30', title: 'Consulta', description: 'Sala 2' },
                { id: 2, start: '2026-11-03', title: 'Feriado' },
                { id: 3, start: '2026-11-02', end: '2026-11-04', title: 'Curso' },
            ],
        });
        expect(container.querySelector('.am-events-list')!.textContent).toBe('Nada');
        cell('2026-11-03').click();
        expect(container.querySelector('.am-events-title')!.textContent).toBe('terça-feira, 3 de novembro');
        const buttons = [...container.querySelectorAll<HTMLButtonElement>('.am-events-list button')];
        expect(buttons.map(button => button.querySelector('.am-event-time')!.textContent)).toEqual(['2 de nov. – 4 de nov.', 'Dia todo', '09:00 – 10:30']);
        expect(listed()).toEqual(['Curso', 'Feriado', 'Consulta']);
        expect(buttons[2].querySelector('.am-event-description')!.textContent).toBe('Sala 2');
        expect(calendar?.value()).toBe('2026-11-03');
    });

    it('calls onEventClick with the object given', () => {
        const onEventClick = vi.fn();
        const visit: Visit = { id: 7, start: '2026-11-15T10:00', title: 'Visita' };
        create({ events: [visit], onEventClick });
        container.querySelector<HTMLButtonElement>('.am-events-list button')!.click();
        expect(onEventClick.mock.calls[0][0]).toBe(visit);
    });

    it('writes titles as text and the color as a custom property', () => {
        create({ events: [{ id: 1, start: '2026-11-15', title: '<b>x</b>', color: '#c00' }] });
        expect(cell('2026-11-15').querySelector('.am-event b')).toBeNull();
        expect(titles('2026-11-15')).toEqual(['<b>x</b>']);
        expect((cell('2026-11-15').querySelector('.am-event') as HTMLElement).style.getPropertyValue('--am-event-color')).toBe('#c00');
        expect(listed()).toEqual(['<b>x</b>']);
    });

    it('update with new events redraws the cells and the list and keeps the focus', () => {
        const handle = create();
        (cell('2026-11-15') as HTMLElement).focus();
        handle.update({ events: [{ id: 1, start: '2026-11-15', title: 'Novo' }] });
        expect(titles('2026-11-15')).toEqual(['Novo']);
        expect(listed()).toEqual(['Novo']);
        expect(document.activeElement).toBe(cell('2026-11-15'));
    });

    it('an update from onEventClick keeps the focus in the list', () => {
        const events: Visit[] = [{ id: 1, start: '2026-11-15T09:00', title: 'A' }, { id: 2, start: '2026-11-15T10:00', title: 'B' }];
        const handle = create({ events, onEventClick: () => handle.update({ events: [...events] }) });
        const second = container.querySelectorAll<HTMLButtonElement>('.am-events-list button')[1];
        second.focus();
        second.click();
        expect(document.activeElement).toBe(container.querySelectorAll('.am-events-list button')[1]);
        handle.update({ events: [] });
        expect(document.activeElement?.getAttribute('data-am-date')).toBe('2026-11-15');
    });

    it('lists the selected day after the month changes, from all the events', () => {
        const events: Visit[] = [{ id: 1, start: '2026-11-10', title: 'Dez' }];
        const handle = create({ value: '2026-11-10', events });
        container.querySelector<HTMLButtonElement>('.am-calendar-next')!.click();
        handle.update({ events: [...events] });
        expect(listed()).toEqual(['Dez']);
        calendar?.destroy();
        container.replaceChildren();
        create({ month: '2026-12', value: '2026-11-10', events });
        expect(listed()).toEqual(['Dez']);
    });

    it('an update inside onMonthChange keeps the day picked in the next month', () => {
        const events: Visit[] = [{ id: 1, start: '2026-12-01', title: 'Um' }];
        const handle: CalendarHandle<Visit> = create({ events, onMonthChange: () => handle.update({ events }) });
        cell('2026-12-01').click();
        expect(handle.value()).toBe('2026-12-01');
        expect(cell('2026-12-01').getAttribute('aria-selected')).toBe('true');
    });

    it('ignores an invalid month in update and an hour out of range', () => {
        const handle = create({ events: [{ id: 1, start: '2026-11-15T25:99', title: 'X' }] });
        handle.update({ month: '' });
        handle.update({ month: '2026-13' });
        expect(titles('2026-11-15')).toEqual(['X']);
        expect(container.querySelector('.am-event-time')!.textContent).toBe('All day');
    });

    it('gives the range on screen and calls onMonthChange with it; the new month shows its events', () => {
        const onMonthChange = vi.fn();
        const handle = create({ onMonthChange, events: [{ id: 1, start: '2026-12-15', title: 'Natal' }] });
        expect(handle.range()).toEqual({ month: '2026-11', first: '2026-10-26', last: '2026-12-06' });
        container.querySelector<HTMLButtonElement>('.am-calendar-next')!.click();
        expect(onMonthChange).toHaveBeenLastCalledWith({ month: '2026-12', first: '2026-11-30', last: '2027-01-03' });
        expect(titles('2026-12-15')).toEqual(['Natal']);
    });

    it('destroy removes what it created', () => {
        create().destroy();
        calendar = undefined;
        expect(container.children).toHaveLength(0);
        expect(container.classList.contains('am-events')).toBe(false);
    });
});

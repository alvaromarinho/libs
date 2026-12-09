import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildConfig, createWeekGrid, daysOf, isBreak, layoutDay, slotsOf, toMinutes, toTime, weekStart } from './week-grid';
import type { WeekGridHandle, WeekGridOptions } from './week-grid';
import type { CalendarEvent } from './calendar';

const DAY = '2026-12-02';

function event(start: string, end: string | undefined, title = 'E'): CalendarEvent {
    return { start, end, title };
}

describe('times', () => {

    it('reads HH:mm, and 24:00 only when allowed', () => {
        expect(toMinutes('08:30')).toBe(510);
        expect(toMinutes('24:00')).toBeNull();
        expect(toMinutes('24:00', true)).toBe(1440);
        expect(toMinutes('24:30', true)).toBeNull();
        expect(toMinutes('8:00')).toBeNull();
        expect(toMinutes('12:60')).toBeNull();
        expect(toMinutes(null)).toBeNull();
    });

    it('writes HH:mm', () => {
        expect(toTime(510)).toBe('08:30');
        expect(toTime(0)).toBe('00:00');
    });

});

describe('buildConfig', () => {

    it('defaults to the whole day in 30 minutes', () => {
        const config = buildConfig({});
        expect(config).toEqual({ slotMinutes: 30, startMin: 0, endMin: 1440, breaks: [] });
        expect(slotsOf(config).length).toBe(48);
    });

    it('cuts the rows to [startHour, endHour) and combines with slotMinutes', () => {
        const config = buildConfig({ startHour: '07:00', endHour: '13:00', slotMinutes: 60 });
        expect(slotsOf(config)).toEqual([420, 480, 540, 600, 660, 720]);
    });

    it('falls back and warns for each invalid option', () => {
        const warn = vi.fn();
        const config = buildConfig({ slotMinutes: 17, startHour: '8:00', endHour: '25:00' }, warn);
        expect(config).toMatchObject({ slotMinutes: 30, startMin: 0, endMin: 1440 });
        expect(warn).toHaveBeenCalledTimes(3);
    });

    it('rejects an hour that is not on a slot and a start after the end', () => {
        const warn = vi.fn();
        expect(buildConfig({ startHour: '08:10' }, warn).startMin).toBe(0);
        expect(buildConfig({ startHour: '12:00', endHour: '10:00' }, warn)).toMatchObject({ startMin: 0, endMin: 1440 });
        expect(warn).toHaveBeenCalledTimes(2);
    });

    it('keeps the valid breaks and warns for the others', () => {
        const warn = vi.fn();
        const config = buildConfig({ breakHours: [{ start: '12:10', end: '13:00' }, { start: '15:00', end: '14:00' }, { start: '10:00', end: '11:00' }, { start: '23:00', end: '24:00' }] }, warn);
        expect(config.breaks).toEqual([[600, 660], [1380, 1440]]);
        expect(warn).toHaveBeenCalledTimes(2);
        expect(isBreak(config, 600)).toBe(true);
        expect(isBreak(config, 630)).toBe(true);
        expect(isBreak(config, 660)).toBe(false);
    });

});

describe('layoutDay', () => {
    const config = buildConfig({});

    it('places a same-day event and gives an open one a slot', () => {
        const layout = layoutDay([event(`${DAY}T09:00`, `${DAY}T10:30`), event(`${DAY}T14:00`, undefined)], DAY, config);
        expect(layout.timed.map(item => [item.from, item.to])).toEqual([[540, 630], [840, 870]]);
    });

    it('takes an end before or at the start as an open event', () => {
        const layout = layoutDay([event(`${DAY}T09:00`, `${DAY}T09:00`)], DAY, config);
        expect(layout.timed[0]).toMatchObject({ from: 540, to: 570 });
    });

    it('sends a date alone to the all-day row, on every day up to the end date', () => {
        const feriado = event('2026-12-01', '2026-12-03');
        expect(layoutDay([feriado], '2026-12-01', config).allDay).toEqual([feriado]);
        expect(layoutDay([feriado], '2026-12-03', config).allDay).toEqual([feriado]);
        expect(layoutDay([feriado], '2026-12-04', config).allDay).toEqual([]);
    });

    it('splits a timed event across days: start day to midnight, middle days all day, end day from 00:00', () => {
        const trip = event('2026-12-01T19:00', '2026-12-03T21:00');
        expect(layoutDay([trip], '2026-12-01', config).timed[0]).toMatchObject({ from: 1140, to: 1440 });
        expect(layoutDay([trip], '2026-12-02', config).allDay).toEqual([trip]);
        expect(layoutDay([trip], '2026-12-03', config).timed[0]).toMatchObject({ from: 0, to: 1260 });
    });

    it('ends at 00:00 of the last day without taking that day', () => {
        const night = event('2026-12-01T22:00', '2026-12-02T00:00');
        expect(layoutDay([night], '2026-12-02', config)).toEqual({ allDay: [], timed: [] });
    });

    it('takes a date alone as the end for the whole last day', () => {
        const trip = event('2026-12-01T19:00', '2026-12-03');
        expect(layoutDay([trip], '2026-12-03', config).allDay).toEqual([trip]);
    });

    it('cuts to the visible hours and drops what is outside them', () => {
        const range = buildConfig({ startHour: '08:00', endHour: '12:00' });
        const early = layoutDay([event(`${DAY}T06:00`, `${DAY}T09:00`)], DAY, range).timed[0];
        expect(early).toMatchObject({ from: 480, to: 540, cutStart: true, cutEnd: false });
        const late = layoutDay([event(`${DAY}T11:00`, `${DAY}T14:00`)], DAY, range).timed[0];
        expect(late).toMatchObject({ from: 660, to: 720, cutStart: false, cutEnd: true });
        expect(layoutDay([event(`${DAY}T13:00`, `${DAY}T14:00`)], DAY, range).timed).toEqual([]);
    });

    it('puts overlapping events side by side and frees the columns after the group', () => {
        const a = event(`${DAY}T09:00`, `${DAY}T12:00`, 'A');
        const b = event(`${DAY}T10:00`, `${DAY}T11:00`, 'B');
        const c = event(`${DAY}T10:30`, `${DAY}T12:30`, 'C');
        const d = event(`${DAY}T14:00`, `${DAY}T15:00`, 'D');
        const items = layoutDay([d, c, b, a], DAY, config).timed;
        const by = (title: string) => items.find(item => item.event.title === title)!;
        expect([by('A').column, by('B').column, by('C').column]).toEqual([0, 1, 2]);
        expect([by('A').columns, by('B').columns, by('C').columns]).toEqual([3, 3, 3]);
        expect([by('D').column, by('D').columns]).toEqual([0, 1]);
    });

    it('reuses the column of an event that ended', () => {
        const items = layoutDay([event(`${DAY}T09:00`, `${DAY}T10:00`, 'A'), event(`${DAY}T09:30`, `${DAY}T11:00`, 'B'), event(`${DAY}T10:00`, `${DAY}T10:30`, 'C')], DAY, config).timed;
        const by = (title: string) => items.find(item => item.event.title === title)!;
        expect([by('A').column, by('B').column, by('C').column]).toEqual([0, 1, 0]);
    });

    it('closes the group when an event starts as the last one ends, so it takes the whole width', () => {
        const items = layoutDay([event(`${DAY}T09:00`, `${DAY}T10:00`, 'A'), event(`${DAY}T09:30`, `${DAY}T10:00`, 'B'), event(`${DAY}T10:00`, `${DAY}T11:00`, 'C')], DAY, config).timed;
        const by = (title: string) => items.find(item => item.event.title === title)!;
        expect([by('A').columns, by('B').columns, by('C').columns]).toEqual([2, 2, 1]);
    });

    it('gives the same columns whatever the order of events', () => {
        const events = [event(`${DAY}T09:00`, `${DAY}T10:00`, 'A'), event(`${DAY}T09:00`, `${DAY}T11:00`, 'B'), event(`${DAY}T09:30`, `${DAY}T10:30`, 'C')];
        const columns = (list: CalendarEvent[]) => layoutDay(list, DAY, config).timed.map(item => [item.event.title, item.column]);
        expect(columns([...events].reverse())).toEqual(columns(events));
    });

    it('ignores an event with a start that is not a date', () => {
        expect(layoutDay([event('amanhã', undefined)], DAY, config)).toEqual({ allDay: [], timed: [] });
    });

});

describe('days', () => {

    it('starts the week on the given day', () => {
        expect(weekStart('2026-12-02', 7)).toBe('2026-11-29');
        expect(weekStart('2026-12-02', 1)).toBe('2026-11-30');
        expect(weekStart('2026-11-29', 7)).toBe('2026-11-29');
        expect(daysOf('2026-12-02', 'week', 7)).toHaveLength(7);
        expect(daysOf('2026-12-02', 'day', 7)).toEqual(['2026-12-02']);
    });

});

describe('createWeekGrid', () => {
    let host: HTMLDivElement;
    let grid: WeekGridHandle<CalendarEvent>;

    const create = (options: Partial<WeekGridOptions<CalendarEvent>> = {}): WeekGridHandle<CalendarEvent> => {
        grid = createWeekGrid(host, { today: DAY, locale: 'pt-BR', firstDay: 7, startHour: '08:00', endHour: '12:00', ...options });
        return grid;
    };
    const cell = (day: string, minute: number): HTMLElement => host.querySelector<HTMLElement>(`[data-am-day="${day}"][data-am-minute="${minute}"]`)!;
    const key = (target: Element, k: string): void => {
        target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    };

    beforeEach(() => {
        host = document.createElement('div');
        document.body.append(host);
    });

    afterEach(() => {
        grid?.destroy();
        host.remove();
    });

    it('names the corner above the hours', () => {
        create({ labels: { time: 'Hora' } });
        expect(host.querySelector('.am-week-corner')!.textContent).toBe('Hora');
    });

    it('draws the week with a column per day and a row per slot', () => {
        create();
        expect(host.querySelectorAll('.am-week-day')).toHaveLength(7);
        expect(host.querySelectorAll('.am-week-slot')).toHaveLength(8);
        expect(host.querySelectorAll('.am-week-cell')).toHaveLength(56);
        expect(grid.range()).toEqual({ start: '2026-11-29', end: '2026-12-05' });
        expect(host.querySelector('[aria-current="date"]')?.getAttribute('aria-label')).toContain('2 de dezembro');
    });

    it('draws a single day in day view', () => {
        create({ view: 'day' });
        expect(host.querySelectorAll('.am-week-day')).toHaveLength(1);
        expect(grid.range()).toEqual({ start: DAY, end: DAY });
    });

    it('is one tab stop: only the active slot has tabindex 0', () => {
        create();
        expect(host.querySelectorAll('.am-week-cell[tabindex="0"]')).toHaveLength(1);
        expect(host.querySelector('.am-week-cell[tabindex="0"]')).toBe(cell(DAY, 480));
    });

    it('moves with the arrows, Home and End, and stops at the edges', () => {
        create();
        cell(DAY, 480).focus();
        key(document.activeElement!, 'ArrowDown');
        expect(document.activeElement).toBe(cell(DAY, 510));
        key(document.activeElement!, 'ArrowRight');
        expect(document.activeElement).toBe(cell('2026-12-03', 510));
        key(document.activeElement!, 'End');
        expect(document.activeElement).toBe(cell('2026-12-05', 510));
        key(document.activeElement!, 'ArrowRight');
        expect(document.activeElement).toBe(cell('2026-12-05', 510));
        key(document.activeElement!, 'Home');
        expect(document.activeElement).toBe(cell('2026-11-29', 510));
        key(document.activeElement!, 'ArrowUp');
        key(document.activeElement!, 'ArrowUp');
        expect(document.activeElement).toBe(cell('2026-11-29', 480));
        expect(host.querySelectorAll('.am-week-cell[tabindex="0"]')).toHaveLength(1);
    });

    it('PageDown and PageUp change the range, keep the focus and tell the host', () => {
        const onRangeChange = vi.fn();
        create({ onRangeChange });
        cell(DAY, 480).focus();
        key(document.activeElement!, 'PageDown');
        expect(onRangeChange).toHaveBeenLastCalledWith({ start: '2026-12-06', end: '2026-12-12' });
        expect((document.activeElement as HTMLElement).dataset['amDay']).toBe('2026-12-09');
        key(document.activeElement!, 'PageUp');
        expect(onRangeChange).toHaveBeenLastCalledWith({ start: '2026-11-29', end: '2026-12-05' });
    });

    it('buttons go back, forward and to today, one day at a time in day view', () => {
        const onRangeChange = vi.fn();
        create({ onRangeChange, view: 'day' });
        host.querySelector<HTMLButtonElement>('.am-week-next')!.click();
        expect(onRangeChange).toHaveBeenLastCalledWith({ start: '2026-12-03', end: '2026-12-03' });
        host.querySelector<HTMLButtonElement>('.am-week-prev')!.click();
        host.querySelector<HTMLButtonElement>('.am-week-prev')!.click();
        expect(grid.range().start).toBe('2026-12-01');
        host.querySelector<HTMLButtonElement>('.am-week-today')!.click();
        expect(grid.range().start).toBe(DAY);
    });

    it('has no buttons with showButtons false, and puts the header node in the toolbar', () => {
        const legend = document.createElement('span');
        legend.className = 'legend';
        create({ showButtons: false, header: legend });
        expect(host.querySelector('.am-week-prev, .am-week-today, .am-week-next')).toBeNull();
        expect(host.querySelector('.am-week-toolbar')?.firstElementChild).toBe(legend);
    });

    it('update({ start }) re-anchors and tells the host; the same range does not', () => {
        const onRangeChange = vi.fn();
        create({ onRangeChange });
        grid.update({ start: '2026-12-20' });
        expect(onRangeChange).toHaveBeenCalledTimes(1);
        expect(onRangeChange).toHaveBeenLastCalledWith({ start: '2026-12-20', end: '2026-12-26' });
        grid.update({ start: '2026-12-22' });
        expect(onRangeChange).toHaveBeenCalledTimes(1);
        grid.update({ events: [] });
        expect(onRangeChange).toHaveBeenCalledTimes(1);
    });

    it('update({ view }) keeps today when it was on screen and tells the host', () => {
        const onRangeChange = vi.fn();
        create({ onRangeChange, start: '2026-12-04' });
        grid.update({ view: 'day' });
        expect(grid.range()).toEqual({ start: DAY, end: DAY });
        expect(onRangeChange).toHaveBeenLastCalledWith({ start: DAY, end: DAY });
        grid.update({ view: 'week' });
        expect(grid.range()).toEqual({ start: '2026-11-29', end: '2026-12-05' });
    });

    it('does not call onRangeChange on creation', () => {
        const onRangeChange = vi.fn();
        create({ onRangeChange });
        expect(onRangeChange).not.toHaveBeenCalled();
    });

    it('places an event as a button in the slot it starts, with position tokens', () => {
        create({ events: [{ start: `${DAY}T09:15`, end: `${DAY}T11:15`, title: 'Reunião', color: '#198754' }] });
        const button = cell(DAY, 540).querySelector<HTMLButtonElement>('.am-week-event')!;
        expect(button.style.getPropertyValue('--am-top')).toBe('0.5');
        expect(button.style.getPropertyValue('--am-span')).toBe('4');
        expect(button.style.getPropertyValue('--am-event-color')).toBe('#198754');
        expect(button.getAttribute('aria-label')).toBe('Reunião, 09:15 – 11:15');
        expect(button.textContent).toContain('Reunião');
    });

    it('names a multi-day event with the date of each end, not the times alone', () => {
        create({ events: [{ start: '2026-12-01T11:00', end: '2026-12-03T09:00', title: 'Congresso' }] });
        const label = host.querySelector('.am-week-event')!.getAttribute('aria-label')!;
        expect(label).toBe('Congresso, 1 de dez., 11:00 – 3 de dez., 09:00');
        expect(host.querySelector('.am-week-event .am-event-time')?.textContent).toBe('1 de dez., 11:00 – 3 de dez., 09:00');
    });

    it('puts an event that starts before the first row in the first row', () => {
        create({ events: [{ start: `${DAY}T06:00`, end: `${DAY}T09:00`, title: 'Plantão' }] });
        const button = cell(DAY, 480).querySelector<HTMLButtonElement>('.am-week-event')!;
        expect(button.style.getPropertyValue('--am-span')).toBe('2');
    });

    it('lists the all-day events in their own row', () => {
        create({ events: [{ start: '2026-12-01', end: '2026-12-03', title: 'Feriado' }] });
        const boxes = [...host.querySelectorAll('.am-week-allday-cell')].map(box => box.querySelectorAll('.am-event').length);
        expect(boxes).toEqual([0, 0, 1, 1, 1, 0, 0]);
    });

    it('calls onEventClick with the object given, and not onSlotClick', () => {
        const onEventClick = vi.fn();
        const onSlotClick = vi.fn();
        const given = { start: `${DAY}T09:00`, end: `${DAY}T10:00`, title: 'Consulta' };
        create({ events: [given], onEventClick, onSlotClick });
        cell(DAY, 540).querySelector<HTMLButtonElement>('.am-week-event')!.click();
        expect(onEventClick.mock.calls[0][0]).toBe(given);
        expect(onSlotClick).not.toHaveBeenCalled();
    });

    it('Enter on an event belongs to the event, not to the slot under it', () => {
        const onSlotClick = vi.fn();
        create({ events: [{ start: `${DAY}T09:00`, end: `${DAY}T10:00`, title: 'Consulta' }], onSlotClick });
        key(cell(DAY, 540).querySelector('.am-week-event')!, 'Enter');
        expect(onSlotClick).not.toHaveBeenCalled();
    });

    it('a click or Enter on a free slot calls onSlotClick with the day and time', () => {
        const onSlotClick = vi.fn();
        create({ onSlotClick });
        cell('2026-12-03', 570).click();
        expect(onSlotClick).toHaveBeenLastCalledWith({ day: '2026-12-03', time: '09:30' });
        key(cell('2026-12-03', 570), ' ');
        expect(onSlotClick).toHaveBeenCalledTimes(2);
        expect((document.activeElement as HTMLElement).dataset['amMinute']).toBe('570');
    });

    it('marks the break slots as disabled, keeps them focusable and does not call onSlotClick', () => {
        const onSlotClick = vi.fn();
        create({ breakHours: [{ start: '10:00', end: '11:00' }], onSlotClick });
        const slot = cell(DAY, 600);
        expect(slot.getAttribute('aria-disabled')).toBe('true');
        expect(cell(DAY, 660).hasAttribute('aria-disabled')).toBe(false);
        slot.click();
        key(slot, 'Enter');
        expect(onSlotClick).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(slot);
    });

    it('an event inside a break still shows', () => {
        create({ breakHours: [{ start: '10:00', end: '11:00' }], events: [{ start: `${DAY}T10:00`, end: `${DAY}T10:30`, title: 'Plantão' }] });
        expect(cell(DAY, 600).querySelectorAll('.am-week-event')).toHaveLength(1);
    });

    it('loading puts a status in the flow in place of the grid, and the grid comes back', () => {
        create({ loading: true });
        const status = host.querySelector<HTMLElement>('.am-week-loading')!;
        expect(status.getAttribute('role')).toBe('status');
        expect(status.hidden).toBe(false);
        expect(host.getAttribute('aria-busy')).toBe('true');
        expect(host.querySelector<HTMLElement>('.am-week-scroll')!.hidden).toBe(true);
        grid.update({ loading: false });
        expect(status.hidden).toBe(true);
        expect(host.getAttribute('aria-busy')).toBe('false');
        expect(host.querySelector<HTMLElement>('.am-week-scroll')!.hidden).toBe(false);
    });

    it('an update of the hours redraws the rows and warns once for an invalid one', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        create();
        grid.update({ startHour: '09:00', endHour: '11:00' });
        expect(host.querySelectorAll('.am-week-slot')).toHaveLength(4);
        grid.update({ slotMinutes: 17 });
        grid.update({ slotMinutes: 17, events: [] });
        expect(host.querySelectorAll('.am-week-slot')).toHaveLength(4);
        expect(warn).toHaveBeenCalledTimes(1);
        warn.mockRestore();
    });

    it('does not mutate the events and writes their text as text', () => {
        const given = { start: `${DAY}T09:00`, end: `${DAY}T10:00`, title: '<b>x</b>' };
        const copy = { ...given };
        create({ events: [given] });
        expect(given).toEqual(copy);
        expect(host.querySelector('.am-week-event b')).toBeNull();
        expect(host.querySelector('.am-week-event')?.textContent).toContain('<b>x</b>');
    });

    it('destroy removes what it made', () => {
        create();
        grid.destroy();
        expect(host.children).toHaveLength(0);
        expect(host.classList.contains('am-week')).toBe(false);
    });


    it('gives a short event the free slots up to the next one, so it never grows over it', () => {
        create({ events: [
            { start: `${DAY}T09:00`, end: `${DAY}T09:15`, title: 'A' },
            { start: `${DAY}T10:00`, end: `${DAY}T10:30`, title: 'B' },
            { start: `${DAY}T10:30`, end: `${DAY}T11:00`, title: 'C' },
        ] });
        const rooms = [...host.querySelectorAll<HTMLElement>('.am-week-event')].map(button => button.style.getPropertyValue('--am-room'));
        expect(rooms.slice(0, 2)).toEqual(['2', '1']);
    });
});

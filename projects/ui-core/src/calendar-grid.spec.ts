import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, addMonths, clampDate, createCalendarGrid, firstDayOfWeek, isDate, monthWeeks, moveDate, today, weekday } from './calendar-grid';
import type { CalendarGridHandle } from './calendar-grid';

describe('dates as strings', () => {

    it('accepts only real dates', () => {
        expect(isDate('2024-02-29')).toBe(true);
        expect(isDate('2023-02-29')).toBe(false);
        expect(isDate('2100-02-29')).toBe(false);
        expect(isDate('2000-02-29')).toBe(true);
        expect(isDate('2026-13-01')).toBe(false);
        expect(isDate('2026-1-01')).toBe(false);
        expect(isDate(null)).toBe(false);
    });

    it('adds days across months and years', () => {
        expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
        expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
        expect(addDays('2026-11-30', -30)).toBe('2026-10-31');
    });

    it('adds months, ending on the last day when the day does not exist', () => {
        expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
        expect(addMonths('2023-01-31', 1)).toBe('2023-02-28');
        expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
        expect(addMonths('2026-01-15', -1)).toBe('2025-12-15');
        expect(addMonths('2024-02-29', 12)).toBe('2025-02-28');
    });

    it('keeps years 0 to 99 as they are', () => {
        expect(isDate('0000-02-29')).toBe(true);
        expect(addDays('0099-12-31', 1)).toBe('0100-01-01');
        expect(monthWeeks('0020-05', 1).flat()).toContain('0020-05-31');
    });

    it('gives the ISO weekday', () => {
        expect(weekday('2024-01-01')).toBe(1);
        expect(weekday('2026-11-29')).toBe(7);
        expect(weekday('2026-11-28')).toBe(6);
    });

    it('clamps to the bounds and ignores invalid ones', () => {
        expect(clampDate('2026-01-01', '2026-02-01', null)).toBe('2026-02-01');
        expect(clampDate('2026-03-01', null, '2026-02-10')).toBe('2026-02-10');
        expect(clampDate('2026-03-01', 'x', '')).toBe('2026-03-01');
    });

    it('reads today in local time, not UTC', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 10, 30, 23, 30));
        expect(today()).toBe('2026-11-30');
        vi.useRealTimers();
    });
});

describe('firstDayOfWeek', () => {
    const original = Object.getOwnPropertyDescriptors(Intl.Locale.prototype);
    const proto = Intl.Locale.prototype as unknown as Record<string, unknown>;

    const weekInfo = (firstDay: number | undefined): void => {
        Object.defineProperty(Intl.Locale.prototype, 'getWeekInfo', { value: firstDay ? () => ({ firstDay }) : undefined, configurable: true });
        Object.defineProperty(Intl.Locale.prototype, 'weekInfo', { get: () => undefined, configurable: true });
    };

    afterEach(() => {
        for (const key of ['getWeekInfo', 'weekInfo']) {
            if (original[key]) {
                Object.defineProperty(Intl.Locale.prototype, key, original[key]);
            } else {
                delete proto[key];
            }
        }
    });

    it('uses the region when the engine has no week info', () => {
        weekInfo(undefined);
        expect(firstDayOfWeek('pt-BR')).toBe(7);
        expect(firstDayOfWeek('en-US')).toBe(7);
        expect(firstDayOfWeek('fr-FR')).toBe(1);
        expect(firstDayOfWeek('de')).toBe(1);
        expect(firstDayOfWeek('ar-EG')).toBe(6);
    });

    it('prefers the engine week info', () => {
        weekInfo(3);
        expect(firstDayOfWeek('pt-BR')).toBe(3);
    });

    it('falls back to Monday on an invalid tag', () => {
        expect(firstDayOfWeek('not a tag!')).toBe(1);
    });
});

describe('monthWeeks', () => {

    it('fills whole weeks from the first day of the week', () => {
        const weeks = monthWeeks('2026-11', 7);
        expect(weeks[0][0]).toBe('2026-11-01');
        expect(weeks.at(-1)!.at(-1)).toBe('2026-12-05');
        expect(weeks).toHaveLength(5);
    });

    it('starts with Monday when asked', () => {
        const weeks = monthWeeks('2026-11', 1);
        expect(weeks[0][0]).toBe('2026-10-26');
        expect(weeks).toHaveLength(6);
    });

    it('fits February in four weeks when it starts on the first day', () => {
        expect(monthWeeks('2026-02', 7)).toHaveLength(4);
        expect(monthWeeks('2027-02', 1)).toHaveLength(4);
    });

    it('covers leap February', () => {
        expect(monthWeeks('2024-02', 1).flat()).toContain('2024-02-29');
    });
});

describe('moveDate', () => {

    it('moves by day and week', () => {
        expect(moveDate('2026-11-30', 'ArrowRight')).toBe('2026-12-01');
        expect(moveDate('2026-11-01', 'ArrowLeft')).toBe('2026-10-31');
        expect(moveDate('2026-11-30', 'ArrowUp')).toBe('2026-11-23');
        expect(moveDate('2026-11-30', 'ArrowDown')).toBe('2026-12-07');
    });

    it('swaps left and right in RTL', () => {
        expect(moveDate('2026-11-30', 'ArrowRight', { rtl: true })).toBe('2026-11-29');
    });

    it('goes to the start and end of the week by firstDay', () => {
        expect(moveDate('2026-11-25', 'Home', { firstDay: 7 })).toBe('2026-11-22');
        expect(moveDate('2026-11-25', 'End', { firstDay: 7 })).toBe('2026-11-28');
        expect(moveDate('2026-11-25', 'Home', { firstDay: 1 })).toBe('2026-11-23');
        expect(moveDate('2026-11-22', 'End', { firstDay: 1 })).toBe('2026-11-22');
    });

    it('moves a month or a year with PageUp/PageDown', () => {
        expect(moveDate('2026-03-31', 'PageUp')).toBe('2026-02-28');
        expect(moveDate('2024-02-29', 'PageDown', { shift: true })).toBe('2025-02-28');
        expect(moveDate('2026-11-30', 'Tab')).toBeNull();
    });
});

describe('createCalendarGrid', () => {
    let container: HTMLDivElement;
    let grid: CalendarGridHandle;

    const cell = (date: string): HTMLTableCellElement => container.querySelector<HTMLTableCellElement>(`td[data-am-date="${date}"]`)!;
    const title = (): string => container.querySelector('.am-calendar-title')!.textContent!;
    const key = (k: string, init: KeyboardEventInit = {}): void => {
        (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...init }));
    };

    beforeEach(() => {
        container = document.createElement('div');
        document.body.append(container);
    });

    afterEach(() => {
        grid?.destroy();
        container.remove();
    });

    it('renders the month as an ARIA grid labelled by the title', () => {
        grid = createCalendarGrid(container, { locale: 'pt-BR', firstDay: 7, today: '2026-11-30' });
        const table = container.querySelector('table')!;
        expect(table.getAttribute('role')).toBe('grid');
        expect(table.getAttribute('aria-labelledby')).toBe(container.querySelector('.am-calendar-title')!.id);
        expect(title()).toBe('novembro de 2026');
        expect(container.querySelectorAll('th')).toHaveLength(7);
        expect(container.querySelector('th')!.abbr).toBe('domingo');
        expect(container.querySelectorAll('tbody td')).toHaveLength(35);
    });

    it('marks today, the selected day and the days of other months', () => {
        grid = createCalendarGrid(container, { value: '2026-11-10', today: '2026-11-30', firstDay: 7 });
        expect(cell('2026-11-30').getAttribute('aria-current')).toBe('date');
        expect(cell('2026-11-10').getAttribute('aria-selected')).toBe('true');
        expect(container.querySelectorAll('[aria-selected]')).toHaveLength(1);
        expect(cell('2026-12-01').hasAttribute('data-am-outside')).toBe(true);
        expect(cell('2026-11-01').hasAttribute('data-am-outside')).toBe(false);
    });

    it('keeps a single day in the tab order: the selected one, else today, else the first', () => {
        grid = createCalendarGrid(container, { value: '2026-11-10', today: '2026-11-30' });
        expect(container.querySelectorAll('td[tabindex="0"]')).toHaveLength(1);
        expect(cell('2026-11-10').tabIndex).toBe(0);
        grid.update({ value: null, month: '2026-12' });
        expect(cell('2026-12-01').tabIndex).toBe(0);
        grid.update({ month: '2026-11' });
        expect(cell('2026-11-30').tabIndex).toBe(0);
    });

    it('selects on click and calls onSelect', () => {
        const onSelect = vi.fn();
        grid = createCalendarGrid(container, { today: '2026-11-30', onSelect });
        cell('2026-11-12').click();
        expect(onSelect).toHaveBeenCalledWith('2026-11-12');
        expect(cell('2026-11-12').getAttribute('aria-selected')).toBe('true');
    });

    it('the new month slides in from its side, and not with reduced motion', () => {
        const animate = vi.fn();
        let reduce = false;
        HTMLElement.prototype.animate = animate;
        vi.stubGlobal('matchMedia', () => ({ matches: reduce }));
        grid = createCalendarGrid(container, { today: '2026-11-30' });
        expect(animate).not.toHaveBeenCalled();
        container.querySelector<HTMLButtonElement>('.am-calendar-next')!.click();
        container.querySelector<HTMLButtonElement>('.am-calendar-prev')!.click();
        const offsets = animate.mock.calls.map(call => call[0][0].translate);
        expect(offsets).toEqual(['0.75rem 0', '-0.75rem 0']);
        reduce = true;
        container.querySelector<HTMLButtonElement>('.am-calendar-next')!.click();
        expect(animate).toHaveBeenCalledTimes(2);
        delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
        vi.unstubAllGlobals();
    });

    it('moves to the month of a day outside it when selected', () => {
        const onMonthChange = vi.fn();
        grid = createCalendarGrid(container, { today: '2026-11-30', firstDay: 7, onMonthChange });
        cell('2026-12-02').click();
        expect(grid.month()).toBe('2026-12');
        expect(onMonthChange).toHaveBeenCalledWith('2026-12');
    });

    it('moves the focus with the keyboard and crosses months', () => {
        const onMonthChange = vi.fn();
        grid = createCalendarGrid(container, { today: '2026-11-30', locale: 'pt-BR', onMonthChange });
        grid.focus();
        expect(document.activeElement).toBe(cell('2026-11-30'));
        key('ArrowLeft');
        expect(document.activeElement).toBe(cell('2026-11-29'));
        key('ArrowDown');
        expect(grid.month()).toBe('2026-12');
        expect(document.activeElement).toBe(cell('2026-12-06'));
        expect(onMonthChange).toHaveBeenCalledWith('2026-12');
        key('PageUp', { shiftKey: true });
        expect(document.activeElement).toBe(cell('2025-12-06'));
        expect(title()).toBe('dezembro de 2025');
    });

    it('ends the weeks of December 9999', () => {
        expect(monthWeeks('9999-12', 1)).toHaveLength(5);
    });

    it('stops at December 9999: no next month and no day of year 10000', () => {
        grid = createCalendarGrid(container, { value: '9999-12-31', today: '2026-11-15' });
        expect(container.querySelector('.am-calendar-next')!.getAttribute('aria-disabled')).toBe('true');
        const after = [...container.querySelectorAll<HTMLElement>('td[data-am-date^="10000"]')];
        expect(after.length).toBeGreaterThan(0);
        expect(after.every(td => td.getAttribute('aria-disabled') === 'true')).toBe(true);
    });

    it('swaps the arrows inside dir="rtl"', () => {
        container.dir = 'rtl';
        grid = createCalendarGrid(container, { today: '2026-11-15' });
        grid.focus();
        key('ArrowRight');
        expect(document.activeElement).toBe(cell('2026-11-14'));
    });

    it('selects with Enter and Space', () => {
        const onSelect = vi.fn();
        grid = createCalendarGrid(container, { today: '2026-11-30', onSelect });
        grid.focus();
        key('ArrowLeft');
        key('Enter');
        expect(onSelect).toHaveBeenLastCalledWith('2026-11-29');
        key('ArrowLeft');
        key(' ');
        expect(onSelect).toHaveBeenLastCalledWith('2026-11-28');
        expect(document.activeElement).toBe(cell('2026-11-28'));
    });

    it('does not select or move past min and max', () => {
        const onSelect = vi.fn();
        grid = createCalendarGrid(container, { today: '2026-11-15', min: '2026-11-10', max: '2026-11-20', onSelect });
        expect(cell('2026-11-09').getAttribute('aria-disabled')).toBe('true');
        expect(cell('2026-11-10').hasAttribute('aria-disabled')).toBe(false);
        cell('2026-11-09').click();
        expect(onSelect).not.toHaveBeenCalled();
        grid.focus();
        key('ArrowDown');
        expect(document.activeElement).toBe(cell('2026-11-20'));
        key('PageDown');
        expect(grid.month()).toBe('2026-11');
        expect(document.activeElement).toBe(cell('2026-11-20'));
    });

    it('turns off the month buttons at the bounds without disabling them', () => {
        grid = createCalendarGrid(container, { today: '2026-11-15', min: '2026-11-01', max: '2026-12-31' });
        const previous = container.querySelector<HTMLButtonElement>('.am-calendar-prev')!;
        const next = container.querySelector<HTMLButtonElement>('.am-calendar-next')!;
        expect(previous.getAttribute('aria-disabled')).toBe('true');
        expect(previous.disabled).toBe(false);
        previous.click();
        expect(grid.month()).toBe('2026-11');
        next.click();
        expect(grid.month()).toBe('2026-12');
        expect(next.getAttribute('aria-disabled')).toBe('true');
        expect(previous.hasAttribute('aria-disabled')).toBe(false);
    });

    it('names the navigation buttons and each day', () => {
        grid = createCalendarGrid(container, { today: '2026-11-30', locale: 'pt-BR', labels: { previous: 'Mês anterior' } });
        expect(container.querySelector('.am-calendar-prev')!.getAttribute('aria-label')).toBe('Mês anterior');
        expect(container.querySelector('.am-calendar-next')!.getAttribute('aria-label')).toBe('Next month');
        expect(cell('2026-11-30').getAttribute('aria-label')).toBe('segunda-feira, 30 de novembro de 2026');
    });

    it('adds content from renderDay as text or node, never markup', () => {
        grid = createCalendarGrid(container, {
            today: '2026-11-30',
            renderDay: date => {
                if (date === '2026-11-03') {
                    return '<b>x</b>';
                }
                return null;
            },
        });
        expect(cell('2026-11-03').querySelector('.am-calendar-extra')!.textContent).toBe('<b>x</b>');
        expect(cell('2026-11-03').querySelector('b')).toBeNull();
        expect(cell('2026-11-04').querySelector('.am-calendar-extra')).toBeNull();
    });

    it('update syncs value, bounds and month from outside', () => {
        grid = createCalendarGrid(container, { today: '2026-11-30' });
        grid.update({ value: '2027-03-05' });
        expect(grid.month()).toBe('2027-03');
        expect(cell('2027-03-05').getAttribute('aria-selected')).toBe('true');
        grid.update({ max: '2027-03-04' });
        expect(cell('2027-03-05').getAttribute('aria-disabled')).toBe('true');
        expect(cell('2027-03-04').tabIndex).toBe(0);
    });

    it('keeps a tab stop when the month is outside min and max', () => {
        grid = createCalendarGrid(container, { today: '2026-11-30', min: '2027-01-10' });
        expect(container.querySelectorAll('td[tabindex="0"]')).toHaveLength(1);
        expect(cell('2026-11-30').tabIndex).toBe(0);
        expect(cell('2026-11-30').getAttribute('aria-disabled')).toBe('true');
        grid.update({ value: '2026-10-20' });
        expect(container.querySelectorAll('td[tabindex="0"]')).toHaveLength(1);
    });

    it('falls back to English on a malformed locale', () => {
        grid = createCalendarGrid(container, { today: '2026-11-30', locale: 'pt_BR' });
        expect(title()).toBe('November 2026');
    });

    it('update with the same value keeps the active day', () => {
        grid = createCalendarGrid(container, {
            value: '2026-11-10',
            today: '2026-11-30',
            onMonthChange: month => {
                grid.update({ value: '2026-11-10', month });
            },
        });
        cell('2026-11-30').focus();
        key('ArrowDown');
        expect(grid.month()).toBe('2026-12');
        expect(document.activeElement).toBe(cell('2026-12-07'));
    });

    it('the keyboard starts from the focused day', () => {
        const onSelect = vi.fn();
        grid = createCalendarGrid(container, { value: '2026-11-20', today: '2026-11-30', min: '2026-11-10', onSelect });
        cell('2026-11-05').focus();
        key('Enter');
        expect(onSelect).not.toHaveBeenCalled();
        key('ArrowRight');
        expect(document.activeElement).toBe(cell('2026-11-10'));
    });

    it('leaves keys with modifiers and keys from content inside a day to the browser', () => {
        const onSelect = vi.fn();
        grid = createCalendarGrid(container, {
            today: '2026-11-30',
            onSelect,
            renderDay: date => {
                if (date !== '2026-11-03') {
                    return null;
                }
                const link = document.createElement('a');
                link.href = '#evento';
                link.textContent = 'Evento';
                return link;
            },
        });
        cell('2026-11-30').focus();
        const alt = new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true });
        cell('2026-11-30').dispatchEvent(alt);
        expect(alt.defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(cell('2026-11-30'));
        const link = cell('2026-11-03').querySelector('a')!;
        link.focus();
        key('Enter');
        expect(onSelect).not.toHaveBeenCalled();
    });

    it('keeps the focus when crossing months inside a shadow root', () => {
        const inner = document.createElement('div');
        container.attachShadow({ mode: 'open' }).append(inner);
        grid = createCalendarGrid(inner, { today: '2026-11-30' });
        const day = (date: string): HTMLElement => inner.querySelector<HTMLElement>(`td[data-am-date="${date}"]`)!;
        day('2026-11-30').focus();
        day('2026-11-30').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        expect(container.shadowRoot!.activeElement).toBe(day('2026-12-01'));
    });

    it('destroy removes what it built', () => {
        grid = createCalendarGrid(container, { today: '2026-11-30' });
        grid.destroy();
        expect(container.children).toHaveLength(0);
        expect(container.classList.contains('am-calendar')).toBe(false);
    });

    it('tells the host when the title picks another month, and reset leaves the month list', () => {
        const onMonthChange = vi.fn();
        grid = createCalendarGrid(container, { month: '2026-12', onMonthChange });
        container.querySelector<HTMLButtonElement>('button.am-calendar-title')!.click();
        container.querySelector<HTMLElement>('td[data-am-value="2026-03"]')!.click();
        expect(onMonthChange).toHaveBeenCalledWith('2026-03');

        container.querySelector<HTMLButtonElement>('button.am-calendar-title')!.click();
        grid.reset();
        expect(container.querySelector('td[data-am-value]')).toBeNull();
        expect(container.querySelector<HTMLElement>('.am-calendar-grid')!.hidden).toBe(false);
    });
});

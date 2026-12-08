import { addDays, createCalendarGrid, firstDayOfWeek, isDate, monthWeeks, resolveLocale, toUtcDate, today } from './calendar-grid.js';
import type { CalendarGridHandle, Weekday } from './calendar-grid.js';

export interface CalendarEvent {
    /** `YYYY-MM-DD` for an all-day event, or `YYYY-MM-DDTHH:mm`. Read as written: no time zone. */
    start: string;
    /** Same format; the event shows on every day from `start` to `end`. */
    end?: string | null;
    title: string;
    /** Any CSS color; the skin uses it as `--am-event-color`. */
    color?: string | null;
    description?: string | null;
}

export interface CalendarLabels {
    previous: string;
    next: string;
    /** Added to the day's accessible name. */
    count: (count: number) => string;
    /** Shown in the cell when the day has more events than `maxPerDay`. */
    more: (count: number) => string;
    /** Shown in the list of a day with no events. */
    empty: string;
    allDay: string;
    previousYear: string;
    nextYear: string;
    previousYears: string;
    nextYears: string;
}

export interface CalendarRange {
    /** `YYYY-MM`. */
    month: string;
    /** First and last day on screen, with the days of the months around it. */
    first: string;
    last: string;
}

export interface CalendarOptions<T extends CalendarEvent> {
    events?: readonly T[];
    /** Selected day, `YYYY-MM-DD`. Default: `today`. */
    value?: string | null;
    month?: string | null;
    today?: string;
    locale?: string;
    firstDay?: Weekday;
    /** Events shown in a cell before the "+N". Default 3. */
    maxPerDay?: number;
    labels?: Partial<CalendarLabels>;
    onSelect?: (date: string) => void;
    /** Click or Enter on an event of the day's list, with the object given in `events`. */
    onEventClick?: (event: T, domEvent: MouseEvent) => void;
    /** The month changed: fetch the events of `first` to `last`. */
    onMonthChange?: (range: CalendarRange) => void;
}

export interface CalendarState<T extends CalendarEvent> {
    events?: readonly T[];
    value?: string | null;
    month?: string | null;
    today?: string;
}

export interface CalendarHandle<T extends CalendarEvent> {
    update(state: CalendarState<T>): void;
    /** Range on screen, for the first fetch. */
    range(): CalendarRange;
    /** Selected day, `YYYY-MM-DD`. */
    value(): string;
    destroy(): void;
}

const DEFAULT_LABELS: CalendarLabels = {
    previousYear: 'Previous year',
    nextYear: 'Next year',
    previousYears: 'Previous years',
    nextYears: 'Next years',
    previous: 'Previous month',
    next: 'Next month',
    count: count => (count === 1 ? '1 event' : `${count} events`),
    more: count => `+${count}`,
    empty: 'No events',
    allDay: 'All day',
};

let nextId = 0;

const TIME = /^\d{4}-\d{2}-\d{2}T(\d{2}):(\d{2})/;

/**
 * Month grid with events. The cells only show them (titles, or dots in a narrow container) and
 * add the count to the day's name; the selected day's events are listed below the grid as buttons.
 * Nothing in a cell takes the focus, so the grid keeps its single tab stop.
 */
export function createCalendar<T extends CalendarEvent>(container: HTMLElement, options: CalendarOptions<T> = {}): CalendarHandle<T> {
    const locale = resolveLocale(options.locale);
    const firstDay = options.firstDay ?? firstDayOfWeek(locale);
    const maxPerDay = Math.max(1, options.maxPerDay ?? 3);
    const labels: CalendarLabels = { ...DEFAULT_LABELS };
    Object.assign(labels, Object.fromEntries(Object.entries(options.labels ?? {}).filter(([, label]) => label !== undefined)));
    const dayFormat = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', calendar: 'gregory', timeZone: 'UTC' });
    const shortFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', calendar: 'gregory', timeZone: 'UTC' });
    const timeFormat = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', calendar: 'gregory', timeZone: 'UTC' });

    let events: readonly T[] = options.events ?? [];
    let todayDate = isDate(options.today) ? options.today : today();
    let value = isDate(options.value) ? options.value : todayDate;
    let byDay = new Map<string, T[]>();
    const buttons = new WeakMap<HTMLButtonElement, T>();

    const gridHost = document.createElement('div');
    const agenda = document.createElement('section');
    const heading = document.createElement('div');
    const list = document.createElement('ul');
    container.classList.add('am-events');
    gridHost.dataset['amEvents'] = '';
    agenda.className = 'am-events-day';
    heading.className = 'am-events-title';
    heading.id = `am-events-${++nextId}`;
    heading.setAttribute('aria-live', 'polite');
    agenda.setAttribute('aria-labelledby', heading.id);
    list.className = 'am-events-list';
    agenda.append(heading, list);
    container.append(gridHost, agenda);

    const firstMonth = isMonth(options.month) ? options.month : value.slice(0, 7);
    index(firstMonth);
    const grid: CalendarGridHandle = createCalendarGrid(gridHost, {
        value,
        month: firstMonth,
        today: todayDate,
        locale,
        firstDay,
        labels: { previous: labels.previous, next: labels.next, previousYear: labels.previousYear, nextYear: labels.nextYear, previousYears: labels.previousYears, nextYears: labels.nextYears },
        renderDay,
        describeDay,
        onSelect: date => {
            value = date;
            renderList();
            options.onSelect?.(date);
        },
        onMonthChange: month => {
            index(month);
            grid.update({ month });
            options.onMonthChange?.(range(month));
        },
    });
    list.addEventListener('click', onClick);
    renderList();

    // ---------- days and events ----------

    function range(month: string): CalendarRange {
        const weeks = monthWeeks(month, firstDay);
        return { month, first: weeks[0][0], last: weeks[weeks.length - 1][6] };
    }

    /** Events of each day on screen, sorted by start. */
    function index(month: string): void {
        const { first, last } = range(month);
        byDay = new Map();
        for (const event of events) {
            const start = event.start?.slice(0, 10);
            if (!isDate(start)) {
                continue;
            }
            const end = lastDay(event, start);
            for (let day = start < first ? first : start; day <= end && day <= last; day = addDays(day, 1)) {
                const dayEvents = byDay.get(day) ?? [];
                dayEvents.push(event);
                byDay.set(day, dayEvents);
            }
        }
        for (const dayEvents of byDay.values()) {
            dayEvents.sort((a, b) => a.start.localeCompare(b.start));
        }
    }

    function isMonth(month: string | null | undefined): month is string {
        return typeof month === 'string' && isDate(`${month}-01`);
    }

    /** Events of the selected day, also when it is not on screen. */
    function eventsOf(date: string): T[] {
        return byDay.get(date) ?? events
            .filter(event => {
                const start = event.start?.slice(0, 10);
                return isDate(start) && start <= date && date <= lastDay(event, start);
            })
            .sort((a, b) => a.start.localeCompare(b.start));
    }

    /** Last day of an event: its `end` when that is a later date, else `start`. */
    function lastDay(event: T, start: string): string {
        const end = event.end?.slice(0, 10);
        return isDate(end) && end > start ? end : start;
    }

    // ---------- cells ----------

    function renderDay(date: string): Node | null {
        const day = byDay.get(date);
        if (!day?.length) {
            return null;
        }
        const wrap = document.createElement('span');
        wrap.className = 'am-events-cell';
        wrap.setAttribute('aria-hidden', 'true');
        for (const event of day.slice(0, maxPerDay)) {
            const mark = document.createElement('span');
            mark.className = 'am-event';
            mark.textContent = event.title;
            paint(mark, event);
            wrap.append(mark);
        }
        if (day.length > maxPerDay) {
            const more = document.createElement('span');
            more.className = 'am-events-more';
            more.textContent = labels.more(day.length - maxPerDay);
            wrap.append(more);
        }
        return wrap;
    }

    function describeDay(date: string): string | null {
        const count = byDay.get(date)?.length ?? 0;
        return count ? labels.count(count) : null;
    }

    // ---------- day list ----------

    function renderList(): void {
        heading.textContent = dayFormat.format(toUtcDate(value));
        const day = eventsOf(value);
        const focused = list.contains(document.activeElement)
            ? [...list.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement)
            : -1;
        if (!day.length) {
            const item = document.createElement('li');
            item.className = 'am-events-empty';
            item.textContent = labels.empty;
            list.replaceChildren(item);
            if (focused !== -1) {
                grid.focus();
            }
            return;
        }
        list.replaceChildren(...day.map(event => {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'am-event';
            paint(button, event);
            const when = document.createElement('span');
            when.className = 'am-event-time';
            when.textContent = period(event);
            const title = document.createElement('span');
            title.className = 'am-event-title';
            title.textContent = event.title;
            button.append(when, title);
            if (event.description) {
                const description = document.createElement('span');
                description.className = 'am-event-description';
                description.textContent = event.description;
                button.append(description);
            }
            buttons.set(button, event);
            item.append(button);
            return item;
        }));
        // Redrawing removes the focused button: the focus goes to the same place in the new list.
        if (focused !== -1) {
            const buttons = list.querySelectorAll('button');
            buttons[Math.min(focused, buttons.length - 1)].focus();
        }
    }

    function paint(element: HTMLElement, event: T): void {
        if (event.color) {
            element.style.setProperty('--am-event-color', event.color);
        }
    }

    /** `09:00 – 10:30`, `3 de nov. – 5 de nov.` or "All day", without Date in local time. */
    function period(event: T): string {
        const start = event.start.slice(0, 10);
        const end = lastDay(event, start);
        if (end !== start) {
            return `${shortFormat.format(toUtcDate(start))} – ${shortFormat.format(toUtcDate(end))}`;
        }
        const from = time(event.start);
        if (!from) {
            return labels.allDay;
        }
        const to = event.end ? time(event.end) : '';
        return to ? `${from} – ${to}` : from;
    }

    function time(text: string): string {
        const match = TIME.exec(text);
        if (!match) {
            return '';
        }
        const [hours, minutes] = [Number(match[1]), Number(match[2])];
        if (hours > 23 || minutes > 59) {
            return '';
        }
        const date = new Date(0);
        date.setUTCHours(hours, minutes);
        return timeFormat.format(date);
    }

    function onClick(event: MouseEvent): void {
        const button = (event.target as Element).closest<HTMLButtonElement>('button.am-event');
        const data = button ? buttons.get(button) : undefined;
        if (data) {
            options.onEventClick?.(data, event);
        }
    }

    return {
        update(state: CalendarState<T>): void {
            if (state.events !== undefined) {
                events = state.events;
            }
            if (state.today !== undefined && isDate(state.today)) {
                todayDate = state.today;
            }
            if (state.value !== undefined) {
                value = isDate(state.value) ? state.value : todayDate;
            }
            const month = isMonth(state.month) ? state.month : state.value !== undefined ? value.slice(0, 7) : grid.month();
            index(month);
            // Without a new value, the grid keeps its own: an update from onMonthChange runs before the grid's onSelect.
            grid.update(state.value !== undefined ? { value, month, today: todayDate } : { month, today: todayDate });
            renderList();
        },
        range(): CalendarRange {
            return range(grid.month());
        },
        value(): string {
            return value;
        },
        destroy(): void {
            list.removeEventListener('click', onClick);
            grid.destroy();
            gridHost.remove();
            agenda.remove();
            container.classList.remove('am-events');
        },
    };
}

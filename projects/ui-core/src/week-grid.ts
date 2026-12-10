import { addDays, firstDayOfWeek, isDate, isRtl, resolveLocale, toUtcDate, today, weekday } from './calendar-grid.js';
import type { Weekday } from './calendar-grid.js';
import type { CalendarEvent } from './calendar.js';

export type WeekGridView = 'week' | 'day';

export interface BreakHour {
    /** `HH:mm`, on a slot. */
    start: string;
    /** `HH:mm` on a slot, or `24:00`; after `start`. */
    end: string;
}

export interface WeekGridLabels {
    previous: string;
    next: string;
    today: string;
    allDay: string;
    loading: string;
    /** Accessible name of the corner above the hours. */
    time: string;
}

export interface WeekGridRange {
    /** First and last day on screen, `YYYY-MM-DD`. */
    start: string;
    end: string;
}

export interface WeekGridSlot {
    day: string;
    /** `HH:mm`. */
    time: string;
}

export interface WeekGridOptions<T extends CalendarEvent> {
    events?: readonly T[];
    /** Default `week`. */
    view?: WeekGridView;
    /** Any day of the range, `YYYY-MM-DD`. Default: `today`. */
    start?: string | null;
    today?: string;
    locale?: string;
    /** First day of the week, 1 (Monday) to 7 (Sunday). Default: the locale's. */
    firstDay?: Weekday;
    /** First row, `HH:mm` on a slot. Default `00:00`. */
    startHour?: string;
    /** End of the last row, `HH:mm` on a slot, or `24:00`. Default `24:00`. */
    endHour?: string;
    /** Minutes per row; divides 1440. Default 30. */
    slotMinutes?: number;
    /** Ranges that cannot take a new event (lunch). An event already there still shows. */
    breakHours?: readonly BreakHour[];
    /** Shows a status in place of the grid. */
    loading?: boolean;
    /** Previous, today and next buttons. Default true. */
    showButtons?: boolean;
    /** Node put before the title, in the toolbar (a legend, a view switch). */
    header?: Node | null;
    labels?: Partial<WeekGridLabels>;
    /** The range on screen changed (buttons, `update({ start })` or `update({ view })`): fetch its events. */
    onRangeChange?: (range: WeekGridRange) => void;
    /** Click or Enter on an event, with the object given in `events`. */
    onEventClick?: (event: T, domEvent: MouseEvent) => void;
    /** Click, Enter or Space on a free slot. Not called on a break. */
    onSlotClick?: (slot: WeekGridSlot) => void;
}

export interface WeekGridState<T extends CalendarEvent> {
    events?: readonly T[];
    view?: WeekGridView;
    start?: string | null;
    today?: string;
    startHour?: string;
    endHour?: string;
    slotMinutes?: number;
    breakHours?: readonly BreakHour[];
    loading?: boolean;
}

export interface WeekGridHandle<T extends CalendarEvent> {
    update(state: WeekGridState<T>): void;
    /** Range on screen, for the first fetch. */
    range(): WeekGridRange;
    /** Moves the focus to the grid. */
    focus(): void;
    destroy(): void;
}

const DEFAULT_LABELS: WeekGridLabels = {
    previous: 'Previous',
    next: 'Next',
    today: 'Today',
    allDay: 'All day',
    loading: 'Loading…',
    time: 'Time',
};

const DEFAULT_SLOT = 30;
const MINUTES_IN_DAY = 1440;
const TIME = /^(\d{2}):(\d{2})$/;
const EVENT_TIME = /^\d{4}-\d{2}-\d{2}T(\d{2}):(\d{2})/;

// ---------- pure layout ----------

/** Minutes since 00:00 of `HH:mm` (or `24:00`, if `allow24`); `null` when it is not a time. */
export function toMinutes(text: unknown, allow24 = false): number | null {
    const match = typeof text === 'string' ? TIME.exec(text) : null;
    if (!match) {
        return null;
    }
    const minutes = Number(match[1]) * 60 + Number(match[2]);
    if (Number(match[2]) > 59 || minutes > MINUTES_IN_DAY || (minutes === MINUTES_IN_DAY && !allow24)) {
        return null;
    }
    return minutes;
}

/** `HH:mm` of minutes since 00:00. */
export function toTime(minutes: number): string {
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export interface GridConfig {
    slotMinutes: number;
    /** Minutes of the first row's start and of the last row's end. */
    startMin: number;
    endMin: number;
    /** `[from, to)` in minutes. */
    breaks: [number, number][];
}

export interface GridInput {
    slotMinutes?: number;
    startHour?: string;
    endHour?: string;
    breakHours?: readonly BreakHour[];
}

/**
 * Checks the grid options. Each invalid one falls back to its default and goes to `warn`, so the grid
 * never cuts at a wrong point and one bad break does not drop the others.
 */
export function buildConfig(input: GridInput, warn: (message: string) => void = () => undefined): GridConfig {
    let slotMinutes = input.slotMinutes ?? DEFAULT_SLOT;
    if (!Number.isInteger(slotMinutes) || slotMinutes <= 0 || MINUTES_IN_DAY % slotMinutes !== 0) {
        warn(`slotMinutes invalid ("${String(input.slotMinutes)}"), using ${DEFAULT_SLOT}.`);
        slotMinutes = DEFAULT_SLOT;
    }
    const onSlot = (minutes: number | null): minutes is number => minutes !== null && minutes % slotMinutes === 0;

    let startMin = toMinutes(input.startHour ?? '00:00');
    if (!onSlot(startMin)) {
        warn(`startHour invalid ("${String(input.startHour)}"), using '00:00'.`);
        startMin = 0;
    }
    let endMin = toMinutes(input.endHour ?? '24:00', true);
    if (!onSlot(endMin)) {
        warn(`endHour invalid ("${String(input.endHour)}"), using '24:00'.`);
        endMin = MINUTES_IN_DAY;
    }
    if (startMin >= endMin) {
        warn(`startHour "${toTime(startMin)}" is not before endHour "${toTime(endMin)}", using the whole day.`);
        startMin = 0;
        endMin = MINUTES_IN_DAY;
    }

    const breaks: [number, number][] = [];
    for (const range of input.breakHours ?? []) {
        const from = toMinutes(range?.start);
        const to = toMinutes(range?.end, true);
        if (!onSlot(from) || !onSlot(to) || from >= to) {
            warn(`breakHours invalid (${JSON.stringify(range)}), ignored.`);
            continue;
        }
        breaks.push([from, to]);
    }
    return { slotMinutes, startMin, endMin, breaks };
}

/** Start minute of each row. */
export function slotsOf(config: GridConfig): number[] {
    const slots: number[] = [];
    for (let minute = config.startMin; minute < config.endMin; minute += config.slotMinutes) {
        slots.push(minute);
    }
    return slots;
}

export function isBreak(config: GridConfig, minute: number): boolean {
    return config.breaks.some(([from, to]) => minute >= from && minute < to);
}

export interface TimedItem<T> {
    event: T;
    /** Minutes, cut to the visible hours. */
    from: number;
    to: number;
    /** Column among the events that overlap, and how many columns the group has. */
    column: number;
    columns: number;
    /** The event starts before the visible hours or ends after them. */
    cutStart: boolean;
    cutEnd: boolean;
}

export interface DayLayout<T> {
    allDay: T[];
    timed: TimedItem<T>[];
}

interface Segment {
    from: number;
    to: number;
}

/** What an event takes of `day`: the whole day (`'all'`), minutes of it, or nothing. */
function segmentOf(event: CalendarEvent, day: string, slotMinutes: number): 'all' | Segment | null {
    const startDay = event.start?.slice(0, 10);
    if (!isDate(startDay)) {
        return null;
    }
    const endDayText = event.end?.slice(0, 10);
    const endDay = isDate(endDayText) && endDayText > startDay ? endDayText : startDay;
    if (day < startDay || day > endDay) {
        return null;
    }
    const startTime = EVENT_TIME.exec(event.start);
    const from = startTime ? toMinutes(`${startTime[1]}:${startTime[2]}`) : null;
    if (from === null) {
        return 'all';
    }
    const endTime = EVENT_TIME.exec(event.end ?? '');
    const to = endTime ? toMinutes(`${endTime[1]}:${endTime[2]}`) : null;
    if (endDay === startDay) {
        return { from, to: to !== null && to > from ? to : Math.min(from + slotMinutes, MINUTES_IN_DAY) };
    }
    if (day === startDay) {
        return { from, to: MINUTES_IN_DAY };
    }
    if (day < endDay) {
        return 'all';
    }
    // The last day: a date alone as the end means the whole day, a time ends at that time (00:00 takes nothing).
    if (!endTime) {
        return 'all';
    }
    return to ? { from: 0, to } : null;
}

/**
 * Places the events of a day: the ones that take the whole day go to the all-day row; the timed ones,
 * cut to the visible hours, get a column among the events they overlap, the same way every render.
 */
export function layoutDay<T extends CalendarEvent>(events: readonly T[], day: string, config: GridConfig): DayLayout<T> {
    const allDay: T[] = [];
    const items: { event: T; from: number; to: number; cutStart: boolean; cutEnd: boolean }[] = [];
    for (const event of events) {
        const segment = segmentOf(event, day, config.slotMinutes);
        if (segment === null) {
            continue;
        }
        if (segment === 'all') {
            allDay.push(event);
            continue;
        }
        const from = Math.max(segment.from, config.startMin);
        const to = Math.min(segment.to, config.endMin);
        if (to > from) {
            items.push({ event, from, to, cutStart: segment.from < config.startMin, cutEnd: segment.to > config.endMin });
        }
    }
    allDay.sort((a, b) => a.start.localeCompare(b.start));
    items.sort((a, b) => a.from - b.from || b.to - a.to);

    const timed: TimedItem<T>[] = [];
    let group: TimedItem<T>[] = [];
    let columnEnds: number[] = [];
    let groupEnd = -1;
    const close = (): void => {
        for (const item of group) {
            item.columns = columnEnds.length;
        }
        timed.push(...group);
        group = [];
        columnEnds = [];
    };
    for (const item of items) {
        if (group.length && item.from >= groupEnd) {
            close();
        }
        let column = columnEnds.findIndex(end => end <= item.from);
        if (column === -1) {
            column = columnEnds.length;
        }
        columnEnds[column] = item.to;
        groupEnd = group.length ? Math.max(groupEnd, item.to) : item.to;
        group.push({ ...item, column, columns: 1 });
    }
    close();
    return { allDay, timed };
}

/** First day of the week that has `date`. */
export function weekStart(date: string, firstDay: Weekday): string {
    return addDays(date, -((weekday(date) - firstDay + 7) % 7));
}

/** Days on screen for `start` in `view`. */
export function daysOf(start: string, view: WeekGridView, firstDay: Weekday): string[] {
    if (view === 'day') {
        return [start];
    }
    const first = weekStart(start, firstDay);
    return Array.from({ length: 7 }, (_, index) => addDays(first, index));
}

// ---------- grid ----------

let nextId = 0;

/**
 * Time grid of a week or a day, with the events placed by their hours. The grid is one tab stop:
 * arrows move over the slots, Enter or Space picks a free one, PageUp and PageDown change the range.
 * Events are buttons. The week starts on the locale's first day (the Angular lib starts on Sunday).
 */
export function createWeekGrid<T extends CalendarEvent>(container: HTMLElement, options: WeekGridOptions<T> = {}): WeekGridHandle<T> {
    const locale = resolveLocale(options.locale);
    const firstDay = options.firstDay ?? firstDayOfWeek(locale);
    const labels: WeekGridLabels = { ...DEFAULT_LABELS };
    Object.assign(labels, Object.fromEntries(Object.entries(options.labels ?? {}).filter(([, label]) => label !== undefined)));
    const id = ++nextId;
    const dayFormat = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', calendar: 'gregory', timeZone: 'UTC' });
    const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: 'short', calendar: 'gregory', timeZone: 'UTC' });
    const numberFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', calendar: 'gregory', timeZone: 'UTC' });
    const rangeFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', calendar: 'gregory', timeZone: 'UTC' });
    const timeFormat = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', calendar: 'gregory', timeZone: 'UTC' });
    const shortFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', calendar: 'gregory', timeZone: 'UTC' });

    let events: readonly T[] = options.events ?? [];
    let view: WeekGridView = options.view === 'day' ? 'day' : 'week';
    let todayDate = isDate(options.today) ? options.today : today();
    let anchor = isDate(options.start) ? options.start : todayDate;
    let loading = options.loading ?? false;
    let input: GridInput = { slotMinutes: options.slotMinutes, startHour: options.startHour, endHour: options.endHour, breakHours: options.breakHours };
    const warned = new Set<string>();
    let config = configure();
    let days = daysOf(anchor, view, firstDay);
    let active: { day: string; minute: number } = { day: days.includes(todayDate) ? todayDate : days[0], minute: config.startMin };
    const buttons = new WeakMap<HTMLButtonElement, T>();

    const toolbar = document.createElement('div');
    const title = document.createElement('h3');
    const nav = document.createElement('div');
    const status = document.createElement('p');
    const scroller = document.createElement('div');
    const grid = document.createElement('div');
    container.classList.add('am-week');
    toolbar.className = 'am-week-toolbar';
    title.className = 'am-week-title';
    title.id = `am-week-title-${id}`;
    title.setAttribute('aria-live', 'polite');
    nav.className = 'am-week-nav';
    status.className = 'am-week-loading';
    status.setAttribute('role', 'status');
    status.textContent = labels.loading;
    scroller.className = 'am-week-scroll';
    grid.className = 'am-week-grid';
    grid.setAttribute('role', 'grid');
    grid.setAttribute('aria-labelledby', title.id);
    grid.addEventListener('keydown', onKeydown);
    grid.addEventListener('click', onClick);
    scroller.append(grid);
    if (options.header) {
        toolbar.append(options.header);
    }
    toolbar.append(title);
    const previousButton = navButton('am-week-prev', labels.previous, '‹');
    const todayButton = navButton('am-week-today', labels.today, labels.today);
    const nextButton = navButton('am-week-next', labels.next, '›');
    if (options.showButtons !== false) {
        nav.append(previousButton, todayButton, nextButton);
        toolbar.append(nav);
    }
    previousButton.addEventListener('click', onPrevious);
    todayButton.addEventListener('click', onToday);
    nextButton.addEventListener('click', onNext);
    container.append(toolbar, status, scroller);
    render();

    // ---------- config and range ----------

    function configure(): GridConfig {
        return buildConfig(input, message => {
            if (!warned.has(message)) {
                warned.add(message);
                console.warn(`week-grid: ${message}`);
            }
        });
    }

    function rangeOf(list: string[]): WeekGridRange {
        return { start: list[0], end: list[list.length - 1] };
    }

    function step(): number {
        return view === 'day' ? 1 : 7;
    }

    function navButton(className: string, label: string, text: string): HTMLButtonElement {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className;
        button.textContent = text;
        if (text !== label) {
            button.setAttribute('aria-label', label);
        }
        return button;
    }

    /** Shows `next` and tells the host when the days on screen changed. */
    function go(next: string): void {
        const before = days;
        anchor = next;
        days = daysOf(anchor, view, firstDay);
        const index = Math.max(0, before.indexOf(active.day));
        active = { day: days.includes(active.day) ? active.day : days[Math.min(index, days.length - 1)], minute: active.minute };
        const hadFocus = grid.contains(document.activeElement);
        render();
        if (hadFocus) {
            focusActive();
        }
        if (before[0] !== days[0] || before[before.length - 1] !== days[days.length - 1]) {
            options.onRangeChange?.(rangeOf(days));
        }
    }

    function onPrevious(): void {
        go(addDays(days[0], -step()));
    }

    function onNext(): void {
        go(addDays(days[0], step()));
    }

    function onToday(): void {
        go(todayDate);
    }

    // ---------- rendering ----------

    function titleText(): string {
        const first = toUtcDate(days[0]);
        return days.length === 1 ? dayFormat.format(first) : rangeFormat.formatRange(first, toUtcDate(days[days.length - 1]));
    }

    function render(): void {
        title.textContent = titleText();
        container.setAttribute('aria-busy', String(loading));
        status.hidden = !loading;
        scroller.hidden = loading;
        if (loading) {
            return;
        }
        const top = scroller.scrollTop;
        const slots = slotsOf(config);
        const layouts = days.map(day => layoutDay(events, day, config));
        const rows: HTMLElement[] = [];
        grid.style.setProperty('--am-week-days', String(days.length));

        const head = row('am-week-head');
        const corner = cell('columnheader', 'am-week-corner');
        const cornerName = document.createElement('span');
        cornerName.className = 'am-week-corner-label';
        cornerName.textContent = labels.time;
        corner.append(cornerName);
        head.append(corner);
        for (const day of days) {
            const header = cell('columnheader', 'am-week-day');
            header.setAttribute('aria-label', dayFormat.format(toUtcDate(day)));
            if (day === todayDate) {
                header.setAttribute('aria-current', 'date');
                header.classList.add('am-today');
            }
            const name = document.createElement('span');
            name.className = 'am-week-weekday';
            name.textContent = weekdayFormat.format(toUtcDate(day));
            const number = document.createElement('span');
            number.className = 'am-week-date';
            number.textContent = numberFormat.format(toUtcDate(day));
            header.append(name, number);
            head.append(header);
        }
        rows.push(head);

        const allDayRow = row('am-week-allday');
        const allDayLabel = cell('rowheader', 'am-week-gutter');
        allDayLabel.textContent = labels.allDay;
        allDayRow.append(allDayLabel);
        layouts.forEach((layout, index) => {
            const box = cell('gridcell', 'am-week-allday-cell');
            box.setAttribute('aria-label', `${labels.allDay}, ${dayFormat.format(toUtcDate(days[index]))}`);
            for (const event of layout.allDay) {
                box.append(eventButton(event, labels.allDay, 'am-week-allday-event'));
            }
            allDayRow.append(box);
        });
        rows.push(allDayRow);

        const slotIndex = (minute: number): number => Math.min(slots.length - 1, Math.floor((minute - config.startMin) / config.slotMinutes));
        const activeMinute = slots.includes(active.minute) ? active.minute : slots[0];
        for (const minute of slots) {
            const line = row('am-week-slot');
            const time = cell('rowheader', 'am-week-gutter');
            time.textContent = timeText(minute);
            line.append(time);
            days.forEach((day, index) => {
                const slot = cell('gridcell', 'am-week-cell');
                const blocked = isBreak(config, minute);
                slot.dataset['amDay'] = day;
                slot.dataset['amMinute'] = String(minute);
                slot.setAttribute('aria-label', `${dayFormat.format(toUtcDate(day))}, ${timeText(minute)}`);
                slot.tabIndex = day === active.day && minute === activeMinute ? 0 : -1;
                if (blocked) {
                    slot.setAttribute('aria-disabled', 'true');
                    slot.classList.add('am-week-break');
                }
                if (day === todayDate) {
                    slot.classList.add('am-today');
                }
                for (const item of layouts[index].timed) {
                    if (slotIndex(item.from) === slots.indexOf(minute)) {
                        slot.append(timedButton(item, minute, layouts[index].timed));
                    }
                }
                line.append(slot);
            });
            rows.push(line);
        }
        grid.setAttribute('aria-rowcount', String(rows.length));
        grid.setAttribute('aria-colcount', String(days.length + 1));
        grid.replaceChildren(...rows);
        scroller.scrollTop = top;
    }

    function row(className: string): HTMLElement {
        const element = document.createElement('div');
        element.className = `am-week-row ${className}`;
        element.setAttribute('role', 'row');
        return element;
    }

    function cell(role: string, className: string): HTMLElement {
        const element = document.createElement('div');
        element.className = className;
        element.setAttribute('role', role);
        return element;
    }

    function timeText(minute: number): string {
        const date = new Date(0);
        date.setUTCHours(Math.floor(minute / 60) % 24, minute % 60);
        return minute >= MINUTES_IN_DAY ? '24:00' : timeFormat.format(date);
    }

    function period(event: T): string {
        const start = EVENT_TIME.exec(event.start);
        if (!start) {
            return labels.allDay;
        }
        const from = timeText(Number(start[1]) * 60 + Number(start[2]));
        const end = EVENT_TIME.exec(event.end ?? '');
        const startDay = event.start.slice(0, 10);
        const endDay = event.end?.slice(0, 10);
        // Across days, the times alone read backwards (11:00 – 09:00): each one gets its date.
        if (isDate(endDay) && endDay > startDay) {
            const to = end ? `${shortFormat.format(toUtcDate(endDay))}, ${timeText(Number(end[1]) * 60 + Number(end[2]))}` : shortFormat.format(toUtcDate(endDay));
            return `${shortFormat.format(toUtcDate(startDay))}, ${from} – ${to}`;
        }
        return end ? `${from} – ${timeText(Number(end[1]) * 60 + Number(end[2]))}` : from;
    }

    function eventButton(event: T, when: string, className: string): HTMLButtonElement {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `am-event ${className}`;
        button.setAttribute('aria-label', `${event.title}, ${when}`);
        if (event.color) {
            button.style.setProperty('--am-event-color', event.color);
        }
        const name = document.createElement('span');
        name.className = 'am-event-title';
        name.textContent = event.title;
        button.append(name);
        buttons.set(button, event);
        return button;
    }

    function timedButton(item: TimedItem<T>, slotStart: number, day: readonly TimedItem<T>[]): HTMLButtonElement {
        const button = eventButton(item.event, period(item.event), 'am-week-event');
        const span = (item.to - item.from) / config.slotMinutes;
        button.style.setProperty('--am-top', String((item.from - slotStart) / config.slotMinutes));
        button.style.setProperty('--am-span', String(span));
        // Free slots until the next event: on touch a short one grows into them and covers nothing.
        const nextStart = Math.min(config.endMin, ...day.filter(other => other !== item && other.from >= item.to).map(other => other.from));
        button.style.setProperty('--am-room', String((nextStart - item.from) / config.slotMinutes));
        button.style.setProperty('--am-col', String(item.column));
        button.style.setProperty('--am-cols', String(item.columns));
        if (span >= 2) {
            const time = document.createElement('span');
            time.className = 'am-event-time';
            time.textContent = period(item.event);
            // The space keeps title and time apart in the text, so the accessible name contains what is visible.
            button.append(' ', time);
        }
        return button;
    }

    // ---------- events ----------

    function cellOf(day: string, minute: number): HTMLElement | null {
        return grid.querySelector<HTMLElement>(`[data-am-day="${day}"][data-am-minute="${minute}"]`);
    }

    function focusActive(): void {
        cellOf(active.day, active.minute)?.focus();
    }

    function setActive(day: string, minute: number): void {
        const previous = cellOf(active.day, active.minute);
        active = { day, minute };
        previous?.setAttribute('tabindex', '-1');
        const next = cellOf(day, minute);
        next?.setAttribute('tabindex', '0');
        next?.focus();
    }

    function pick(slot: HTMLElement): void {
        const day = slot.dataset['amDay'] as string;
        const minute = Number(slot.dataset['amMinute']);
        setActive(day, minute);
        if (slot.getAttribute('aria-disabled') !== 'true') {
            options.onSlotClick?.({ day, time: toTime(minute) });
        }
    }

    function onClick(event: MouseEvent): void {
        const target = event.target as Element;
        const button = target.closest<HTMLButtonElement>('button.am-event');
        const data = button ? buttons.get(button) : undefined;
        if (data) {
            options.onEventClick?.(data, event);
            return;
        }
        const slot = target.closest<HTMLElement>('.am-week-cell');
        if (slot) {
            pick(slot);
        }
    }

    function onKeydown(event: KeyboardEvent): void {
        const slot = event.target as HTMLElement;
        // An event is a button of its own: its Enter and Space belong to it.
        if (!slot.classList.contains('am-week-cell') || event.altKey || event.ctrlKey || event.metaKey) {
            return;
        }
        const day = slot.dataset['amDay'] as string;
        const minute = Number(slot.dataset['amMinute']);
        const index = days.indexOf(day);
        const slots = slotsOf(config);
        const row = slots.indexOf(minute);
        const sideways = isRtl(grid) ? -1 : 1;
        let nextDay = day;
        let nextMinute = minute;
        switch (event.key) {
            case 'ArrowUp':
                nextMinute = slots[Math.max(0, row - 1)];
                break;
            case 'ArrowDown':
                nextMinute = slots[Math.min(slots.length - 1, row + 1)];
                break;
            case 'ArrowLeft':
                nextDay = days[Math.min(days.length - 1, Math.max(0, index - sideways))];
                break;
            case 'ArrowRight':
                nextDay = days[Math.min(days.length - 1, Math.max(0, index + sideways))];
                break;
            case 'Home':
                nextDay = days[0];
                break;
            case 'End':
                nextDay = days[days.length - 1];
                break;
            case 'PageUp':
            case 'PageDown':
                event.preventDefault();
                active = { day, minute };
                go(addDays(days[0], event.key === 'PageUp' ? -step() : step()));
                focusActive();
                return;
            case 'Enter':
            case ' ':
                event.preventDefault();
                pick(slot);
                return;
            default:
                return;
        }
        event.preventDefault();
        setActive(nextDay, nextMinute);
    }

    return {
        update(state: WeekGridState<T>): void {
            if (state.events !== undefined) {
                events = state.events;
            }
            if (state.today !== undefined && isDate(state.today)) {
                todayDate = state.today;
            }
            if (state.loading !== undefined) {
                loading = state.loading;
            }
            const grids: (keyof GridInput)[] = ['slotMinutes', 'startHour', 'endHour', 'breakHours'];
            if (grids.some(key => key in state)) {
                input = { ...input, ...Object.fromEntries(grids.filter(key => key in state).map(key => [key, state[key]])) };
                config = configure();
            }
            const before = days;
            if (state.view !== undefined && state.view !== view) {
                // Toggling keeps today when it was on screen, else the first day that was.
                const keep = before.includes(todayDate) ? todayDate : before[0];
                view = state.view === 'day' ? 'day' : 'week';
                anchor = keep;
            }
            if (isDate(state.start) && state.start !== undefined) {
                anchor = state.start;
            }
            days = daysOf(anchor, view, firstDay);
            if (!days.includes(active.day)) {
                active = { day: days[Math.min(Math.max(0, before.indexOf(active.day)), days.length - 1)], minute: active.minute };
            }
            const hadFocus = grid.contains(document.activeElement);
            render();
            if (hadFocus) {
                focusActive();
            }
            if (before[0] !== days[0] || before[before.length - 1] !== days[days.length - 1]) {
                options.onRangeChange?.(rangeOf(days));
            }
        },
        range(): WeekGridRange {
            return rangeOf(days);
        },
        focus(): void {
            focusActive();
        },
        destroy(): void {
            previousButton.removeEventListener('click', onPrevious);
            todayButton.removeEventListener('click', onToday);
            nextButton.removeEventListener('click', onNext);
            grid.removeEventListener('keydown', onKeydown);
            grid.removeEventListener('click', onClick);
            toolbar.remove();
            status.remove();
            scroller.remove();
            container.classList.remove('am-week');
            container.removeAttribute('aria-busy');
        },
    };
}

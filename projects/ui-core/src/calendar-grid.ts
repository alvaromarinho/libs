/** ISO weekday: 1 = Monday … 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface CalendarGridLabels {
    previous: string;
    next: string;
}

export interface CalendarGridOptions {
    /** Selected date, `YYYY-MM-DD`. */
    value?: string | null;
    /** Month shown first, `YYYY-MM`. Default: the month of `value`, else of `today`. */
    month?: string | null;
    min?: string | null;
    max?: string | null;
    /** `YYYY-MM-DD`. Default: today in the device's time zone. */
    today?: string;
    /** BCP 47 tag for names and the first day of the week. Default: `<html lang>`, else the browser's. */
    locale?: string;
    /** Overrides the first day of the week taken from the locale. */
    firstDay?: Weekday;
    labels?: Partial<CalendarGridLabels>;
    /** Extra content for a day, after its number (events, marks). A string becomes text. */
    renderDay?: (date: string) => Node | string | null;
    /** Text added to the day's accessible name (`3 de novembro de 2026, 2 eventos`), as the name hides the cell content. */
    describeDay?: (date: string) => string | null;
    onSelect?: (date: string) => void;
    onMonthChange?: (month: string) => void;
}

export interface CalendarGridState {
    value?: string | null;
    month?: string | null;
    min?: string | null;
    max?: string | null;
    today?: string;
}

export interface CalendarGridHandle {
    update(state: CalendarGridState): void;
    /** Moves the focus to the active day (the selected one, else today, else the first of the month). */
    focus(): void;
    /** Month on screen, `YYYY-MM`. */
    month(): string;
    destroy(): void;
}

const DEFAULT_LABELS: CalendarGridLabels = { previous: 'Previous month', next: 'Next month' };

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH = /^(\d{4})-(\d{2})$/;

// CLDR weekData (firstDay), for engines without Intl.Locale week info.
const SUNDAY_FIRST = new Set('AG AS BD BR BS BT BW BZ CA CN CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(' '));
const SATURDAY_FIRST = new Set('AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '));

let nextId = 0;

// ---------- dates as strings (no time zone on the way) ----------

/** True for a real calendar date written `YYYY-MM-DD`. */
export function isDate(value: unknown): value is string {
    if (typeof value !== 'string') {
        return false;
    }
    const match = DATE.exec(value);
    if (!match) {
        return false;
    }
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/** Today in the device's time zone, `YYYY-MM-DD`. */
export function today(): string {
    const now = new Date();
    return format(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDays(date: string, days: number): string {
    const [year, month, day] = parts(date);
    return fromUtc(utcTime(year, month - 1, day + days));
}

/** Same day `months` later; a day past the end of the target month becomes its last day (31/01 + 1 = 28 or 29/02). */
export function addMonths(date: string, months: number): string {
    const [year, month, day] = parts(date);
    const index = year * 12 + (month - 1) + months;
    const targetYear = Math.floor(index / 12);
    const targetMonth = index - targetYear * 12 + 1;
    return format(targetYear, targetMonth, Math.min(day, daysInMonth(targetYear, targetMonth)));
}

/** ISO weekday of a date: 1 = Monday … 7 = Sunday. */
export function weekday(date: string): Weekday {
    const [year, month, day] = parts(date);
    return ((new Date(utcTime(year, month - 1, day)).getUTCDay() + 6) % 7 + 1) as Weekday;
}

/**
 * First day of the week for a locale (`pt-BR` → 7, `fr-FR` → 1, `ar-EG` → 6).
 * Uses Intl.Locale week info where the engine has it, else CLDR data for the region.
 */
export function firstDayOfWeek(locale?: string): Weekday {
    let tag: Intl.Locale;
    try {
        tag = new Intl.Locale(locale ?? defaultLocale());
    } catch {
        return 1;
    }
    const withInfo = tag as Intl.Locale & { getWeekInfo?: () => { firstDay?: number }; weekInfo?: { firstDay?: number } };
    const firstDay = withInfo.getWeekInfo?.().firstDay ?? withInfo.weekInfo?.firstDay;
    if (firstDay && firstDay >= 1 && firstDay <= 7) {
        return firstDay as Weekday;
    }
    const region = tag.maximize().region ?? '';
    if (SUNDAY_FIRST.has(region)) {
        return 7;
    }
    return SATURDAY_FIRST.has(region) ? 6 : 1;
}

/** Weeks shown for a month (`YYYY-MM`): full weeks from `firstDay`, with the days of the months around it. */
export function monthWeeks(month: string, firstDay: Weekday = 1): string[][] {
    const first = `${month}-01`;
    const [year, monthNumber] = parts(first);
    const offset = (weekday(first) - firstDay + 7) % 7;
    // Counted, not compared as strings: '10000-01-01' sorts before '9999-12-31'.
    const count = Math.ceil((offset + daysInMonth(year, monthNumber)) / 7);
    let day = addDays(first, -offset);
    const weeks: string[][] = [];
    while (weeks.length < count) {
        const week: string[] = [];
        for (let i = 0; i < 7; i++) {
            week.push(day);
            day = addDays(day, 1);
        }
        weeks.push(week);
    }
    return weeks;
}

/**
 * Date the grid keyboard moves to from `date`, or `null` for any other key.
 * Arrows: a day or a week. Home/End: start and end of the week. PageUp/PageDown: a month; with Shift, a year.
 * Pass `rtl` to swap the left and right arrows.
 */
export function moveDate(date: string, key: string, options: { firstDay?: Weekday; shift?: boolean; rtl?: boolean } = {}): string | null {
    const firstDay = options.firstDay ?? 1;
    const step = options.rtl ? -1 : 1;
    switch (key) {
        case 'ArrowLeft': return addDays(date, -step);
        case 'ArrowRight': return addDays(date, step);
        case 'ArrowUp': return addDays(date, -7);
        case 'ArrowDown': return addDays(date, 7);
        case 'Home': return addDays(date, -((weekday(date) - firstDay + 7) % 7));
        case 'End': return addDays(date, 6 - ((weekday(date) - firstDay + 7) % 7));
        case 'PageUp': return addMonths(date, options.shift ? -12 : -1);
        case 'PageDown': return addMonths(date, options.shift ? 12 : 1);
        default: return null;
    }
}

/** True when `element` is laid out right to left (`:dir(rtl)`, else the closest `dir` attribute). */
export function isRtl(element: Element): boolean {
    try {
        return element.matches(':dir(rtl)');
    } catch {
        return element.closest('[dir]')?.getAttribute('dir')?.toLowerCase() === 'rtl';
    }
}

/** A `Date` at 00:00 UTC of `date`, for `Intl.DateTimeFormat` with `timeZone: 'UTC'`. */
export function toUtcDate(date: string): Date {
    const [year, month, day] = parts(date);
    return new Date(utcTime(year, month - 1, day));
}

/** `date` moved inside `[min, max]`; a missing or invalid bound is open. */
export function clampDate(date: string, min?: string | null, max?: string | null): string {
    if (isDate(min) && date < min) {
        return min;
    }
    if (isDate(max) && date > max) {
        return max;
    }
    return date;
}

function parts(date: string): [number, number, number] {
    const [year, month, day] = date.split('-').map(Number);
    return [year, month, day];
}

function format(year: number, month: number, day: number): string {
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function fromUtc(time: number): string {
    const date = new Date(time);
    return format(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

// Date.UTC maps years 0 to 99 to 1900 to 1999; setUTCFullYear does not.
function utcTime(year: number, monthIndex: number, day: number): number {
    const date = new Date(0);
    date.setUTCFullYear(year, monthIndex, day);
    return date.getTime();
}

function daysInMonth(year: number, month: number): number {
    return new Date(utcTime(year, month, 0)).getUTCDate();
}

function isMonth(value: unknown): value is string {
    return typeof value === 'string' && MONTH.test(value) && isDate(`${value}-01`);
}

function defaultLocale(): string {
    return (typeof document !== 'undefined' && document.documentElement.lang) || (typeof navigator !== 'undefined' && navigator.language) || 'en';
}

/** Canonical form of `locale`, else of `<html lang>` or the browser's; `en` when malformed. */
export function resolveLocale(locale?: string | null): string {
    return validLocale(locale ?? defaultLocale());
}

function validLocale(locale: string): string {
    try {
        return Intl.getCanonicalLocales(locale)[0] ?? 'en';
    } catch {
        return 'en';
    }
}

// ---------- grid ----------

/**
 * Month grid in `container`, in the ARIA grid pattern: one day in the tab order, arrows, Home/End and
 * PageUp/PageDown move between days, Enter or Space selects. Dates go in and out as `YYYY-MM-DD` strings.
 * Clicking or pressing Enter on a day selects it and calls `onSelect`; days outside `min`/`max` are
 * `aria-disabled` and do not select.
 */
export function createCalendarGrid(container: HTMLElement, options: CalendarGridOptions = {}): CalendarGridHandle {
    const locale = resolveLocale(options.locale);
    const firstDay = options.firstDay ?? firstDayOfWeek(locale);
    const labels: CalendarGridLabels = { ...DEFAULT_LABELS };
    for (const [key, value] of Object.entries(options.labels ?? {}) as [keyof CalendarGridLabels, string | undefined][]) {
        if (value !== undefined) {
            labels[key] = value;
        }
    }
    const titleFormat = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', calendar: 'gregory', timeZone: 'UTC' });
    const dayFormat = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', calendar: 'gregory', timeZone: 'UTC' });

    let value: string | null = isDate(options.value) ? options.value : null;
    let min: string | null = isDate(options.min) ? options.min : null;
    let max: string | null = isDate(options.max) ? options.max : null;
    let todayDate = isDate(options.today) ? options.today : today();
    let shown = isMonth(options.month) ? options.month : (value ?? todayDate).slice(0, 7);
    let drawn: string | null = null;
    let active = startDay();

    const id = `am-calendar-${++nextId}`;
    const head = document.createElement('div');
    const previous = navButton('am-calendar-prev', labels.previous, '‹');
    const title = document.createElement('div');
    const next = navButton('am-calendar-next', labels.next, '›');
    const table = document.createElement('table');
    const body = document.createElement('tbody');

    head.className = 'am-calendar-head';
    title.className = 'am-calendar-title';
    title.id = `${id}-title`;
    title.setAttribute('aria-live', 'polite');
    head.append(previous, title, next);
    table.className = 'am-calendar-grid';
    table.setAttribute('role', 'grid');
    table.setAttribute('aria-labelledby', title.id);
    table.append(weekdayRow(), body);
    container.classList.add('am-calendar');
    container.append(head, table);

    previous.addEventListener('click', onPrevious);
    next.addEventListener('click', onNext);
    body.addEventListener('click', onClick);
    body.addEventListener('keydown', onKeydown);
    render();

    function navButton(className: string, label: string, text: string): HTMLButtonElement {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className;
        button.setAttribute('aria-label', label);
        const icon = document.createElement('span');
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = text;
        button.append(icon);
        return button;
    }

    function weekdayRow(): HTMLTableSectionElement {
        const thead = document.createElement('thead');
        const tr = document.createElement('tr');
        const short = new Intl.DateTimeFormat(locale, { weekday: 'short', calendar: 'gregory', timeZone: 'UTC' });
        const long = new Intl.DateTimeFormat(locale, { weekday: 'long', calendar: 'gregory', timeZone: 'UTC' });
        // 2024-01-01 is a Monday (ISO 1).
        for (let i = 0; i < 7; i++) {
            const date = toUtcDate(addDays('2024-01-01', (firstDay - 1 + i) % 7));
            const th = document.createElement('th');
            th.scope = 'col';
            th.abbr = long.format(date);
            th.textContent = short.format(date);
            tr.append(th);
        }
        thead.append(tr);
        return thead;
    }

    // ---------- state ----------

    function startDay(): string {
        const day = value?.slice(0, 7) === shown ? value : todayDate.slice(0, 7) === shown ? todayDate : `${shown}-01`;
        const clamped = clampDate(day, min, max);
        return clamped.slice(0, 7) === shown ? clamped : day;
    }

    // The new month comes from the side it is on: next from the inline end, previous from the start.
    function slide(direction: 1 | -1): void {
        if (typeof body.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }
        const offset = `${direction * (isRtl(container) ? -0.75 : 0.75)}rem`;
        body.animate([{ translate: `${offset} 0`, opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }

    function disabled(date: string): boolean {
        return !isDate(date) || (min !== null && date < min) || (max !== null && date > max);
    }

    function render(): void {
        const hadFocus = body.contains(document.activeElement);
        title.textContent = titleFormat.format(toUtcDate(`${shown}-01`));
        setDisabled(previous, min !== null && `${shown}-01` <= min);
        setDisabled(next, shown === '9999-12' || (max !== null && shown >= max.slice(0, 7)));
        body.replaceChildren(...monthWeeks(shown, firstDay).map(week => {
            const tr = document.createElement('tr');
            tr.append(...week.map(cell));
            return tr;
        }));
        if (drawn !== null && drawn !== shown) {
            slide(shown > drawn ? 1 : -1);
        }
        drawn = shown;
        if (hadFocus) {
            activeCell()?.focus();
        }
    }

    function cell(date: string): HTMLTableCellElement {
        const td = document.createElement('td');
        td.dataset['amDate'] = date;
        td.tabIndex = date === active ? 0 : -1;
        const description = options.describeDay?.(date);
        td.setAttribute('aria-label', description ? `${dayFormat.format(toUtcDate(date))}, ${description}` : dayFormat.format(toUtcDate(date)));
        if (date === value) {
            td.setAttribute('aria-selected', 'true');
        }
        if (date === todayDate) {
            td.setAttribute('aria-current', 'date');
        }
        if (disabled(date)) {
            td.setAttribute('aria-disabled', 'true');
        }
        if (date.slice(0, 7) !== shown) {
            td.dataset['amOutside'] = '';
        }
        const number = document.createElement('span');
        number.className = 'am-calendar-day';
        number.textContent = String(Number(date.slice(8)));
        td.append(number);
        const extra = options.renderDay?.(date);
        if (extra !== null && extra !== undefined) {
            const wrap = document.createElement('span');
            wrap.className = 'am-calendar-extra';
            wrap.append(typeof extra === 'string' ? document.createTextNode(extra) : extra);
            td.append(wrap);
        }
        return td;
    }

    function setDisabled(button: HTMLButtonElement, off: boolean): void {
        if (off) {
            button.setAttribute('aria-disabled', 'true');
        } else {
            button.removeAttribute('aria-disabled');
        }
    }

    function activeCell(): HTMLTableCellElement | null {
        return body.querySelector<HTMLTableCellElement>(`td[data-am-date="${active}"]`);
    }

    function go(date: string): void {
        active = clampDate(date, min, max);
        const month = active.slice(0, 7);
        if (month !== shown) {
            shown = month;
            render();
            activeCell()?.focus();
            options.onMonthChange?.(shown);
            return;
        }
        body.querySelectorAll<HTMLTableCellElement>('td[tabindex="0"]').forEach(td => {
            td.tabIndex = -1;
        });
        const td = activeCell();
        if (td) {
            td.tabIndex = 0;
            td.focus();
        }
    }

    function select(date: string): void {
        if (disabled(date)) {
            return;
        }
        value = date;
        active = date;
        const monthChanged = date.slice(0, 7) !== shown;
        shown = date.slice(0, 7);
        render();
        activeCell()?.focus();
        if (monthChanged) {
            options.onMonthChange?.(shown);
        }
        options.onSelect?.(date);
    }

    function changeMonth(months: number): void {
        shown = addMonths(`${shown}-01`, months).slice(0, 7);
        active = startDay();
        render();
        options.onMonthChange?.(shown);
    }

    // ---------- events ----------

    function onPrevious(): void {
        if (!previous.hasAttribute('aria-disabled')) {
            changeMonth(-1);
        }
    }

    function onNext(): void {
        if (!next.hasAttribute('aria-disabled')) {
            changeMonth(1);
        }
    }

    function onClick(event: MouseEvent): void {
        const td = (event.target as Element).closest<HTMLTableCellElement>('td[data-am-date]');
        if (td && body.contains(td)) {
            select(td.dataset['amDate']!);
        }
    }

    function onKeydown(event: KeyboardEvent): void {
        const td = event.target instanceof HTMLTableCellElement ? event.target : null;
        if (!td?.dataset['amDate'] || event.altKey || event.ctrlKey || event.metaKey) {
            return;
        }
        const from = td.dataset['amDate'];
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            select(from);
            return;
        }
        const rtl = isRtl(container);
        const target = moveDate(from, event.key, { firstDay, shift: event.shiftKey, rtl });
        if (target) {
            event.preventDefault();
            go(target);
        }
    }

    return {
        update(state: CalendarGridState): void {
            const previousValue = value;
            if (state.value !== undefined) {
                value = isDate(state.value) ? state.value : null;
            }
            if (state.min !== undefined) {
                min = isDate(state.min) ? state.min : null;
            }
            if (state.max !== undefined) {
                max = isDate(state.max) ? state.max : null;
            }
            if (state.today !== undefined && isDate(state.today)) {
                todayDate = state.today;
            }
            const valueChanged = value !== previousValue;
            if (state.month !== undefined && isMonth(state.month)) {
                shown = state.month;
            } else if (valueChanged && value) {
                shown = value.slice(0, 7);
            }
            active = !valueChanged && active.slice(0, 7) === shown && !disabled(active) ? active : startDay();
            render();
        },
        focus(): void {
            activeCell()?.focus();
        },
        month(): string {
            return shown;
        },
        destroy(): void {
            previous.removeEventListener('click', onPrevious);
            next.removeEventListener('click', onNext);
            body.removeEventListener('click', onClick);
            body.removeEventListener('keydown', onKeydown);
            head.remove();
            table.remove();
            container.classList.remove('am-calendar');
        },
    };
}

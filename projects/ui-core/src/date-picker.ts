import { createCalendarGrid, isDate, isRtl, resolveLocale, toUtcDate, today } from './calendar-grid.js';
import type { CalendarGridHandle, Weekday } from './calendar-grid.js';

export type DatePickerMode = 'date' | 'month' | 'year';

export interface DatePickerLabels {
    /** Name of the popover and start of the button's name. */
    open: string;
    previous: string;
    next: string;
    /** Validation message when the typed text is not a date. */
    invalid: string;
    /** Button text with no value, when there is no input. */
    empty: string;
    /** Text of the shortcut to today, this month or this year (`todayButton`). */
    today: string;
}

export interface DatePickerOptions {
    mode?: DatePickerMode;
    /** Opens the picker. With no `input`, it also shows the value. */
    button: HTMLButtonElement;
    /** Text field for typing; it shows the value in the locale's format. */
    input?: HTMLInputElement | null;
    /** `YYYY-MM-DD`, `YYYY-MM` or `YYYY`, by mode. */
    value?: string | null;
    min?: string | null;
    max?: string | null;
    /** `YYYY-MM-DD`. Default: today in the device's time zone. */
    today?: string;
    locale?: string;
    firstDay?: Weekday;
    /** Adds `<input type="hidden" name>` with the value, for a native form. */
    name?: string;
    /**
     * Element the popover is created after. Default: the button. Inside a group that styles its
     * last child (Bootstrap's `.input-group`), pass the group.
     */
    popoverAfter?: Element | null;
    /**
     * Adds a shortcut below the grid that picks today (this month, this year, by mode) and closes.
     * It is disabled while that value is outside `min` and `max`. Default: false.
     */
    todayButton?: boolean;
    labels?: Partial<DatePickerLabels>;
    /**
     * Called when the value or the invalid state changes: the new value, or `''` when the field is
     * cleared or holds text that is not a value (then `invalid` is true).
     */
    onChange?: (value: string, state: { invalid: boolean }) => void;
}

export interface DatePickerState {
    value?: string | null;
    min?: string | null;
    max?: string | null;
    today?: string;
}

export interface DatePickerHandle {
    update(state: DatePickerState): void;
    open(): void;
    close(): void;
    /** Current value, `''` when empty. */
    value(): string;
    /** True while the field holds text that is not a value. */
    invalid(): boolean;
    destroy(): void;
}

const DEFAULT_LABELS: Record<DatePickerMode, DatePickerLabels> = {
    date: { open: 'Choose date', previous: 'Previous month', next: 'Next month', invalid: 'Enter a valid date', empty: 'Choose date', today: 'Today' },
    month: { open: 'Choose month', previous: 'Previous year', next: 'Next year', invalid: 'Enter a valid month', empty: 'Choose month', today: 'This month' },
    year: { open: 'Choose year', previous: 'Previous years', next: 'Next years', invalid: 'Enter a valid year', empty: 'Choose year', today: 'This year' },
};

// Year 0 is 1 BC in Intl; years 0001 to 9999 keep four digits both ways. The grid stops at 9999-12-31.
const MIN_DATE = '0001-01-01';

const SIZE: Record<DatePickerMode, number> = { date: 10, month: 7, year: 4 };

const PATTERN: Record<DatePickerMode, RegExp> = {
    date: /^\d{4}-\d{2}-\d{2}$/,
    month: /^\d{4}-\d{2}$/,
    year: /^\d{4}$/,
};

let nextId = 0;

// ---------- values as strings ----------

/** True for a valid value of the mode: `YYYY-MM-DD`, `YYYY-MM` or `YYYY`. */
export function isValue(value: unknown, mode: DatePickerMode): value is string {
    return typeof value === 'string' && PATTERN[mode].test(value) && !value.startsWith('0000') && isDate(firstDay(value, mode));
}

/**
 * Value in the locale's numeric format, as typed in the field (`30/11/2026`, `11/2026`, `2026`).
 * `''` for an invalid value.
 */
export function formatValue(value: string, mode: DatePickerMode, locale?: string): string {
    if (!isValue(value, mode)) {
        return '';
    }
    return numericFormat(mode, resolveLocale(locale))
        .formatToParts(toUtcDate(firstDay(value, mode)))
        .map(part => (part.type === 'year' ? part.value.padStart(4, '0') : part.value))
        .join('');
}

/**
 * Reads what was typed in the locale's order. Any separator works, and so do digits alone
 * (8 for a date, 6 for a month, 4 for a year), as the iPhone numeric keypad has no separator.
 * The year needs 4 digits. Returns `''` for empty text and `null` for text that is not a value.
 */
export function parseValue(text: string, mode: DatePickerMode, locale?: string): string | null {
    const tag = resolveLocale(locale);
    const trimmed = latinDigits(text, tag).trim();
    if (trimmed === '') {
        return '';
    }
    const order = partOrder(mode, tag);
    let groups = trimmed.split(/\D+/).filter(group => group !== '');
    if (groups.length === 1 && order.length > 1) {
        groups = splitDigits(groups[0], order);
    }
    if (groups.length !== order.length) {
        return null;
    }
    const found: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
    for (const [i, type] of order.entries()) {
        const group = groups[i];
        const size = type === 'year' ? 4 : 2;
        if (type === 'year' ? group.length !== 4 : group.length < 1 || group.length > size) {
            return null;
        }
        found[type] = group.padStart(size, '0');
    }
    const value = [found.year, found.month, found.day].filter(part => part !== undefined).join('-');
    return isValue(value, mode) ? value : null;
}

/** Turns full-width, Arabic-Indic, Persian and the locale's own digits into 0–9. */
function latinDigits(text: string, locale: string): string {
    const digits = new Intl.NumberFormat(locale, { useGrouping: false }).format(1234567890);
    const local = [...digits.slice(-1), ...digits.slice(0, -1)];
    return [...text.normalize('NFKC')].map(char => {
        const code = char.codePointAt(0)!;
        if (code >= 0x660 && code <= 0x669) {
            return String(code - 0x660);
        }
        if (code >= 0x6f0 && code <= 0x6f9) {
            return String(code - 0x6f0);
        }
        const index = local.indexOf(char);
        return index === -1 ? char : String(index);
    }).join('');
}

function firstDay(value: string, mode: DatePickerMode): string {
    if (mode === 'year') {
        return `${value}-01-01`;
    }
    return mode === 'month' ? `${value}-01` : value;
}

function numericFormat(mode: DatePickerMode, locale: string): Intl.DateTimeFormat {
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', calendar: 'gregory', numberingSystem: 'latn', timeZone: 'UTC' };
    if (mode !== 'year') {
        options.month = '2-digit';
    }
    if (mode === 'date') {
        options.day = '2-digit';
    }
    return new Intl.DateTimeFormat(locale, options);
}

function partOrder(mode: DatePickerMode, locale: string): Intl.DateTimeFormatPartTypes[] {
    return numericFormat(mode, locale)
        .formatToParts(toUtcDate('2026-11-30'))
        .map(part => part.type)
        .filter(type => type === 'day' || type === 'month' || type === 'year');
}

function splitDigits(digits: string, order: Intl.DateTimeFormatPartTypes[]): string[] {
    const sizes = order.map(type => (type === 'year' ? 4 : 2));
    if (digits.length !== sizes.reduce((sum, size) => sum + size, 0)) {
        return [digits];
    }
    let start = 0;
    return sizes.map(size => {
        const group = digits.slice(start, start + size);
        start += size;
        return group;
    });
}

// ---------- month and year grid ----------

interface PeriodGrid {
    update(value: string | null, min: string | null, max: string | null, current: string): void;
    focus(): void;
    destroy(): void;
}

/**
 * Twelve months of a year, or twelve years, in three columns: the same grid pattern as the
 * calendar grid. Index: `year * 12 + month - 1` for months, the year itself for years.
 */
function createPeriodGrid(container: HTMLElement, unit: 'month' | 'year', locale: string, labels: DatePickerLabels, onSelect: (value: string) => void): PeriodGrid {
    const columns = 3;
    const lowest = unit === 'month' ? 12 : 1;
    const highest = unit === 'month' ? 9999 * 12 + 11 : 9999;
    const short = new Intl.DateTimeFormat(locale, unit === 'month' ? { month: 'short', calendar: 'gregory', timeZone: 'UTC' } : { year: 'numeric', calendar: 'gregory', timeZone: 'UTC' });
    const long = new Intl.DateTimeFormat(locale, unit === 'month' ? { month: 'long', year: 'numeric', calendar: 'gregory', timeZone: 'UTC' } : { year: 'numeric', calendar: 'gregory', timeZone: 'UTC' });
    const yearFormat = new Intl.DateTimeFormat(locale, { year: 'numeric', calendar: 'gregory', timeZone: 'UTC' });
    let value: string | null = null;
    let min: string | null = null;
    let max: string | null = null;
    let current = '';
    let active = 0;

    const id = `am-period-${++nextId}`;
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
    table.append(body);
    container.classList.add('am-calendar');
    container.dataset['amPeriod'] = unit;
    container.append(head, table);

    previous.addEventListener('click', onPrevious);
    next.addEventListener('click', onNext);
    body.addEventListener('click', onClick);
    body.addEventListener('keydown', onKeydown);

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

    function key(index: number): string {
        if (unit === 'year') {
            return String(index).padStart(4, '0');
        }
        const year = Math.floor(index / 12);
        return `${String(year).padStart(4, '0')}-${String(index - year * 12 + 1).padStart(2, '0')}`;
    }

    function indexOf(text: string): number {
        const [year, month] = text.split('-').map(Number);
        return unit === 'year' ? year : year * 12 + month - 1;
    }

    function disabled(index: number): boolean {
        return (min !== null && key(index) < min) || (max !== null && key(index) > max);
    }

    function clamp(index: number): number {
        let result = Math.min(Math.max(index, lowest), highest);
        if (min !== null) {
            result = Math.max(result, indexOf(min));
        }
        if (max !== null) {
            result = Math.min(result, indexOf(max));
        }
        return result;
    }

    function pageStart(index: number): number {
        return Math.floor(index / 12) * 12;
    }

    function render(): void {
        const hadFocus = body.contains(document.activeElement);
        const start = pageStart(active);
        const end = Math.min(start + 11, highest);
        const first = toUtcDate(`${key(Math.max(start, lowest)).slice(0, 4)}-01-01`);
        const final = toUtcDate(`${key(end).slice(0, 4)}-01-01`);
        title.textContent = unit === 'month' ? yearFormat.format(first) : `${yearFormat.format(first)} – ${yearFormat.format(final)}`;
        setDisabled(previous, start <= lowest || (min !== null && key(start) <= min));
        setDisabled(next, end >= highest || (max !== null && key(end) >= max));
        const rows: HTMLTableRowElement[] = [];
        for (let row = 0; row < 12 / columns; row++) {
            const tr = document.createElement('tr');
            for (let column = 0; column < columns; column++) {
                tr.append(cell(start + row * columns + column));
            }
            rows.push(tr);
        }
        body.replaceChildren(...rows);
        if (hadFocus) {
            activeCell()?.focus();
        }
    }

    function setDisabled(control: HTMLButtonElement, isDisabled: boolean): void {
        if (isDisabled) {
            control.setAttribute('aria-disabled', 'true');
        } else {
            control.removeAttribute('aria-disabled');
        }
    }

    function cell(index: number): HTMLTableCellElement {
        const td = document.createElement('td');
        if (index < lowest || index > highest) {
            td.setAttribute('aria-disabled', 'true');
            return td;
        }
        const date = toUtcDate(unit === 'month' ? `${key(index)}-01` : `${key(index)}-01-01`);
        td.dataset['amValue'] = key(index);
        td.tabIndex = index === active ? 0 : -1;
        td.textContent = short.format(date);
        td.setAttribute('aria-label', long.format(date));
        if (key(index) === value) {
            td.setAttribute('aria-selected', 'true');
        }
        if (key(index) === current) {
            td.setAttribute('aria-current', 'date');
        }
        if (disabled(index)) {
            td.setAttribute('aria-disabled', 'true');
        }
        return td;
    }

    function activeCell(): HTMLTableCellElement | null {
        return body.querySelector<HTMLTableCellElement>(`td[data-am-value="${key(active)}"]`);
    }

    function go(index: number): void {
        const target = clamp(index);
        const samePage = pageStart(target) === pageStart(active);
        active = target;
        if (!samePage) {
            render();
        }
        body.querySelectorAll<HTMLTableCellElement>('td').forEach(td => {
            td.tabIndex = td.dataset['amValue'] === key(active) ? 0 : -1;
        });
        activeCell()?.focus();
    }

    function onPrevious(): void {
        if (!previous.hasAttribute('aria-disabled')) {
            active = clamp(pageStart(active) - 12);
            render();
        }
    }

    function onNext(): void {
        if (!next.hasAttribute('aria-disabled')) {
            active = clamp(pageStart(active) + 12);
            render();
        }
    }

    function onClick(event: MouseEvent): void {
        const td = (event.target as Element).closest<HTMLTableCellElement>('td[data-am-value]');
        const picked = td?.dataset['amValue'];
        if (picked && body.contains(td) && !td.hasAttribute('aria-disabled')) {
            onSelect(picked);
        }
    }

    function onKeydown(event: KeyboardEvent): void {
        const td = event.target instanceof HTMLTableCellElement ? event.target : null;
        if (!td?.dataset['amValue'] || event.altKey || event.ctrlKey || event.metaKey) {
            return;
        }
        const from = indexOf(td.dataset['amValue']);
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (!td.hasAttribute('aria-disabled')) {
                onSelect(td.dataset['amValue']);
            }
            return;
        }
        const rtl = isRtl(container) ? -1 : 1;
        const column = (from - pageStart(from)) % columns;
        const moves: Record<string, number> = {
            ArrowLeft: -rtl,
            ArrowRight: rtl,
            ArrowUp: -columns,
            ArrowDown: columns,
            Home: -column,
            End: columns - 1 - column,
            PageUp: -12,
            PageDown: 12,
        };
        const step = moves[event.key];
        if (step !== undefined) {
            event.preventDefault();
            go(from + step);
        }
    }

    return {
        update(nextValue: string | null, nextMin: string | null, nextMax: string | null, nextCurrent: string): void {
            value = nextValue;
            min = nextMin;
            max = nextMax;
            current = nextCurrent;
            active = clamp(indexOf(value ?? current));
            render();
        },
        focus(): void {
            activeCell()?.focus();
        },
        destroy(): void {
            previous.removeEventListener('click', onPrevious);
            next.removeEventListener('click', onNext);
            body.removeEventListener('click', onClick);
            body.removeEventListener('keydown', onKeydown);
            head.remove();
            table.remove();
            container.classList.remove('am-calendar');
            delete container.dataset['amPeriod'];
        },
    };
}

// ---------- picker ----------

/**
 * Date, month or year picker. The field shows the value in the locale's format and accepts typing;
 * the value goes in and out as a `YYYY-MM-DD`, `YYYY-MM` or `YYYY` string. The button opens a popover
 * (anchored to it where the browser supports it, centered otherwise) created next to the button,
 * so it works inside a modal `<dialog>`. It does not open on focus: on a phone the keyboard would cover it.
 */
export function createDatePicker(options: DatePickerOptions): DatePickerHandle {
    const mode = options.mode ?? 'date';
    const locale = resolveLocale(options.locale);
    const button = options.button;
    const input = options.input ?? null;
    const labels: DatePickerLabels = { ...DEFAULT_LABELS[mode] };
    for (const [name, text] of Object.entries(options.labels ?? {}) as [keyof DatePickerLabels, string | undefined][]) {
        if (text !== undefined) {
            labels[name] = text;
        }
    }
    const buttonFormat = new Intl.DateTimeFormat(locale, mode === 'date'
        ? { dateStyle: 'long', calendar: 'gregory', timeZone: 'UTC' }
        : mode === 'month' ? { month: 'long', year: 'numeric', calendar: 'gregory', timeZone: 'UTC' } : { year: 'numeric', calendar: 'gregory', timeZone: 'UTC' });

    let value = isValue(options.value, mode) ? options.value : '';
    let isInvalid = false;
    let isStale = false;
    let min = bound(options.min);
    let max = bound(options.max);
    let todayDate = isDate(options.today) ? options.today : today();
    const ownLabel = button.getAttribute('aria-label');
    const ownText = button.textContent;

    const popover = document.createElement('div');
    popover.id = `am-datepicker-${++nextId}`;
    popover.className = 'am-datepicker';
    popover.popover = 'auto';
    popover.setAttribute('role', 'dialog');
    popover.setAttribute('aria-label', labels.open);
    // The grid goes in its own element: .am-calendar sets display and would beat the browser's rule that hides a closed popover.
    const content = document.createElement('div');
    popover.append(content);
    let todayControl: HTMLButtonElement | null = null;
    if (options.todayButton) {
        todayControl = document.createElement('button');
        todayControl.type = 'button';
        todayControl.className = 'am-datepicker-today';
        todayControl.textContent = labels.today;
        todayControl.addEventListener('click', onToday);
        popover.append(todayControl);
    }
    (options.popoverAfter ?? button).after(popover);
    button.setAttribute('popovertarget', popover.id);

    let hidden: HTMLInputElement | null = null;
    if (options.name) {
        hidden = document.createElement('input');
        hidden.type = 'hidden';
        hidden.name = options.name;
        (input ?? button).after(hidden);
    }

    let isOpen = false;
    let grid: CalendarGridHandle | null = null;
    let period: PeriodGrid | null = null;
    if (mode === 'date') {
        grid = createCalendarGrid(content, {
            value: value || null,
            min: min ?? MIN_DATE,
            max,
            today: todayDate,
            locale,
            firstDay: options.firstDay,
            labels: { previous: labels.previous, next: labels.next },
            onSelect: choose,
        });
    } else {
        period = createPeriodGrid(content, mode, locale, labels, choose);
    }

    popover.addEventListener('beforetoggle', onBeforeToggle);
    popover.addEventListener('toggle', onToggle);
    input?.addEventListener('input', onInput);
    input?.addEventListener('change', onCommit);
    input?.addEventListener('blur', onBlur);
    const form = input?.form ?? hidden?.form ?? null;
    let resetTimer: ReturnType<typeof setTimeout> | undefined;
    form?.addEventListener('reset', onReset);
    paint();

    function bound(text: string | null | undefined): string | null {
        // A longer bound is cut to the mode: '2026-11-15' is '2026-11' for a month.
        for (const from of ['date', 'month', 'year'] as const) {
            if (SIZE[from] >= SIZE[mode] && isValue(text, from)) {
                return text.slice(0, SIZE[mode]);
            }
        }
        return null;
    }

    function current(): string {
        if (mode === 'year') {
            return todayDate.slice(0, 4);
        }
        return mode === 'month' ? todayDate.slice(0, 7) : todayDate;
    }

    function paint(): void {
        if (hidden) {
            hidden.value = value;
        }
        const shown = value ? buttonFormat.format(toUtcDate(firstDay(value, mode))) : '';
        if (input) {
            if (value && document.activeElement !== input) {
                input.value = formatValue(value, mode, locale);
            }
            button.setAttribute('aria-label', shown ? `${labels.open}, ${shown}` : labels.open);
        } else {
            button.textContent = shown || labels.empty;
        }
    }

    function set(next: string, nextInvalid: boolean): void {
        input?.setCustomValidity(nextInvalid ? labels.invalid : '');
        if (next === value && nextInvalid === isInvalid) {
            return;
        }
        value = next;
        isInvalid = nextInvalid;
        if (hidden) {
            hidden.value = value;
        }
        options.onChange?.(value, { invalid: isInvalid });
    }

    function choose(next: string): void {
        isStale = false;
        set(next, false);
        if (input) {
            input.value = formatValue(next, mode, locale);
        }
        paint();
        if (isOpen) {
            popover.hidePopover();
        }
        // The button, not the field: on a phone the focus in the field would open the keyboard.
        button.focus();
    }

    // ---------- events ----------

    function onInput(this: HTMLInputElement): void {
        isStale = false;
        const parsed = parseValue(this.value, mode, locale);
        set(parsed ?? '', parsed === null);
    }

    function onCommit(this: HTMLInputElement): void {
        if (isStale) {
            // The value changed from outside while the field had the focus: the text follows it.
            isStale = false;
            this.value = value ? formatValue(value, mode, locale) : '';
        } else if (value) {
            this.value = formatValue(value, mode, locale);
        }
        paint();
    }

    // Leaving the field without editing fires no change: an update that came with the focus in it shows now.
    function onBlur(this: HTMLInputElement): void {
        if (isStale) {
            isStale = false;
            this.value = value ? formatValue(value, mode, locale) : '';
        }
    }

    // The form restores the field's default text after the event; hidden inputs keep their value.
    // After a click, a microtask still runs before that restoration, so the next task reads the text.
    function onReset(): void {
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
            isStale = false;
            const parsed = input ? parseValue(input.value, mode, locale) : '';
            set(parsed ?? '', parsed === null);
            paint();
        }, 0);
    }

    function onBeforeToggle(event: Event): void {
        // beforetoggle is synchronous; toggle is queued, so open() and close() in the same task need this.
        isOpen = (event as ToggleEvent).newState === 'open';
        if (isOpen) {
            refreshGrid();
        }
    }

    function refreshGrid(): void {
        grid?.update({ value: value || null, min: min ?? MIN_DATE, max, today: todayDate });
        period?.update(value || null, min, max, current());
        todayControl?.setAttribute('aria-disabled', String(!todayAllowed()));
    }

    function todayAllowed(): boolean {
        const now = current();
        return (min === null || now >= min) && (max === null || now <= max);
    }

    function onToday(): void {
        if (todayAllowed()) {
            choose(current());
        }
    }

    function onToggle(event: Event): void {
        if ((event as ToggleEvent).newState === 'open') {
            grid?.focus();
            period?.focus();
            return;
        }
        // WebKit does not return the focus to the invoker after Esc or a click outside.
        const focused = document.activeElement;
        if (focused === null || focused === document.body || popover.contains(focused)) {
            button.focus();
        }
    }

    return {
        update(state: DatePickerState): void {
            if (state.min !== undefined) {
                min = bound(state.min);
            }
            if (state.max !== undefined) {
                max = bound(state.max);
            }
            if (state.today !== undefined && isDate(state.today)) {
                todayDate = state.today;
            }
            if (state.value !== undefined) {
                const next = isValue(state.value, mode) ? state.value : '';
                if (next !== value || (isInvalid && document.activeElement !== input)) {
                    value = next;
                    isInvalid = false;
                    input?.setCustomValidity('');
                    if (input && document.activeElement === input) {
                        isStale = true;
                    } else if (input) {
                        input.value = value ? formatValue(value, mode, locale) : '';
                    }
                }
            }
            paint();
            if (isOpen) {
                refreshGrid();
            }
        },
        open(): void {
            popover.showPopover();
        },
        close(): void {
            if (isOpen) {
                popover.hidePopover();
            }
        },
        value(): string {
            return value;
        },
        invalid(): boolean {
            return isInvalid;
        },
        destroy(): void {
            const wasOpen = isOpen;
            if (isOpen) {
                popover.hidePopover();
            }
            todayControl?.removeEventListener('click', onToday);
            popover.removeEventListener('beforetoggle', onBeforeToggle);
            popover.removeEventListener('toggle', onToggle);
            input?.removeEventListener('input', onInput);
            input?.removeEventListener('change', onCommit);
            input?.removeEventListener('blur', onBlur);
            form?.removeEventListener('reset', onReset);
            clearTimeout(resetTimer);
            grid?.destroy();
            period?.destroy();
            popover.remove();
            hidden?.remove();
            button.removeAttribute('popovertarget');
            if (ownLabel === null) {
                button.removeAttribute('aria-label');
            } else {
                button.setAttribute('aria-label', ownLabel);
            }
            if (!input) {
                button.textContent = ownText;
            }
            input?.setCustomValidity('');
            if (wasOpen) {
                button.focus();
            }
        },
    };
}

import { createCalendarGrid, createPeriodGrid, isDate, resolveLocale, toUtcDate, today } from './calendar-grid.js';
import type { CalendarGridHandle, PeriodGrid, Weekday } from './calendar-grid.js';
import { isCoarse } from './dialog.js';

export type DatePickerMode = 'date' | 'month' | 'year';

export interface DatePickerLabels {
    /** Button that closes the touch card. */
    close: string;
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
    /** Arrows of the month grid that the calendar title opens (`date` mode). */
    previousYear: string;
    nextYear: string;
    previousYears: string;
    nextYears: string;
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
    /** Text of the chosen value on the button and in its name. Default: the long format of the locale. */
    format?: (value: string) => string | null | undefined;
    /** On touch, opens as a bottom panel. Default: true. */
    panel?: boolean;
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
    date: { open: 'Choose date', previous: 'Previous month', next: 'Next month', invalid: 'Enter a valid date', empty: 'Choose date', today: 'Today', close: 'Close', previousYear: 'Previous year', nextYear: 'Next year', previousYears: 'Previous years', nextYears: 'Next years' },
    month: { open: 'Choose month', previous: 'Previous year', next: 'Next year', invalid: 'Enter a valid month', empty: 'Choose month', today: 'This month', close: 'Close', previousYear: 'Previous year', nextYear: 'Next year', previousYears: 'Previous years', nextYears: 'Next years' },
    year: { open: 'Choose year', previous: 'Previous years', next: 'Next years', invalid: 'Enter a valid year', empty: 'Choose year', today: 'This year', close: 'Close', previousYear: 'Previous year', nextYear: 'Next year', previousYears: 'Previous years', nextYears: 'Next years' },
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
    const title = (input?.labels?.[0] ?? button.labels?.[0])?.textContent?.trim() || labels.open;
    popover.setAttribute('aria-label', labels.open);
    const header = document.createElement('div');
    header.className = 'am-panel-header';
    const heading = document.createElement('strong');
    heading.textContent = title;
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'am-panel-close';
    closeButton.setAttribute('aria-label', labels.close);
    closeButton.addEventListener('click', () => popover.hidePopover());
    header.append(heading, closeButton);
    popover.append(header);
    let lastPointer: string | null = null;
    button.addEventListener('pointerdown', onPointerDown);
    button.addEventListener('keydown', onButtonKey);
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
            labels: { previous: labels.previous, next: labels.next, previousYear: labels.previousYear, nextYear: labels.nextYear, previousYears: labels.previousYears, nextYears: labels.nextYears },
            onSelect: choose,
        });
    } else {
        period = createPeriodGrid(content, mode, locale, labels, choose);
    }

    popover.addEventListener('beforetoggle', onBeforeToggle);
    popover.addEventListener('toggle', onToggle);
    // Below 16px iOS zooms in on focus: the stylesheet keeps the field there on touch.
    input?.setAttribute('data-am-field', '');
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
        const shown = value ? options.format?.(value) ?? buttonFormat.format(toUtcDate(firstDay(value, mode))) : '';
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
            const isPanel = options.panel !== false && (lastPointer ? lastPointer === 'touch' : isCoarse());
            popover.classList.toggle('am-panel', isPanel);
            popover.setAttribute('aria-label', isPanel ? title : labels.open);
            grid?.reset();
            refreshGrid();
        }
    }

    function onPointerDown(event: PointerEvent): void {
        lastPointer = event.pointerType || null;
    }

    function onButtonKey(): void {
        lastPointer = null;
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
            button.removeEventListener('pointerdown', onPointerDown);
            button.removeEventListener('keydown', onButtonKey);
            input?.removeAttribute('data-am-field');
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

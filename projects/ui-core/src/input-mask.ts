// ---------- pure functions: patterns and numbers as strings, no field ----------

/**
 * Pattern tokens: `0` digit, `9` optional digit, `A` letter or digit; anything else is a literal.
 * Alternatives split by `||` are tried in order: the first that takes every typed character wins
 * (`(00) 0000-0000||(00) 00000-0000`).
 */
export type MaskPattern = string;

export interface NumberFormatOptions {
    /** Fraction digits. Default: the currency's, or 2. */
    decimals?: number;
    /** ISO 4217 code (`BRL`): formats as currency in the locale. */
    currency?: string;
    /** Text before and after the number, for units the locale does not format (`kg`). */
    prefix?: string;
    suffix?: string;
    locale?: string;
}

const LETTER_OR_DIGIT = /^[\p{L}0-9]$/u;
const DIGIT = /^[0-9]$/;
const MINUS = /[-−]/;
// Digits beyond this lose precision as a JavaScript number.
const MAX_DIGITS = 15;

type Fate = 'slot' | 'literal' | 'drop';

interface Shaped {
    text: string;
    /** Characters placed in slots, without literals. */
    value: string;
    complete: boolean;
    /** For each character of `text`: true when it fills a slot. */
    slots: boolean[];
    /** For each character of the source: where it went. */
    fates: Fate[];
    /** Source characters the pattern would take but had no room for. */
    dropped: number;
}

function isSlot(token: string): boolean {
    return token === '0' || token === '9' || token === 'A';
}

function isLetterOrDigit(ch: string): boolean {
    return LETTER_OR_DIGIT.test(ch);
}

function isDigit(ch: string): boolean {
    return DIGIT.test(ch);
}

function accepts(token: string, ch: string): boolean {
    return token === 'A' ? isLetterOrDigit(ch) : isDigit(ch);
}

/** Letters and digits of `value`, without the literals of a mask. */
export function unmask(value: string): string {
    return [...value].filter(isLetterOrDigit).join('');
}

function literalRun(pattern: string, from: number): string {
    let end = from;
    while (end < pattern.length && !isSlot(pattern[end])) {
        end++;
    }
    return pattern.slice(from, end);
}

function apply(pattern: string, text: string): Shaped {
    const takes = /A/.test(pattern) ? isLetterOrDigit : isDigit;
    const shaped: Shaped = { text: '', value: '', complete: false, slots: [], fates: [], dropped: 0 };
    let pending = '';
    let i = 0;

    function emit(ch: string, slot: boolean): void {
        shaped.text += pending + ch;
        shaped.slots.push(...[...pending].map(() => false), slot);
        pending = '';
    }

    for (let k = 0; k < text.length; k++) {
        const ch = text[k];
        let fate: Fate = 'drop';
        while (i < pattern.length) {
            const token = pattern[i];
            if (!isSlot(token)) {
                // A literal letter or digit (`+55 `) matches only as a whole run, so a typed `5` goes to a slot.
                if (ch === token && (!isLetterOrDigit(token) || text.startsWith(literalRun(pattern, i), k))) {
                    emit(token, false);
                    i++;
                    fate = 'literal';
                    break;
                }
                pending += token;
                i++;
                continue;
            }
            if (accepts(token, ch)) {
                emit(ch, true);
                shaped.value += ch;
                i++;
                fate = 'slot';
                break;
            }
            // A typed literal skips the optional digits before it (`1.` in `099.099.099.099`).
            let next = i;
            while (pattern[next] === '9') {
                next++;
            }
            if (next > i && next < pattern.length && pattern[next] === ch) {
                i = next;
                continue;
            }
            break;
        }
        shaped.fates.push(fate);
        if (fate === 'drop' && takes(ch)) {
            shaped.dropped++;
        }
    }
    shaped.complete = ![...pattern.slice(i)].some(token => token === '0' || token === 'A');
    return shaped;
}

function choose(pattern: MaskPattern, text: string): Shaped {
    const options = pattern.split('||').map(option => apply(option, text));
    return options.find(option => option.dropped === 0) ?? options[options.length - 1];
}

/** `value` (masked or not) in the pattern: `formatMask('12345678909', '000.000.000-00')` → `123.456.789-09`. */
export function formatMask(value: string | null | undefined, pattern: MaskPattern): string {
    return choose(pattern, value ?? '').text;
}

/** True when `value` fills every required slot of the pattern. */
export function isMaskComplete(value: string | null | undefined, pattern: MaskPattern): boolean {
    const text = value ?? '';
    return text !== '' && choose(pattern, text).complete;
}

function numberFormat(options: NumberFormatOptions): Intl.NumberFormat {
    const style = options.currency ? { style: 'currency', currency: options.currency } as const : {};
    const fallback = options.currency ? new Intl.NumberFormat(options.locale, style).resolvedOptions().maximumFractionDigits : 2;
    const decimals = Math.min(Math.max(0, Math.floor(options.decimals ?? fallback ?? 2)), 10);
    return new Intl.NumberFormat(options.locale, { ...style, minimumFractionDigits: decimals, maximumFractionDigits: decimals, numberingSystem: 'latn' });
}

function decimalsOf(options: NumberFormatOptions): number {
    return numberFormat(options).resolvedOptions().maximumFractionDigits ?? 2;
}

function decimalSeparator(locale: string | undefined): string {
    return new Intl.NumberFormat(locale).formatToParts(1.5).find(part => part.type === 'decimal')?.value ?? '.';
}

/** `formatNumber(1234.5, { currency: 'BRL', locale: 'pt-BR' })` → `R$ 1.234,50`; `''` for null. */
export function formatNumber(value: number | null | undefined, options: NumberFormatOptions = {}): string {
    if (value === null || value === undefined || !Number.isFinite(value)) {
        return '';
    }
    return `${options.prefix ?? ''}${numberFormat(options).format(value)}${options.suffix ?? ''}`;
}

function fromDigits(digits: string, decimals: number, negative: boolean): number | null {
    // Only zeros left (Backspace on `0,01`) empties the field, so the person can clear it.
    if (digits === '') {
        return null;
    }
    const padded = digits.padStart(decimals + 1, '0');
    const text = decimals ? `${padded.slice(0, -decimals)}.${padded.slice(-decimals)}` : padded;
    const value = Number(text);
    return negative && value !== 0 ? -value : value;
}

// ---------- field helpers ----------

export interface MaskOptions {
    pattern: MaskPattern;
    /** Masked or raw. Default: the field's text. */
    value?: string | null;
    /** The value keeps the literals (`192.168.0.1`). Default: letters and digits only. */
    keepMask?: boolean;
    uppercase?: boolean;
    /** Called when the value or `complete` changes. */
    onChange?: (value: string, state: { complete: boolean }) => void;
}

export interface MaskHandle {
    update(state: { value?: string | null; pattern?: MaskPattern }): void;
    /** Current value, `''` when empty. */
    value(): string;
    /** True when the field fills every required slot. */
    complete(): boolean;
    destroy(): void;
}

export interface NumberInputOptions extends NumberFormatOptions {
    /** Default: the field's text, as a JavaScript number (`1234.5`) or in the locale (`1.234,50`). */
    value?: number | null;
    /** `-` anywhere in the field toggles the sign. Default: false. */
    allowNegative?: boolean;
    /** Called when the value changes; `null` when the field is empty. */
    onChange?: (value: number | null) => void;
}

export interface NumberInputHandle {
    update(state: { value?: number | null }): void;
    value(): number | null;
    destroy(): void;
}

interface Edit {
    text: string;
    caret: number;
    /** Leave the caret after the literals that follow it. Default: when the caret follows a typed literal. */
    afterLiteral?: boolean;
}

/**
 * Backspace or Delete next to a literal would remove only the literal, which the format puts back:
 * the edit removes the nearest significant character instead. `flags` marks the significant ones.
 */
function deletion(input: HTMLInputElement, event: InputEvent, flags: boolean[], nativeAtEnd: boolean): Edit | null {
    const start = input.selectionStart;
    if (start === null || start !== input.selectionEnd) {
        return null;
    }
    const value = input.value;
    if (event.inputType === 'deleteContentBackward') {
        // A separator the person just typed at the end (`123.`) goes away on its own.
        if (start === 0 || flags[start - 1] || (nativeAtEnd && start === value.length)) {
            return null;
        }
        let at = start;
        while (at > 0 && !flags[at - 1]) {
            at--;
        }
        if (at === 0) {
            return null;
        }
        return { text: value.slice(0, at - 1) + value.slice(at), caret: at - 1, afterLiteral: false };
    }
    if (event.inputType === 'deleteContentForward') {
        if (start === value.length || flags[start]) {
            return null;
        }
        let at = start;
        while (at < value.length && !flags[at]) {
            at++;
        }
        if (at === value.length) {
            return null;
        }
        return { text: value.slice(0, at) + value.slice(at + 1), caret: start, afterLiteral: false };
    }
    return null;
}

function place(input: HTMLInputElement, flags: boolean[], before: number, afterLiteral: boolean): void {
    let at = 0;
    for (let seen = 0; at < flags.length && seen < before; at++) {
        if (flags[at]) {
            seen++;
        }
    }
    if (afterLiteral) {
        while (at < flags.length && !flags[at]) {
            at++;
        }
    }
    if (input.ownerDocument.activeElement === input) {
        input.setSelectionRange(at, at);
    }
}

function caretEdit(input: HTMLInputElement): Edit {
    return { text: input.value, caret: input.selectionStart ?? input.value.length };
}

function restoreMode(input: HTMLInputElement, own: string | null): void {
    input.removeAttribute('data-am-field');
    if (own === null) {
        input.removeAttribute('inputmode');
    } else {
        input.setAttribute('inputmode', own);
    }
}

/** Listeners shared by both helpers: edits, IME composition and form reset. */
function listen(input: HTMLInputElement, handlers: { beforeInput(event: InputEvent): void; edit(): void; reset(): void }): () => void {
    function onBeforeInput(event: InputEvent): void {
        // Without cancelable the browser applies the edit anyway; the input event formats it.
        if (event.cancelable && !event.isComposing) {
            handlers.beforeInput(event);
        }
    }

    function onInput(event: Event): void {
        // An IME owns the text while composing; formatting it now breaks the composition.
        if (!(event as InputEvent).isComposing) {
            handlers.edit();
        }
    }

    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    function onReset(): void {
        // The reset event comes before the browser restores the text; after a click, a microtask still runs
        // before that restoration, so the next task formats it.
        clearTimeout(resetTimer);
        resetTimer = setTimeout(handlers.reset, 0);
    }

    const form = input.form;
    input.addEventListener('beforeinput', onBeforeInput);
    input.addEventListener('input', onInput);
    input.addEventListener('compositionend', handlers.edit);
    form?.addEventListener('reset', onReset);
    return () => {
        input.removeEventListener('beforeinput', onBeforeInput);
        input.removeEventListener('input', onInput);
        input.removeEventListener('compositionend', handlers.edit);
        form?.removeEventListener('reset', onReset);
        clearTimeout(resetTimer);
    };
}

/**
 * Formats `input` with a pattern while the person types, keeping the caret next to the same
 * character on edits in the middle, Backspace over a literal and paste.
 */
export function createMask(input: HTMLInputElement, options: MaskOptions): MaskHandle {
    let pattern = options.pattern;
    let current = '';
    let full = false;
    const ownMode = input.getAttribute('inputmode');
    // Below 16px iOS zooms in on focus: the stylesheet keeps the field there on touch.
    input.setAttribute('data-am-field', '');

    function mode(): void {
        input.setAttribute('inputmode', /A/.test(pattern) ? 'text' : 'numeric');
    }

    function upper(text: string): string {
        return options.uppercase ? text.toUpperCase() : text;
    }

    function shape(text: string): Shaped {
        return choose(pattern, upper(text));
    }

    function valueOf(shaped: Shaped): string {
        return options.keepMask ? shaped.text : shaped.value;
    }

    /** Shows `shaped` and calls onChange when the value differs from `known` or `complete` changes. */
    function commit(shaped: Shaped, known: string): void {
        const value = valueOf(shaped);
        const changed = value !== known || shaped.complete !== full;
        current = value;
        full = shaped.complete;
        if (changed) {
            options.onChange?.(current, { complete: full });
        }
    }

    function render(edit: Edit): void {
        const text = upper(edit.text);
        // Counted on the uppercased text: `ß` becomes `SS`.
        const caret = upper(edit.text.slice(0, edit.caret)).length;
        const shaped = choose(pattern, text);
        const head = shaped.fates.slice(0, caret);
        const before = head.filter(fate => fate === 'slot').length;
        const afterLiteral = edit.afterLiteral ?? head.filter(fate => fate !== 'drop').at(-1) === 'literal';
        input.value = shaped.text;
        place(input, shaped.slots, before, afterLiteral);
        commit(shaped, current);
    }

    function set(text: string, known: string): void {
        const shaped = shape(text);
        input.value = shaped.text;
        commit(shaped, known);
    }

    mode();
    const initial = shape(options.value ?? input.value);
    full = initial.complete;
    set(initial.text, valueOf(initial));
    const stop = listen(input, {
        beforeInput(event) {
            const edit = deletion(input, event, shape(input.value).slots, true);
            if (edit) {
                event.preventDefault();
                render(edit);
            }
        },
        edit() {
            render(caretEdit(input));
        },
        reset() {
            set(input.value, current);
        },
    });

    return {
        update(state) {
            if (state.pattern !== undefined && state.pattern !== pattern) {
                pattern = state.pattern;
                mode();
                set(input.value, current);
            }
            if (state.value !== undefined && valueOf(shape(state.value ?? '')) !== current) {
                set(state.value ?? '', state.value ?? '');
            }
        },
        value: () => current,
        complete: () => full,
        destroy() {
            stop();
            restoreMode(input, ownMode);
        },
    };
}

/**
 * Number or currency typed from the right, as on a card machine: `1`, `12`, `123` show
 * `0,01`, `0,12`, `1,23`. The value is a number (`null` when empty), formatted with `Intl`.
 */
export function createNumberInput(input: HTMLInputElement, options: NumberInputOptions = {}): NumberInputHandle {
    const decimals = decimalsOf(options);
    const separator = decimalSeparator(options.locale);
    const negatives = options.allowNegative === true;
    let current: number | null = null;
    const ownMode = input.getAttribute('inputmode');
    // Below 16px iOS zooms in on focus: the stylesheet keeps the field there on touch.
    input.setAttribute('data-am-field', '');

    /** Digits of the number, without those of `prefix` and `suffix` (`m2`). */
    function digitsOf(text: string): boolean[] {
        const flags = [...text].map(isDigit);
        for (const [affix, at] of [[options.prefix, text.indexOf(options.prefix ?? '')], [options.suffix, text.lastIndexOf(options.suffix ?? '')]] as const) {
            if (affix && at >= 0) {
                flags.fill(false, at, at + affix.length);
            }
        }
        return flags;
    }

    /** Rounded to `decimals`, positive without `allowNegative`; null beyond 15 digits. */
    function normalize(value: number | null | undefined): number | null {
        if (value === null || value === undefined || !Number.isFinite(value)) {
            return null;
        }
        const units = Math.round(Math.abs(value) * 10 ** decimals);
        if (units === 0) {
            return 0;
        }
        if (!Number.isSafeInteger(units) || String(units).length > MAX_DIGITS) {
            return null;
        }
        return fromDigits(String(units), decimals, negatives && value < 0);
    }

    /** Text in the locale (`1.234,5`) or pasted: digits and the decimal separator count, the rest is grouping. */
    function parse(text: string): number | null {
        const flags = digitsOf(text);
        let body = '';
        for (let i = 0; i < text.length; i++) {
            if (flags[i] || text.startsWith(separator, i)) {
                body += flags[i] ? text[i] : separator;
            }
        }
        const [whole, ...fraction] = body.split(separator);
        if (whole === '' && fraction.join('') === '') {
            return null;
        }
        const value = Number(`${whole || '0'}.${fraction.join('') || '0'}`);
        return MINUS.test(text) ? -value : value;
    }

    function initial(text: string): number | null {
        const value = Number(text);
        return text.trim() !== '' && Number.isFinite(value) ? value : parse(text);
    }

    function show(value: number | null): void {
        input.value = formatNumber(value, options);
    }

    function caretBefore(after: number): void {
        const flags = digitsOf(input.value);
        place(input, flags, Math.max(0, flags.filter(Boolean).length - after), false);
    }

    /** Sets the value and calls onChange when it differs from `known`. */
    function assign(value: number | null, known: number | null): void {
        current = value;
        show(value);
        if (value !== known) {
            options.onChange?.(value);
        }
    }

    function render(edit: Edit): void {
        const flags = digitsOf(edit.text);
        let digits = '';
        let before = 0;
        for (let i = 0; i < edit.text.length; i++) {
            if (flags[i]) {
                digits += edit.text[i];
                before += i < edit.caret ? 1 : 0;
            }
        }
        const after = digits.length - before;
        const trimmed = digits.replace(/^0+/, '');
        if (trimmed.length > MAX_DIGITS) {
            // Past the precision of a number: the edit is refused.
            show(current);
            caretBefore(after);
            return;
        }
        const minus = [...edit.text].filter(ch => MINUS.test(ch)).length;
        const value = fromDigits(trimmed, decimals, negatives && minus % 2 === 1);
        const previous = current;
        current = value;
        show(value);
        caretBefore(after);
        if (value !== previous) {
            options.onChange?.(value);
        }
    }

    function paste(event: InputEvent): void {
        // In an input the text comes in data; some engines fill dataTransfer instead.
        const text = event.dataTransfer?.getData('text/plain') || event.data;
        if (!text) {
            return;
        }
        event.preventDefault();
        const parsed = parse(text);
        const value = normalize(parsed);
        if (value === null) {
            return;
        }
        assign(value, current);
        caretBefore(0);
    }

    input.setAttribute('inputmode', negatives ? 'text' : decimals ? 'decimal' : 'numeric');
    const start = options.value !== undefined ? options.value : initial(input.value);
    assign(normalize(start), start ?? null);
    const stop = listen(input, {
        beforeInput(event) {
            if (event.inputType === 'insertFromPaste') {
                paste(event);
                return;
            }
            const edit = deletion(input, event, digitsOf(input.value), false);
            if (edit) {
                event.preventDefault();
                render(edit);
            }
        },
        edit() {
            render(caretEdit(input));
        },
        reset() {
            assign(normalize(initial(input.value)), current);
        },
    });

    return {
        update(state) {
            if (state.value === undefined) {
                return;
            }
            const value = normalize(state.value);
            if (value !== current) {
                current = value;
                show(value);
            }
            if (value !== state.value) {
                options.onChange?.(value);
            }
        },
        value: () => current,
        destroy() {
            stop();
            restoreMode(input, ownMode);
        },
    };
}

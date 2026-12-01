// ---------- types ----------

export interface ComboboxLabels {
    empty: string;
    loading: string;
    error: string;
    createError: string;
    minLength: (count: number) => string;
    create: (term: string) => string;
    clear: string;
    remove: (label: string) => string;
}

export interface ComboboxOptions<T> {
    /** Local list, filtered by `search`. */
    items?: T[];
    /** Remote list: called with the typed term after `delay`; `signal` aborts when the term changes. */
    load?: (term: string, signal: AbortSignal) => Promise<T[]>;
    /** Characters before `load` runs. Default: 0 (loads on open). */
    minLength?: number;
    /** Milliseconds between the last key and `load`. Default: 300. */
    delay?: number;
    /** Text of the item in the field and in the search. Default: `String(item)`. */
    label?: (item: T) => string;
    /** Value sent and compared. Default: the label. */
    value?: (item: T) => string;
    /** Local search. Default: the label contains the term, ignoring case and accents. */
    search?: (item: T, term: string) => boolean;
    /** Content of the option (text, or an element built by the project). Default: the label. */
    render?: (item: T) => Node | string;
    /** Text of the chip in `multiple`. Default: the label. */
    chip?: (item: T) => string;
    /** Group of the item; groups keep the order of their first item. */
    group?: (item: T) => string | null | undefined;
    multiple?: boolean;
    /** Button that clears the selection. Default: true. */
    clearable?: boolean;
    /** Arrow that shows the field opens a list. Default: true, false with `load` (it reads as a search). */
    arrow?: boolean;
    /** Close the list after a choice. Default: true. */
    closeOnSelect?: boolean;
    /** Offers the typed term as a new item. */
    create?: (term: string) => T | Promise<T>;
    /** Name of the hidden inputs, one per value, for a native form. */
    name?: string;
    selected?: T[];
    /** Values to select; values not in the list wait for `update({ items })`. */
    values?: string[];
    labels?: Partial<ComboboxLabels>;
    onChange?: (items: T[], values: string[]) => void;
    onOpenChange?: (open: boolean) => void;
}

export interface ComboboxState<T> {
    items?: T[];
    selected?: T[];
    values?: string[];
    disabled?: boolean;
}

export interface ComboboxHandle<T> {
    update(state: ComboboxState<T>): void;
    selected(): T[];
    values(): string[];
    open(): void;
    close(): void;
    destroy(): void;
}

type Entry<T> = { item: T } | { create: string };

const DEFAULT_LABELS: ComboboxLabels = {
    empty: 'No results',
    loading: 'Loading…',
    error: 'Could not load the options',
    createError: 'Could not add the item',
    minLength: count => {
        return `Type ${count} or more characters`;
    },
    create: term => {
        return `Add "${term}"`;
    },
    clear: 'Clear',
    remove: label => {
        return `Remove ${label}`;
    },
};

let nextId = 0;

// ---------- text ----------

function withoutUndefined<T extends object>(source: Partial<T>): Partial<T> {
    return Object.fromEntries(Object.entries(source).filter(([, value]) => value !== undefined)) as Partial<T>;
}

function fold(text: string): string {
    return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** True when `text` contains `term`, ignoring case and accents: for `search` over several fields. */
export function includesText(text: string | null | undefined, term: string): boolean {
    return fold(text ?? '').includes(fold(term.trim()));
}

function sameValues(a: string[], b: string[]): boolean {
    const sorted = [...b].sort();
    return a.length === b.length && [...a].sort().every((value, i) => value === sorted[i]);
}

// ---------- combobox ----------

/**
 * Combobox with a listbox (ARIA pattern with `aria-activedescendant`): the focus stays in `input`,
 * the list opens in a popover anchored to the `.am-combobox` around it (centered without anchor
 * positioning). Local search or `load`, multiple choice with chips, clear, new item and groups.
 */
export function createCombobox<T>(input: HTMLInputElement, options: ComboboxOptions<T> = {}): ComboboxHandle<T> {
    const id = `am-combobox-${++nextId}`;
    const labels: ComboboxLabels = { ...DEFAULT_LABELS, ...withoutUndefined(options.labels ?? {}) };
    const labelOf = options.label ?? ((item: T): string => {
        return String(item);
    });
    const valueOf = options.value ?? labelOf;
    const multiple = options.multiple === true;
    const clearable = options.clearable !== false;
    const closeOnSelect = options.closeOnSelect !== false;
    const minLength = options.minLength ?? 0;
    const wrapper = input.closest<HTMLElement>('.am-combobox');
    if (wrapper === null) {
        throw new Error('createCombobox: the input must be inside an element with the class am-combobox');
    }
    const field: HTMLElement = wrapper;
    const own = ['role', 'aria-autocomplete', 'aria-expanded', 'aria-controls', 'aria-activedescendant', 'autocomplete', 'enterkeyhint']
        .map(name => [name, input.getAttribute(name)] as const);

    let items = options.items ?? [];
    let loaded: T[] = [];
    let selected: T[] = [];
    let pending: string[] = [];
    let shown: Entry<T>[] = [];
    let optionElements: HTMLElement[] = [];
    let active = -1;
    let query = '';
    let isOpen = false;
    let isTyped = false;
    let status: 'idle' | 'loading' | 'error' | 'short' = 'idle';
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | null = null;
    let isCreating = false;
    let isCreateFailed = false;
    // Grows on every change of the selection: a create that resolves after one does not override it.
    let generation = 0;
    let isDestroyed = false;
    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    // ---------- elements ----------

    const popup = document.createElement('div');
    popup.id = `${id}-popup`;
    popup.className = 'am-combobox-popup';
    popup.popover = 'manual';
    const statusLine = document.createElement('div');
    statusLine.className = 'am-combobox-status';
    statusLine.setAttribute('role', 'status');
    const listbox = document.createElement('div');
    listbox.id = `${id}-list`;
    listbox.setAttribute('role', 'listbox');
    const name = input.labels?.[0]?.textContent?.trim();
    if (name) {
        listbox.setAttribute('aria-label', name);
    }
    if (multiple) {
        listbox.setAttribute('aria-multiselectable', 'true');
    }
    popup.append(statusLine, listbox);
    field.after(popup);
    // Each combobox needs its own anchor name, so it is set from here and not in the CSS.
    field.style.setProperty('anchor-name', `--${id}`);
    popup.style.setProperty('position-anchor', `--${id}`);

    const chips = document.createElement('span');
    chips.className = 'am-combobox-chips';
    if (multiple) {
        input.before(chips);
    }
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'am-combobox-clear';
    clear.setAttribute('aria-label', labels.clear);
    clear.textContent = '×';
    if (clearable) {
        input.after(clear);
    }
    const hiddenSlot = document.createElement('span');
    hiddenSlot.hidden = true;
    if (options.name) {
        (clearable ? clear : input).after(hiddenSlot);
    }
    // Not a control: a click on it reaches the field, which toggles the list; the input keeps the focus.
    const arrow = document.createElement('span');
    arrow.className = 'am-combobox-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    if (options.arrow ?? options.load === undefined) {
        field.append(arrow);
    }

    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', listbox.id);
    input.setAttribute('autocomplete', 'off');
    if (!input.hasAttribute('enterkeyhint')) {
        input.setAttribute('enterkeyhint', 'done');
    }

    // ---------- state ----------

    function values(): string[] {
        return [...selected.map(valueOf), ...pending];
    }

    function isSelected(item: T): boolean {
        const value = valueOf(item);
        return selected.some(other => valueOf(other) === value);
    }

    /** Values found in the list (or already selected) become items; the rest waits for the list. */
    function resolve(wanted: string[]): void {
        const known = [...selected, ...items, ...loaded];
        const found: T[] = [];
        const missing: string[] = [];
        for (const value of multiple ? wanted : wanted.slice(0, 1)) {
            const item = known.find(other => valueOf(other) === value);
            if (item === undefined) {
                missing.push(value);
            } else {
                found.push(item);
            }
        }
        selected = found;
        pending = missing;
    }

    function notify(): void {
        generation++;
        options.onChange?.([...selected], values());
    }

    function sync(): void {
        if (!multiple && !isOpen) {
            input.value = selected[0] === undefined ? '' : labelOf(selected[0]);
        }
        chips.replaceChildren(...selected.map(chipOf));
        clear.hidden = values().length === 0;
        clear.disabled = input.disabled;
        hiddenSlot.replaceChildren(...(multiple ? values() : [values()[0] ?? '']).map(value => {
            const hidden = document.createElement('input');
            hidden.type = 'hidden';
            hidden.name = options.name ?? '';
            hidden.value = value;
            hidden.disabled = input.disabled;
            return hidden;
        }));
        if (isOpen) {
            paint();
        }
    }

    function chipOf(item: T): HTMLElement {
        const chip = document.createElement('span');
        chip.className = 'am-combobox-chip';
        const text = (options.chip ?? labelOf)(item);
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = '×';
        remove.disabled = input.disabled;
        remove.setAttribute('aria-label', labels.remove(text));
        remove.addEventListener('click', () => {
            selected = selected.filter(other => valueOf(other) !== valueOf(item));
            sync();
            notify();
            input.focus();
        });
        chip.append(text, remove);
        return chip;
    }

    // ---------- list ----------

    function source(): T[] {
        if (options.load) {
            return status === 'idle' ? loaded : [];
        }
        const search = options.search ?? ((item: T, term: string): boolean => {
            return includesText(labelOf(item), term);
        });
        return query.trim() === '' ? items : items.filter(item => search(item, query));
    }

    function entries(): Entry<T>[] {
        const found: Entry<T>[] = source().map(item => ({ item }));
        const term = query.trim();
        if (options.create && term !== '' && status === 'idle' && !found.some(entry => 'item' in entry && fold(labelOf(entry.item)) === fold(term))) {
            found.push({ create: term });
        }
        return found;
    }

    function optionOf(entry: Entry<T>, index: number): HTMLElement {
        const option = document.createElement('div');
        option.id = `${id}-option-${index}`;
        option.setAttribute('role', 'option');
        if ('create' in entry) {
            option.dataset['amCreate'] = '';
            option.textContent = labels.create(entry.create);
            option.setAttribute('aria-selected', 'false');
        } else {
            option.append(options.render ? options.render(entry.item) : labelNode(labelOf(entry.item)));
            option.setAttribute('aria-selected', String(isSelected(entry.item)));
        }
        return option;
    }

    // A bold copy in ::after reserves the width: choosing an option does not rewrap it.
    function labelNode(label: string): HTMLElement {
        const span = document.createElement('span');
        span.className = 'am-combobox-label';
        span.dataset['amLabel'] = label;
        span.textContent = label;
        return span;
    }

    function paint(): void {
        // The arrows follow the order on screen: items gathered by group, the new item last.
        const groups = new Map<string | null, Entry<T>[]>();
        const extra: Entry<T>[] = [];
        for (const entry of entries()) {
            if ('create' in entry) {
                extra.push(entry);
                continue;
            }
            const key = options.group?.(entry.item) ?? null;
            const list = groups.get(key) ?? [];
            list.push(entry);
            groups.set(key, list);
        }
        shown = [...[...groups.values()].flat(), ...extra];
        optionElements = shown.map(optionOf);
        const children: HTMLElement[] = [];
        let groupIndex = 0;
        let offset = 0;
        for (const [key, list] of groups) {
            const elements = optionElements.slice(offset, offset + list.length);
            offset += list.length;
            if (key === null) {
                children.push(...elements);
                continue;
            }
            const group = document.createElement('div');
            group.setAttribute('role', 'group');
            const title = document.createElement('div');
            title.id = `${id}-group-${groupIndex++}`;
            title.className = 'am-combobox-group';
            title.setAttribute('role', 'presentation');
            title.textContent = key;
            group.setAttribute('aria-labelledby', title.id);
            group.append(title, ...elements);
            children.push(group);
        }
        children.push(...optionElements.slice(offset));
        listbox.replaceChildren(...children);
        listbox.setAttribute('aria-busy', String(status === 'loading'));
        statusLine.textContent = statusText();
        activate(Math.min(active, shown.length - 1), false);
    }

    function statusText(): string {
        if (status === 'loading') {
            return labels.loading;
        }
        if (status === 'error') {
            return labels.error;
        }
        if (isCreateFailed) {
            return labels.createError;
        }
        if (status === 'short') {
            return labels.minLength(minLength);
        }
        return shown.length === 0 ? labels.empty : '';
    }

    function activate(index: number, scroll: boolean): void {
        active = index;
        optionElements.forEach((option, i) => {
            option.toggleAttribute('data-am-active', i === index);
        });
        const option = optionElements[index];
        if (option && isOpen) {
            input.setAttribute('aria-activedescendant', option.id);
            if (scroll) {
                option.scrollIntoView?.({ block: 'nearest' });
            }
        } else {
            input.removeAttribute('aria-activedescendant');
        }
    }

    function firstActive(): number {
        const index = shown.findIndex(entry => 'item' in entry && isSelected(entry.item));
        return index >= 0 && query === '' ? index : shown.length > 0 ? 0 : -1;
    }

    function request(): void {
        clearTimeout(timer);
        controller?.abort();
        controller = null;
        loaded = [];
        if (query.trim().length < minLength) {
            status = 'short';
            paint();
            return;
        }
        status = 'loading';
        paint();
        const asked = query;
        timer = setTimeout(() => {
            const current = new AbortController();
            controller = current;
            Promise.resolve()
                .then(() => options.load?.(asked.trim(), current.signal) ?? [])
                .then(result => {
                    if (current.signal.aborted) {
                        return;
                    }
                    loaded = result;
                    status = 'idle';
                    resolve(values());
                    paint();
                    activate(firstActive(), false);
                }, () => {
                    if (current.signal.aborted) {
                        return;
                    }
                    status = 'error';
                    paint();
                });
        }, options.delay ?? 300);
    }

    function refresh(): void {
        isCreateFailed = false;
        if (options.load) {
            request();
        } else {
            paint();
        }
        activate(firstActive(), true);
    }

    // ---------- choice ----------

    function choose(index: number): void {
        const entry = shown[index];
        if (entry === undefined) {
            return;
        }
        if ('item' in entry) {
            pick(entry.item);
            return;
        }
        const create = options.create;
        if (isCreating || create === undefined) {
            return;
        }
        isCreating = true;
        const asked = generation;
        Promise.resolve()
            .then(() => {
                return create(entry.create);
            })
            .then(item => {
                isCreating = false;
                if (isDestroyed) {
                    return;
                }
                if (!options.load) {
                    items = [...items, item];
                }
                // A choice made while the item was being created wins over it.
                const isOverridden = generation !== asked || (multiple && isSelected(item));
                if (isOverridden) {
                    sync();
                } else {
                    pick(item);
                }
            }, () => {
                isCreating = false;
                if (isDestroyed) {
                    return;
                }
                isCreateFailed = true;
                if (isOpen) {
                    paint();
                }
            });
    }

    function pick(item: T): void {
        isTyped = false;
        if (!multiple) {
            selected = [item];
            pending = [];
        } else if (isSelected(item)) {
            selected = selected.filter(other => valueOf(other) !== valueOf(item));
        } else {
            selected = [...selected, item];
        }
        query = '';
        if (multiple) {
            input.value = '';
        }
        if (closeOnSelect || !multiple) {
            close();
        } else if (options.load) {
            request();
        }
        sync();
        notify();
    }

    // ---------- open and close ----------

    function open(): void {
        if (isOpen || input.matches(':disabled') || isDestroyed) {
            return;
        }
        isOpen = true;
        popup.showPopover();
        input.setAttribute('aria-expanded', 'true');
        refresh();
        options.onOpenChange?.(true);
    }

    function close(): void {
        if (!isOpen) {
            return;
        }
        isOpen = false;
        clearTimeout(timer);
        controller?.abort();
        controller = null;
        popup.hidePopover();
        input.setAttribute('aria-expanded', 'false');
        activate(-1, false);
        // Single choice: typed text that was not chosen goes back to the chosen label; an empty text clears.
        const isErased = !multiple && isTyped && input.value.trim() === '' && clearable && values().length > 0;
        query = '';
        isTyped = false;
        if (multiple) {
            input.value = '';
        }
        if (isErased) {
            selected = [];
            pending = [];
        }
        sync();
        if (isErased) {
            notify();
        }
        options.onOpenChange?.(false);
    }

    // ---------- events ----------

    function onKeyDown(event: KeyboardEvent): void {
        // Enter or an arrow during IME composition belongs to the IME (Safari reports keyCode 229).
        if (event.isComposing || event.keyCode === 229) {
            return;
        }
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                if (!isOpen) {
                    open();
                } else if (!event.altKey && shown.length > 0) {
                    activate((active + 1) % shown.length, true);
                }
                break;
            case 'ArrowUp':
                event.preventDefault();
                if (event.altKey) {
                    close();
                } else if (!isOpen) {
                    open();
                    activate(shown.length - 1, true);
                } else if (shown.length > 0) {
                    activate(active <= 0 ? shown.length - 1 : active - 1, true);
                }
                break;
            case 'Enter':
                if (isOpen) {
                    // The list is open: Enter chooses and does not submit the form.
                    event.preventDefault();
                    if (active >= 0) {
                        choose(active);
                    } else {
                        close();
                    }
                }
                break;
            case 'Escape':
                if (isOpen) {
                    // Closes only the list, not the dialog around it.
                    event.preventDefault();
                    event.stopPropagation();
                    close();
                }
                break;
            case 'Tab':
                close();
                break;
            case 'Backspace':
                if (multiple && input.value === '' && selected.length > 0) {
                    event.preventDefault();
                    selected = selected.slice(0, -1);
                    sync();
                    notify();
                }
                break;
        }
    }

    function onInput(event: Event): void {
        if ((event as InputEvent).isComposing) {
            return;
        }
        query = input.value;
        isTyped = true;
        if (!isOpen) {
            open();
            return;
        }
        refresh();
    }

    function onCompositionEnd(): void {
        query = input.value;
        isTyped = true;
        if (isOpen) {
            refresh();
        } else {
            open();
        }
    }

    function onFieldClick(event: MouseEvent): void {
        if ((event.target as Element).closest('button')) {
            return;
        }
        input.focus();
        if (isOpen && event.target === input) {
            return;
        }
        if (isOpen) {
            close();
        } else {
            open();
        }
    }

    function onFieldPointerDown(event: PointerEvent): void {
        // Safari does not focus a clicked button: the input would blur, close and redraw the chips before the click.
        // The arrow and the field's padding take no focus either: the input would blur, close and the click would reopen it.
        if (event.target !== input) {
            event.preventDefault();
        }
    }

    function onFocusOut(event: FocusEvent): void {
        const next = event.relatedTarget as Node | null;
        if (next === null || !(field.contains(next) || popup.contains(next))) {
            close();
        }
    }

    function onPopupPointerDown(event: PointerEvent): void {
        // The focus stays in the input: the list is read through aria-activedescendant (status line and padding too).
        event.preventDefault();
    }

    function onListClick(event: MouseEvent): void {
        const option = (event.target as Element).closest('[role="option"]');
        const index = optionElements.indexOf(option as HTMLElement);
        if (index >= 0) {
            choose(index);
        }
    }

    function onListPointerMove(event: PointerEvent): void {
        const option = (event.target as Element).closest('[role="option"]');
        const index = optionElements.indexOf(option as HTMLElement);
        if (index >= 0 && index !== active) {
            activate(index, false);
        }
    }

    function onClear(): void {
        selected = [];
        pending = [];
        query = '';
        input.value = '';
        sync();
        notify();
        input.focus();
    }

    const initial = { selected: options.selected, values: options.values };

    function onReset(): void {
        // The reset event comes before the browser restores the fields; after a click, a microtask still
        // runs before that restoration, so the next task does the reset.
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
            const before = values();
            start(initial.selected, initial.values);
            if (!sameValues(before, values())) {
                notify();
            }
        }, 0);
    }

    function start(chosen: T[] | undefined, wanted: string[] | undefined): void {
        generation++;
        isTyped = false;
        if (chosen !== undefined) {
            selected = multiple ? [...chosen] : chosen.slice(0, 1);
            pending = [];
        } else {
            resolve(wanted ?? []);
        }
        query = '';
        close();
        sync();
    }

    const form = input.form;
    input.addEventListener('keydown', onKeyDown);
    input.addEventListener('input', onInput);
    input.addEventListener('compositionend', onCompositionEnd);
    field.addEventListener('click', onFieldClick);
    field.addEventListener('pointerdown', onFieldPointerDown);
    field.addEventListener('focusout', onFocusOut);
    clear.addEventListener('click', onClear);
    popup.addEventListener('pointerdown', onPopupPointerDown);
    listbox.addEventListener('click', onListClick);
    listbox.addEventListener('pointermove', onListPointerMove);
    form?.addEventListener('reset', onReset);
    start(options.selected, options.values);

    return {
        update(state) {
            if (state.disabled !== undefined) {
                input.disabled = state.disabled;
                if (state.disabled) {
                    close();
                }
            }
            if (state.items !== undefined) {
                items = state.items;
                if (pending.length > 0) {
                    resolve(values());
                }
            }
            if (state.selected !== undefined || state.values !== undefined) {
                // The app's selection wins over a pending form reset and a pending create.
                clearTimeout(resetTimer);
                generation++;
                const asked = state.selected?.map(valueOf) ?? state.values ?? [];
                if (state.selected !== undefined) {
                    selected = multiple ? [...state.selected] : state.selected.slice(0, 1);
                    pending = [];
                } else {
                    resolve(asked);
                }
                isTyped = false;
                // Silent when the field holds what was passed; told when it had to drop (one value in single choice).
                if (!sameValues(values(), asked)) {
                    notify();
                }
            }
            sync();
        },
        selected: () => [...selected],
        values,
        open,
        close,
        destroy() {
            isDestroyed = true;
            close();
            clearTimeout(timer);
            clearTimeout(resetTimer);
            controller?.abort();
            input.removeEventListener('keydown', onKeyDown);
            input.removeEventListener('input', onInput);
            input.removeEventListener('compositionend', onCompositionEnd);
            field.removeEventListener('click', onFieldClick);
            field.removeEventListener('pointerdown', onFieldPointerDown);
            field.removeEventListener('focusout', onFocusOut);
            form?.removeEventListener('reset', onReset);
            popup.remove();
            chips.remove();
            clear.remove();
            arrow.remove();
            hiddenSlot.remove();
            field.style.removeProperty('anchor-name');
            for (const [attribute, value] of own) {
                if (value === null) {
                    input.removeAttribute(attribute);
                } else {
                    input.setAttribute(attribute, value);
                }
            }
        },
    };
}

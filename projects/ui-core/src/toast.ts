// ---------- types ----------

export type ToastStyle = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark';

export interface ToastConfig {
    /** Toasts shown at once; the rest wait in a queue. */
    max: number;
    regionLabel: string;
    closeLabel: string;
}

export interface ToastAction {
    label: string;
    /** Runs once; the toast closes even if it throws. */
    onClick: () => void;
}

export interface ToastOptions {
    /** Default: the style's time, or 10 s when there is an action. */
    duration?: number;
    action?: ToastAction;
}

interface Entry {
    title: string;
    message: string | null;
    style: ToastStyle;
    action?: ToastAction;
    remaining: number;
    startedAt: number;
    timer?: ReturnType<typeof setTimeout>;
    hovered: boolean;
    focused: boolean;
    closing: boolean;
    element?: HTMLElement;
    bar?: HTMLElement;
    resolve: () => void;
}

// ---------- icons ----------

const SVG = 'http://www.w3.org/2000/svg';

// Paths from Bootstrap Icons 1.13 (MIT, https://icons.getbootstrap.com).
const ICONS: Record<ToastStyle, string[]> = {
    primary: ['M16 8c0 3.866-3.582 7-8 7a9 9 0 0 1-2.347-.306c-.584.296-1.925.864-4.181 1.234-.2.032-.352-.176-.273-.362.354-.836.674-1.95.77-2.966C.744 11.37 0 9.76 0 8c0-3.866 3.582-7 8-7s8 3.134 8 7M4.5 5a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1zm0 2.5a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1zm0 2.5a.5.5 0 0 0 0 1h4a.5.5 0 0 0 0-1z'],
    secondary: ['M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M4.5 7.5a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1z'],
    success: ['M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0m-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z'],
    danger: ['M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M5.354 4.646a.5.5 0 1 0-.708.708L7.293 8l-2.647 2.646a.5.5 0 0 0 .708.708L8 8.707l2.646 2.647a.5.5 0 0 0 .708-.708L8.707 8l2.647-2.646a.5.5 0 0 0-.708-.708L8 7.293z'],
    warning: ['M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8 4a.905.905 0 0 0-.9.995l.35 3.507a.552.552 0 0 0 1.1 0l.35-3.507A.905.905 0 0 0 8 4m.002 6a1 1 0 1 0 0 2 1 1 0 0 0 0-2'],
    info: ['M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m.93-9.412-1 4.705c-.07.34.029.533.304.533.194 0 .487-.07.686-.246l-.088.416c-.287.346-.92.598-1.465.598-.703 0-1.002-.422-.808-1.319l.738-3.468c.064-.293.006-.399-.287-.47l-.451-.081.082-.381 2.29-.287zM8 5.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2'],
    light: ['M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0m0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13m8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5M3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8m10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0m-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0m9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707M4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708'],
    dark: [
        'M6 .278a.77.77 0 0 1 .08.858 7.2 7.2 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277q.792-.001 1.533-.16a.79.79 0 0 1 .81.316.73.73 0 0 1-.031.893A8.35 8.35 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.75.75 0 0 1 6 .278',
        'M10.794 3.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387a1.73 1.73 0 0 0-1.097 1.097l-.387 1.162a.217.217 0 0 1-.412 0l-.387-1.162A1.73 1.73 0 0 0 9.31 6.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387a1.73 1.73 0 0 0 1.097-1.097zM13.863.099a.145.145 0 0 1 .274 0l.258.774c.115.346.386.617.732.732l.774.258a.145.145 0 0 1 0 .274l-.774.258a1.16 1.16 0 0 0-.732.732l-.258.774a.145.145 0 0 1-.274 0l-.258-.774a1.16 1.16 0 0 0-.732-.732l-.774-.258a.145.145 0 0 1 0-.274l.774-.258c.346-.115.617-.386.732-.732z',
    ],
};
const CLOSE_ICON = ['M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z'];

// ---------- state ----------

// Error stays longer: it may need reading twice or acting on.
const DURATIONS: Partial<Record<ToastStyle, number>> = { warning: 7000, danger: 10000 };
const DEFAULT_DURATION = 4000;
// Touch has no hover to pause the time: reading and reaching the action needs more of it.
const ACTION_DURATION = 10000;

const config: ToastConfig = { max: 5, regionLabel: 'Notifications', closeLabel: 'Close' };
const EXIT_LIMIT = 500;
const shown: Entry[] = [];
const queue: Entry[] = [];
const entries = new WeakMap<Promise<void>, Entry>();
const modals: HTMLDialogElement[] = [];
let region: HTMLElement | undefined;
const observer = typeof MutationObserver === 'function' ? new MutationObserver(onMutations) : undefined;
const watched: MutationObserverInit = { subtree: true, attributes: true, attributeFilter: ['open'] };

// Modals are tracked from load, so the stack keeps the opening order even before the first toast.
if (observer && typeof document !== 'undefined') {
    observer.observe(document.documentElement, watched);
}

// ---------- API ----------

/** Auto-close time for a style: warning 7 s, danger 10 s, the rest 4 s. */
export function toastDuration(style: ToastStyle): number {
    return DURATIONS[style] ?? DEFAULT_DURATION;
}

export function configureToast(options: Partial<ToastConfig>): void {
    Object.assign(config, options);
    if (region) {
        region.setAttribute('aria-label', config.regionLabel);
    }
    while (shown.length < config.max && queue.length > 0) {
        show(queue.shift()!);
    }
}

/**
 * Shows a toast. The promise resolves when it closes (timer, close button, `dismiss` or `dismissAll`).
 * The last argument is the duration or `{ duration, action }`. A duration of `Infinity` keeps it open until closed.
 */
export function send(title: string, message: string | null = null, style: ToastStyle = 'primary', options?: number | ToastOptions): Promise<void> {
    const { duration, action } = typeof options === 'object' ? options : { duration: options, action: undefined };
    let resolve!: () => void;
    const promise = new Promise<void>(r => {
        resolve = r;
    });
    if (!Object.hasOwn(ICONS, style)) {
        style = 'primary';
    }
    const entry: Entry = {
        title,
        message,
        style,
        action,
        remaining: duration ?? (action ? Math.max(toastDuration(style), ACTION_DURATION) : toastDuration(style)),
        startedAt: 0,
        hovered: false,
        focused: false,
        closing: false,
        resolve,
    };
    entries.set(promise, entry);
    if (shown.length < config.max) {
        show(entry);
    } else {
        queue.push(entry);
    }
    return promise;
}

/** Closes the toast returned by `send`. */
export function dismiss(toast: Promise<void>): void {
    const entry = entries.get(toast);
    if (entry) {
        close(entry);
    }
}

export function dismissAll(): void {
    queue.splice(0).forEach(entry => {
        entry.resolve();
    });
    [...shown].forEach(close);
}

export const toast = { send, dismiss, dismissAll };

// ---------- build ----------

function show(entry: Entry): void {
    const element = build(entry);
    entry.element = element;
    shown.push(entry);
    ensureRegion().append(element);
    placeRegion();
    start(entry);
}

function build(entry: Entry): HTMLElement {
    const element = document.createElement('div');
    element.className = 'am-toast';
    element.dataset['amStyle'] = entry.style;
    element.setAttribute('role', entry.style === 'danger' ? 'alert' : 'status');
    element.setAttribute('aria-atomic', 'true');

    const text = document.createElement('div');
    text.className = 'am-toast-text';
    if (entry.title !== '') {
        const title = document.createElement('strong');
        title.className = 'am-toast-title';
        title.textContent = entry.title;
        text.append(title);
    }
    if (entry.message) {
        const message = document.createElement('p');
        message.className = 'am-toast-message';
        message.textContent = entry.message;
        text.append(message);
    }

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'am-toast-close';
    button.setAttribute('aria-label', config.closeLabel);
    button.append(icon(CLOSE_ICON, 'am-toast-close-icon'));
    button.addEventListener('click', () => {
        close(entry);
    });

    element.append(icon(ICONS[entry.style], 'am-toast-icon'), text);
    if (entry.action) {
        element.append(actionButton(entry, entry.action));
    }
    element.append(button);
    if (Number.isFinite(entry.remaining)) {
        const track = document.createElement('div');
        track.className = 'am-toast-progress';
        track.setAttribute('aria-hidden', 'true');
        const bar = document.createElement('div');
        bar.className = 'am-toast-progress-bar';
        bar.style.animationDuration = `${entry.remaining}ms`;
        bar.style.animationPlayState = 'paused';
        track.append(bar);
        element.append(track);
        entry.bar = bar;
    }
    element.addEventListener('pointerenter', () => {
        setPause(entry, 'hovered', true);
    });
    element.addEventListener('pointerleave', () => {
        setPause(entry, 'hovered', false);
    });
    element.addEventListener('focusin', () => {
        setPause(entry, 'focused', true);
    });
    element.addEventListener('focusout', event => {
        if (!element.contains(event.relatedTarget as Node | null)) {
            setPause(entry, 'focused', false);
        }
    });
    return element;
}

function actionButton(entry: Entry, action: ToastAction): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'am-toast-action';
    button.textContent = action.label;
    button.addEventListener('click', () => {
        if (entry.closing) {
            return;
        }
        try {
            action.onClick();
        } finally {
            close(entry);
        }
    });
    return button;
}

function icon(paths: string[], className: string): SVGSVGElement {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    for (const d of paths) {
        const path = document.createElementNS(SVG, 'path');
        path.setAttribute('d', d);
        path.setAttribute('fill', 'currentColor');
        svg.append(path);
    }
    return svg;
}

// ---------- timer and pause ----------

function start(entry: Entry): void {
    if (entry.closing || entry.hovered || entry.focused || entry.timer !== undefined || document.hidden || !Number.isFinite(entry.remaining)) {
        return;
    }
    entry.startedAt = Date.now();
    if (entry.bar) {
        entry.bar.style.animationPlayState = 'running';
    }
    entry.timer = setTimeout(() => {
        close(entry);
    }, entry.remaining);
}

function stop(entry: Entry): void {
    if (entry.timer === undefined) {
        return;
    }
    clearTimeout(entry.timer);
    entry.timer = undefined;
    if (entry.bar) {
        entry.bar.style.animationPlayState = 'paused';
    }
    entry.remaining = Math.max(entry.remaining - (Date.now() - entry.startedAt), 0);
}

function setPause(entry: Entry, reason: 'hovered' | 'focused', value: boolean): void {
    const wasPaused = entry.hovered || entry.focused;
    entry[reason] = value;
    const paused = entry.hovered || entry.focused;
    if (paused === wasPaused) {
        return;
    }
    entry.element?.toggleAttribute('data-am-paused', paused);
    if (paused) {
        stop(entry);
    } else {
        start(entry);
    }
}

// ---------- close ----------

function close(entry: Entry): void {
    const queued = queue.indexOf(entry);
    if (queued !== -1) {
        queue.splice(queued, 1);
        entry.resolve();
        return;
    }
    if (entry.closing || !shown.includes(entry)) {
        return;
    }
    entry.closing = true;
    stop(entry);
    const element = entry.element!;
    element.setAttribute('data-am-closing', '');
    void finished(element).then(() => {
        element.remove();
        shown.splice(shown.indexOf(entry), 1);
        entry.resolve();
        const next = queue.shift();
        if (next) {
            show(next);
        } else {
            placeRegion();
        }
    });
}

/** Waits for the exit transitions only (an infinite animation never finishes), up to a safety limit (hidden tab). */
async function finished(element: HTMLElement): Promise<void> {
    if (typeof element.getAnimations !== 'function' || typeof CSSTransition !== 'function') {
        return;
    }
    const transitions = element.getAnimations().filter(animation => {
        return animation instanceof CSSTransition;
    });
    if (transitions.length === 0) {
        return;
    }
    const all = Promise.allSettled(transitions.map(animation => {
        return animation.finished;
    }));
    await Promise.race([all, new Promise<void>(resolve => {
        setTimeout(resolve, EXIT_LIMIT);
    })]);
}

// ---------- region and top modal ----------

function ensureRegion(): HTMLElement {
    if (!region) {
        region = document.createElement('section');
        region.className = 'am-toast-region';
        region.setAttribute('aria-label', config.regionLabel);
        region.setAttribute('popover', 'manual');
        // Hidden tab: the time stops, so a toast is not missed while the person is away.
        document.addEventListener('visibilitychange', () => {
            shown.forEach(document.hidden ? stop : start);
        });
        // From now on, also child changes: a dialog removed while open fires no attribute change.
        observer?.observe(document.documentElement, { ...watched, childList: true });
    }
    return region;
}

function onMutations(records: MutationRecord[]): void {
    for (const record of records) {
        if (record.type !== 'attributes' || !(record.target instanceof HTMLDialogElement)) {
            continue;
        }
        const dialog = record.target;
        const index = modals.indexOf(dialog);
        if (index !== -1) {
            modals.splice(index, 1);
        }
        if (dialog.open && isModal(dialog)) {
            modals.push(dialog);
        }
    }
    placeRegion();
}

function isModal(dialog: HTMLDialogElement): boolean {
    try {
        return dialog.matches(':modal');
    } catch {
        return false;
    }
}

/** Keeps the region in the top modal dialog (or the body), shown only while it has toasts. */
function placeRegion(): void {
    if (!region) {
        return;
    }
    for (let i = modals.length - 1; i >= 0; i--) {
        if (!modals[i].isConnected || !modals[i].open) {
            modals.splice(i, 1);
        }
    }
    const page = region.ownerDocument;
    const target = modals.at(-1) ?? page.body;
    if (!target) {
        return;
    }
    if (region.parentElement !== target) {
        target.append(region);
        shown.forEach(entry => {
            setPause(entry, 'hovered', matches(entry.element!, ':hover'));
            setPause(entry, 'focused', entry.element!.contains(page.activeElement));
        });
    }
    if (typeof region.togglePopover === 'function') {
        region.togglePopover(shown.length > 0);
    }
}

function matches(element: Element, selector: string): boolean {
    try {
        return element.matches(selector);
    } catch {
        return false;
    }
}

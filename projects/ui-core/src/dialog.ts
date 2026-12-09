// ---------- light dismiss ----------

/**
 * Closes the dialog when a press starts and ends outside its box (on the backdrop).
 * Fallback for `closedby="any"`, missing in Safari. Fires `cancel` first, like the native one,
 * so a `preventDefault()` there keeps the dialog open. Returns the function that removes the listeners.
 * The listeners sit on the window, not on the dialog: in an installed iOS app a tap on the backdrop
 * only reaches the dialog's own listeners when something above it listens too. The press still counts
 * only when its target is the dialog itself, so a press that began inside the content never closes it.
 */
export function lightDismiss(dialog: HTMLDialogElement): () => void {
    const view = dialog.ownerDocument.defaultView ?? window;
    let pressedOutside = false;

    const outside = (event: PointerEvent): boolean => {
        if (event.target !== dialog) {
            return false;
        }
        const box = dialog.getBoundingClientRect();
        return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    };
    const down = (event: PointerEvent): void => {
        pressedOutside = outside(event);
    };
    const up = (event: PointerEvent): void => {
        if (dialog.open && pressedOutside && outside(event)) {
            requestClose(dialog);
        }
        pressedOutside = false;
    };

    view.addEventListener('pointerdown', down);
    view.addEventListener('pointerup', up);
    return () => {
        view.removeEventListener('pointerdown', down);
        view.removeEventListener('pointerup', up);
    };
}

function requestClose(dialog: HTMLDialogElement): void {
    if (typeof dialog.requestClose === 'function') {
        dialog.requestClose();
        return;
    }
    if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) {
        dialog.close();
    }
}

// ---------- scroll lock ----------

const locked = new Map<HTMLDialogElement, () => void>();

/**
 * Locks the page scroll while the dialog stays open and releases it on `close`.
 * Nested dialogs share the lock: it is released when the last one closes.
 * Calling it again for the same dialog returns the same release function.
 * A dialog removed from the page while open fires no `close`: call the returned function on destroy.
 */
export function lockScroll(dialog: HTMLDialogElement): () => void {
    const current = locked.get(dialog);
    if (current) {
        return current;
    }
    const onClose = (): void => {
        // A `close` queued before a reopen in the same task arrives with the dialog open again.
        if (!dialog.open) {
            release();
        }
    };
    const release = (): void => {
        dialog.removeEventListener('close', onClose);
        if (locked.get(dialog) !== release) {
            return;
        }
        locked.delete(dialog);
        if (locked.size === 0) {
            unlock();
        }
    };
    if (locked.size === 0) {
        lock();
    }
    locked.set(dialog, release);
    dialog.addEventListener('close', onClose);
    return release;
}

let releaseViewport: () => void = () => undefined;

function lock(): void {
    const root = document.documentElement;
    releaseViewport = followViewport();
    root.style.setProperty('--am-scrollbar-width', `${Math.max(window.innerWidth - root.clientWidth, 0)}px`);
    root.setAttribute('data-am-scroll-lock', '');
}

function unlock(): void {
    const root = document.documentElement;
    releaseViewport();
    root.removeAttribute('data-am-scroll-lock');
    root.style.removeProperty('--am-scrollbar-width');
}

// ---------- visible viewport ----------

// Below this, the difference is a browser toolbar and not a keyboard.
const KEYBOARD_MIN = 100;
const VIEWPORT_VARS = ['--am-visible-height', '--am-viewport-top', '--am-keyboard-inset'];
let viewportUsers = 0;
let stopViewport: () => void = () => undefined;

/**
 * While the keyboard is up, writes the visible band on the root element (`--am-visible-height`,
 * `--am-viewport-top`, `--am-keyboard-inset`): iOS keeps the layout viewport at full height, so a dialog
 * or sheet would stay under the keyboard. `lockScroll` already calls it. Returns the release function.
 */
export function followViewport(): () => void {
    const view = window.visualViewport;
    if (!view) {
        return () => undefined;
    }
    if (viewportUsers++ === 0) {
        const root = document.documentElement;
        const clear = (): void => {
            for (const name of VIEWPORT_VARS) {
                root.style.removeProperty(name);
            }
        };
        const apply = (): void => {
            // Pinch zoom also shrinks the visual viewport; and iOS 26 may leave `offsetTop` set after the keyboard goes.
            if (view.scale > 1.01 || window.innerHeight - view.height < KEYBOARD_MIN) {
                clear();
                return;
            }
            const values = [view.height, view.offsetTop, Math.max(window.innerHeight - view.height - view.offsetTop, 0)];
            VIEWPORT_VARS.forEach((name, i) => root.style.setProperty(name, `${values[i]}px`));
        };
        view.addEventListener('resize', apply);
        view.addEventListener('scroll', apply);
        apply();
        stopViewport = () => {
            view.removeEventListener('resize', apply);
            view.removeEventListener('scroll', apply);
            clear();
        };
    }
    let released = false;
    return () => {
        if (!released) {
            released = true;
            if (--viewportUsers === 0) {
                stopViewport();
            }
        }
    };
}

// ---------- swipe to close ----------

const SWIPE_CLOSE = 80;
const SWIPE_SLOP = 10;

export function isCoarse(): boolean {
    return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

/**
 * Drag on `handle` moves `panel` with the finger and calls `close` past the threshold: down for a sheet,
 * towards its own side for a `.am-drawer` (pass the drawer as both, so it can be dragged from anywhere).
 * Touch and pen only; on a sheet a press on a control inside the handle is left alone. The handle is marked
 * with `data-am-swipe-handle`, which `ui-core.css` uses for `touch-action`, the grabber bar of a sheet and
 * `data-am-hide-on-swipe`. Returns the removal function.
 */
export function swipeToClose(panel: HTMLElement, handle: HTMLElement, close: () => void): () => void {
    const isSideways = panel.classList.contains('am-drawer');
    const skipped = isSideways ? 'input, select, textarea' : 'button, a, input';
    let start: { x: number; y: number } | null = null;
    let direction = 1;
    let distance = 0;
    let isDragging = false;
    const reset = (): void => {
        start = null;
        distance = 0;
        isDragging = false;
        panel.style.removeProperty('translate');
        panel.style.removeProperty('transition');
    };
    const down = (event: PointerEvent): void => {
        if (event.pointerType === 'mouse' || (event.target as Element).closest(skipped)) {
            return;
        }
        start = { x: event.clientX, y: event.clientY };
        if (isSideways) {
            const towardsEnd = panel.getAttribute('data-am-side') === 'end';
            direction = towardsEnd === (getComputedStyle(panel).direction !== 'rtl') ? 1 : -1;
        } else {
            handle.setPointerCapture?.(event.pointerId);
        }
    };
    const move = (event: PointerEvent): void => {
        if (start === null) {
            return;
        }
        if (isSideways && !isDragging) {
            const across = Math.abs(event.clientX - start.x);
            const along = Math.abs(event.clientY - start.y);
            if (Math.max(across, along) < SWIPE_SLOP) {
                return;
            }
            // Mostly vertical: it is a scroll of the drawer's own list.
            if (along > across) {
                reset();
                return;
            }
            // Only now: capturing on press would take the click away from the links.
            handle.setPointerCapture?.(event.pointerId);
        }
        isDragging = true;
        distance = Math.max(isSideways ? (event.clientX - start.x) * direction : event.clientY - start.y, 0);
        panel.style.transition = 'none';
        panel.style.translate = isSideways ? `${distance * direction}px 0` : `0 ${distance}px`;
    };
    const up = (): void => {
        const isPast = start !== null && distance > SWIPE_CLOSE;
        reset();
        if (isPast) {
            close();
        }
    };
    handle.setAttribute('data-am-swipe-handle', isSideways ? 'x' : '');
    handle.addEventListener('pointerdown', down);
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', reset);
    return () => {
        handle.removeAttribute('data-am-swipe-handle');
        handle.removeEventListener('pointerdown', down);
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('pointercancel', reset);
        reset();
    };
}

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

function lock(): void {
    const root = document.documentElement;
    root.style.setProperty('--am-scrollbar-width', `${Math.max(window.innerWidth - root.clientWidth, 0)}px`);
    root.setAttribute('data-am-scroll-lock', '');
}

function unlock(): void {
    const root = document.documentElement;
    root.removeAttribute('data-am-scroll-lock');
    root.style.removeProperty('--am-scrollbar-width');
}

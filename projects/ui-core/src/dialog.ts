// ---------- light dismiss ----------

/**
 * Closes the dialog when a press starts and ends outside its box (on the backdrop).
 * Fallback for `closedby="any"`, missing in Safari. Fires `cancel` first, like the native one,
 * so a `preventDefault()` there keeps the dialog open. Returns the function that removes the listeners.
 * It also listens to `touchend`: on iOS the pointer events of a tap on the backdrop are not reliable
 * (the press can end as `pointercancel`). A touch keeps the element it started on as its target, so
 * a drag that began inside the content never counts. Whichever event comes first closes the dialog;
 * the other finds it closed.
 */
export function lightDismiss(dialog: HTMLDialogElement): () => void {
    let pressedOutside = false;

    const outside = (event: { target: EventTarget | null; clientX: number; clientY: number }): boolean => {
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
        if (pressedOutside && outside(event)) {
            requestClose(dialog);
        }
        pressedOutside = false;
    };
    const touch = (event: TouchEvent): void => {
        const point = event.changedTouches[0];
        if (dialog.open && point && outside({ target: event.target, clientX: point.clientX, clientY: point.clientY })) {
            requestClose(dialog);
        }
    };

    dialog.addEventListener('pointerdown', down);
    dialog.addEventListener('pointerup', up);
    dialog.addEventListener('touchend', touch);
    return () => {
        dialog.removeEventListener('pointerdown', down);
        dialog.removeEventListener('pointerup', up);
        dialog.removeEventListener('touchend', touch);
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

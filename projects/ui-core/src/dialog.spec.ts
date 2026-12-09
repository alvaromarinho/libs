import { afterEach, describe, expect, it } from 'vitest';
import { lightDismiss, lockScroll, followViewport, swipeToClose } from './dialog';

const root = document.documentElement;

function dialog(): HTMLDialogElement {
    return document.body.appendChild(document.createElement('dialog'));
}

describe('lockScroll', () => {

    afterEach(() => {
        document.body.replaceChildren();
    });

    it('trava ao chamar e solta no close', () => {
        const d = dialog();
        lockScroll(d);
        expect(root.hasAttribute('data-am-scroll-lock')).toBe(true);
        d.dispatchEvent(new Event('close'));
        expect(root.hasAttribute('data-am-scroll-lock')).toBe(false);
        expect(root.style.getPropertyValue('--am-scrollbar-width')).toBe('');
    });

    it('com dois dialogs, só solta quando o último fecha', () => {
        const first = dialog();
        const second = dialog();
        lockScroll(first);
        lockScroll(second);
        second.dispatchEvent(new Event('close'));
        expect(root.hasAttribute('data-am-scroll-lock')).toBe(true);
        first.dispatchEvent(new Event('close'));
        expect(root.hasAttribute('data-am-scroll-lock')).toBe(false);
    });

    it('a função devolvida solta (dialog removido aberto não dispara close)', () => {
        const d = dialog();
        const release = lockScroll(d);
        d.remove();
        release();
        expect(root.hasAttribute('data-am-scroll-lock')).toBe(false);
    });

    it('soltar duas vezes não solta a trava de outro dialog', () => {
        const first = dialog();
        const second = dialog();
        lockScroll(first);
        const release = lockScroll(second);
        release();
        release();
        expect(root.hasAttribute('data-am-scroll-lock')).toBe(true);
        first.dispatchEvent(new Event('close'));
        expect(root.hasAttribute('data-am-scroll-lock')).toBe(false);
    });

    it('close antigo que chega com o dialog reaberto não solta a trava', () => {
        const d = dialog();
        lockScroll(d);
        d.setAttribute('open', '');
        d.dispatchEvent(new Event('close'));
        expect(root.hasAttribute('data-am-scroll-lock')).toBe(true);
        d.removeAttribute('open');
        d.dispatchEvent(new Event('close'));
        expect(root.hasAttribute('data-am-scroll-lock')).toBe(false);
    });

    it('chamada repetida devolve a mesma função de soltar', () => {
        const d = dialog();
        expect(lockScroll(d)).toBe(lockScroll(d));
        d.dispatchEvent(new Event('close'));
        expect(root.hasAttribute('data-am-scroll-lock')).toBe(false);
    });

});


describe('lightDismiss', () => {

    afterEach(() => {
        document.body.replaceChildren();
    });

    function opened(): HTMLDialogElement {
        const d = dialog();
        d.setAttribute('open', '');
        d.close = () => d.removeAttribute('open');
        d.getBoundingClientRect = () => ({ left: 100, right: 300, top: 100, bottom: 300 }) as DOMRect;
        return d;
    }

    function press(target: EventTarget, type: 'pointerdown' | 'pointerup', x: number, y: number): void {
        target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }));
    }

    function tap(target: EventTarget, x: number, y: number): void {
        press(target, 'pointerdown', x, y);
        press(target, 'pointerup', x, y);
    }

    it('toque que começa e termina fora do box, no próprio dialog, pede o fechamento uma vez', () => {
        const d = opened();
        let cancels = 0;
        d.addEventListener('cancel', () => { cancels++; });
        lightDismiss(d);
        tap(d, 50, 50);
        expect(cancels).toBe(1);
        expect(d.hasAttribute('open')).toBe(false);
        tap(d, 50, 50);
        expect(cancels).toBe(1);
    });

    it('toque dentro do box, que nasceu num filho ou que começou dentro não fecha', () => {
        const d = opened();
        const child = d.appendChild(document.createElement('button'));
        lightDismiss(d);
        tap(d, 200, 200);
        tap(child, 50, 50);
        press(d, 'pointerdown', 200, 200);
        press(d, 'pointerup', 50, 50);
        expect(d.hasAttribute('open')).toBe(true);
    });

    it('cancel com preventDefault mantém aberto', () => {
        const d = opened();
        d.addEventListener('cancel', event => event.preventDefault());
        lightDismiss(d);
        tap(d, 50, 50);
        expect(d.hasAttribute('open')).toBe(true);
    });

    it('a função devolvida solta os ouvintes', () => {
        const d = opened();
        lightDismiss(d)();
        tap(d, 50, 50);
        expect(d.hasAttribute('open')).toBe(true);
    });
});

describe('followViewport', () => {
    const view = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 });
    const read = () => document.documentElement.style.getPropertyValue('--am-keyboard-inset');
    const resize = (height: number) => {
        view.height = height;
        view.dispatchEvent(new Event('resize'));
    };

    it('escreve a área visível só com o teclado e limpa ao soltar o último', () => {
        Object.defineProperty(window, 'visualViewport', { configurable: true, value: view });
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
        const first = followViewport();
        const second = followViewport();
        expect(read()).toBe('');

        resize(500);
        expect(read()).toBe('300px');
        resize(760);
        expect(read()).toBe('');

        resize(500);
        first();
        first();
        expect(read()).toBe('300px');
        second();
        expect(read()).toBe('');
    });
});

describe('swipeToClose', () => {
    const drag = (handle: HTMLElement, to: number, pointerType = 'touch') => {
        for (const [type, y] of [['pointerdown', 0], ['pointermove', to], ['pointerup', to]] as const) {
            handle.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientY: y }), { pointerType, pointerId: 1 }));
        }
    };

    it('fecha só além do limite e não responde ao mouse', () => {
        const panel = document.createElement('div');
        const handle = panel.appendChild(document.createElement('div'));
        let closed = 0;
        const stop = swipeToClose(panel, handle, () => closed++);
        expect(handle.hasAttribute('data-am-swipe-handle')).toBe(true);

        drag(handle, 40);
        drag(handle, 200, 'mouse');
        expect(closed).toBe(0);
        drag(handle, 120);
        expect(closed).toBe(1);
        expect(panel.style.translate ?? '').toBe('');
        stop();
        expect(handle.hasAttribute('data-am-swipe-handle')).toBe(false);
        drag(handle, 120);
        expect(closed).toBe(1);
    });

    it('gaveta: arrasta para o próprio lado e ignora rolagem vertical', () => {
        const move = (target: HTMLElement, x: number, y: number) => {
            for (const [type, clientX, clientY] of [['pointerdown', 0, 0], ['pointermove', x, y], ['pointerup', x, y]] as const) {
                target.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX, clientY }), { pointerType: 'touch', pointerId: 1 }));
            }
        };
        const panel = document.body.appendChild(document.createElement('div'));
        panel.className = 'am-drawer';
        const link = panel.appendChild(document.createElement('a'));
        let closed = 0;
        const stop = swipeToClose(panel, panel, () => closed++);
        expect(panel.getAttribute('data-am-swipe-handle')).toBe('x');

        move(link, 120, 0);
        move(link, -120, 200);
        expect(closed).toBe(0);
        move(link, -120, 0);
        expect(closed).toBe(1);
        panel.setAttribute('data-am-side', 'end');
        move(link, -120, 0);
        expect(closed).toBe(1);
        move(link, 120, 0);
        expect(closed).toBe(2);
        panel.style.direction = 'rtl';
        move(link, 120, 0);
        expect(closed).toBe(2);
        move(link, -120, 0);
        expect(closed).toBe(3);
        stop();
        panel.remove();
    });
});

import { afterEach, describe, expect, it } from 'vitest';
import { lightDismiss, lockScroll } from './dialog';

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

    function touchEnd(target: EventTarget, x: number, y: number): void {
        const event = new Event('touchend', { bubbles: true });
        Object.defineProperty(event, 'changedTouches', { value: [{ clientX: x, clientY: y }] });
        target.dispatchEvent(event);
    }

    it('toque que termina fora do box, no próprio dialog, pede o fechamento uma vez', () => {
        const d = opened();
        let cancels = 0;
        d.addEventListener('cancel', () => { cancels++; });
        lightDismiss(d);
        touchEnd(d, 50, 50);
        expect(cancels).toBe(1);
        expect(d.hasAttribute('open')).toBe(false);
        touchEnd(d, 50, 50);
        expect(cancels).toBe(1);
    });

    it('toque dentro do box ou que nasceu num filho não fecha', () => {
        const d = opened();
        const child = d.appendChild(document.createElement('button'));
        lightDismiss(d);
        touchEnd(d, 200, 200);
        touchEnd(child, 50, 50);
        expect(d.hasAttribute('open')).toBe(true);
    });

    it('cancel com preventDefault mantém aberto', () => {
        const d = opened();
        d.addEventListener('cancel', event => event.preventDefault());
        lightDismiss(d);
        touchEnd(d, 50, 50);
        expect(d.hasAttribute('open')).toBe(true);
    });

    it('a função devolvida solta o ouvinte de toque', () => {
        const d = opened();
        lightDismiss(d)();
        touchEnd(d, 50, 50);
        expect(d.hasAttribute('open')).toBe(true);
    });
});

import { afterEach, describe, expect, it } from 'vitest';
import { lockScroll } from './dialog';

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

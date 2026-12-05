import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type ToastStyle, configureToast, dismiss, dismissAll, send, toastDuration } from './toast';

function toasts(): HTMLElement[] {
    return [...document.querySelectorAll<HTMLElement>('.am-toast')];
}

async function settle(ms = 0): Promise<void> {
    await vi.advanceTimersByTimeAsync(ms);
}

describe('toast', () => {

    beforeEach(() => {
        vi.useFakeTimers();
        configureToast({ max: 5 });
    });

    afterEach(async () => {
        dismissAll();
        await settle();
        vi.useRealTimers();
    });

    it('duração por estilo: aviso 7 s, erro 10 s, o resto 4 s', () => {
        expect(toastDuration('warning')).toBe(7000);
        expect(toastDuration('danger')).toBe(10000);
        expect(toastDuration('success')).toBe(4000);
        expect(toastDuration('primary')).toBe(4000);
    });

    it('fecha sozinho no fim da duração do estilo e resolve a promessa', async () => {
        const closed = vi.fn();
        void send('Salvo', null, 'success').then(closed);
        await settle(3999);
        expect(toasts()).toHaveLength(1);
        expect(closed).not.toHaveBeenCalled();
        await settle(1);
        expect(toasts()).toHaveLength(0);
        expect(closed).toHaveBeenCalledOnce();
    });

    it('com ação: botão antes do X, roda uma vez e fecha', async () => {
        const onClick = vi.fn();
        void send('Pronto', null, 'success', { action: { label: '<b>Desfazer</b>', onClick } });
        const buttons = [...toasts()[0].querySelectorAll('button')];
        expect(buttons.map(b => b.className)).toEqual(['am-toast-action', 'am-toast-close']);
        expect(buttons[0].textContent).toBe('<b>Desfazer</b>');
        buttons[0].click();
        buttons[0].click();
        await settle();
        expect(onClick).toHaveBeenCalledOnce();
        expect(toasts()).toHaveLength(0);
    });

    it('com ação dura 10 s, e a duração informada vence', async () => {
        void send('Com ação', null, 'success', { action: { label: 'Desfazer', onClick: () => {} } });
        void send('Curto', null, 'info', { duration: 1000, action: { label: 'Desfazer', onClick: () => {} } });
        await settle(1000);
        expect(toasts()).toHaveLength(1);
        await settle(8999);
        expect(toasts()).toHaveLength(1);
        await settle(1);
        expect(toasts()).toHaveLength(0);
    });

    it('erro dura 10 s e aviso 7 s', async () => {
        void send('Falhou', null, 'danger');
        void send('Atenção', null, 'warning');
        await settle(6999);
        expect(toasts()).toHaveLength(2);
        await settle(1);
        expect(toasts().map(t => t.dataset['amStyle'])).toEqual(['danger']);
        await settle(2999);
        expect(toasts()).toHaveLength(1);
        await settle(1);
        expect(toasts()).toHaveLength(0);
    });

    it('barra de progresso: dura o prazo, pausa com o ponteiro e não existe sem prazo', () => {
        void send('Salvo', null, 'success');
        void send('Fixo', null, 'success', Infinity);
        const [timed, fixed] = toasts();
        const bar = timed.querySelector<HTMLElement>('.am-toast-progress-bar')!;
        expect(bar.style.animationDuration).toBe('4000ms');
        expect(bar.style.animationPlayState).toBe('running');
        timed.dispatchEvent(new Event('pointerenter'));
        expect(bar.style.animationPlayState).toBe('paused');
        timed.dispatchEvent(new Event('pointerleave'));
        expect(bar.style.animationPlayState).toBe('running');
        expect(fixed.querySelector('.am-toast-progress')).toBeNull();
    });

    it('pausa com a aba oculta e retoma com o tempo que faltava', async () => {
        const hidden = vi.spyOn(document, 'hidden', 'get');
        void send('Salvo', null, 'success');
        await settle(3000);
        hidden.mockReturnValue(true);
        document.dispatchEvent(new Event('visibilitychange'));
        await settle(10000);
        expect(toasts()).toHaveLength(1);
        hidden.mockReturnValue(false);
        document.dispatchEvent(new Event('visibilitychange'));
        await settle(999);
        expect(toasts()).toHaveLength(1);
        await settle(1);
        expect(toasts()).toHaveLength(0);
        hidden.mockRestore();
    });

    it('toast que chega com a aba oculta só conta o tempo quando ela volta', async () => {
        const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
        void send('Salvo', null, 'success');
        await settle(10000);
        expect(toasts()).toHaveLength(1);
        hidden.mockReturnValue(false);
        document.dispatchEvent(new Event('visibilitychange'));
        await settle(4000);
        expect(toasts()).toHaveLength(0);
        hidden.mockRestore();
    });

    it('duração explícita vence a do estilo; Infinity não fecha sozinho', async () => {
        void send('Rápido', null, 'danger', 1000);
        void send('Fixo', null, 'success', Infinity);
        await settle(1000);
        expect(toasts().map(t => t.textContent)).toEqual(['Fixo']);
        await settle(60000);
        expect(toasts()).toHaveLength(1);
    });

    it('acima do máximo, o resto espera na fila e entra quando um fecha', async () => {
        configureToast({ max: 2 });
        const first = send('Um', null, 'success', Infinity);
        void send('Dois', null, 'success', Infinity);
        void send('Três', null, 'success', Infinity);
        expect(toasts().map(t => t.querySelector('.am-toast-title')!.textContent)).toEqual(['Um', 'Dois']);
        dismiss(first);
        await settle();
        expect(toasts().map(t => t.querySelector('.am-toast-title')!.textContent)).toEqual(['Dois', 'Três']);
    });

    it('dismiss de um toast na fila resolve sem mostrar', async () => {
        configureToast({ max: 1 });
        void send('Visível', null, 'success', Infinity);
        const queued = send('Na fila', null, 'success', Infinity);
        const closed = vi.fn();
        void queued.then(closed);
        dismiss(queued);
        await settle();
        expect(closed).toHaveBeenCalledOnce();
        expect(toasts().map(t => t.querySelector('.am-toast-title')!.textContent)).toEqual(['Visível']);
    });

    it('dismissAll fecha os visíveis e os da fila', async () => {
        configureToast({ max: 1 });
        const closed = vi.fn();
        void send('A', null, 'success', Infinity).then(closed);
        void send('B', null, 'success', Infinity).then(closed);
        dismissAll();
        await settle();
        expect(closed).toHaveBeenCalledTimes(2);
        expect(toasts()).toHaveLength(0);
    });

    it('o botão fechar fecha o toast', async () => {
        const closed = vi.fn();
        void send('Salvo', null, 'success', Infinity).then(closed);
        toasts()[0].querySelector<HTMLButtonElement>('.am-toast-close')!.click();
        await settle();
        expect(closed).toHaveBeenCalledOnce();
        expect(toasts()).toHaveLength(0);
    });

    it('pausa com o ponteiro em cima e retoma com o tempo que faltava', async () => {
        void send('Salvo', null, 'success');
        await settle(3000);
        toasts()[0].dispatchEvent(new Event('pointerenter'));
        await settle(10000);
        expect(toasts()).toHaveLength(1);
        toasts()[0].dispatchEvent(new Event('pointerleave'));
        await settle(999);
        expect(toasts()).toHaveLength(1);
        await settle(1);
        expect(toasts()).toHaveLength(0);
    });

    it('pausa com o foco dentro e só retoma quando o foco sai do toast', async () => {
        void send('Salvo', null, 'success');
        const element = toasts()[0];
        const close = element.querySelector<HTMLButtonElement>('.am-toast-close')!;
        close.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        await settle(10000);
        expect(toasts()).toHaveLength(1);
        close.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: element }));
        await settle(10000);
        expect(toasts()).toHaveLength(1);
        close.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
        await settle(4000);
        expect(toasts()).toHaveLength(0);
    });

    it('título e mensagem entram como texto, não como marcação', () => {
        void send('<b>x</b>', '<img src=x onerror=alert(1)>', 'success');
        const element = toasts()[0];
        expect(element.querySelector('b')).toBeNull();
        expect(element.querySelector('img')).toBeNull();
        expect(element.querySelector('.am-toast-message')!.textContent).toBe('<img src=x onerror=alert(1)>');
    });

    it('sem mensagem, não cria o parágrafo', () => {
        void send('Só título');
        expect(toasts()[0].querySelector('.am-toast-message')).toBeNull();
    });

    it('sem título, não cria o título; a mensagem fica sozinha', () => {
        void send('', 'Só mensagem');
        expect(toasts()[0].querySelector('.am-toast-title')).toBeNull();
        expect(toasts()[0].querySelector('.am-toast-message')?.textContent).toBe('Só mensagem');
    });

    it('erro é alert; o resto é status', () => {
        void send('Falhou', null, 'danger');
        void send('Atenção', null, 'warning');
        void send('Salvo', null, 'success');
        expect(toasts().map(t => t.getAttribute('role'))).toEqual(['alert', 'status', 'status']);
    });

    it('estilo padrão é primary', () => {
        void send('Oi');
        expect(toasts()[0].dataset['amStyle']).toBe('primary');
    });

    it('a região é criada uma vez, nomeada, e reaproveitada', async () => {
        void send('A');
        dismissAll();
        await settle();
        void send('B');
        void send('C');
        const regions = document.querySelectorAll('.am-toast-region');
        expect(regions).toHaveLength(1);
        expect(regions[0].getAttribute('aria-label')).toBe('Notifications');
        expect(regions[0].getAttribute('popover')).toBe('manual');
        expect(regions[0].querySelectorAll('.am-toast')).toHaveLength(2);
    });

    it('estilo desconhecido (JS sem tipo) vira primary, inclusive na fila', async () => {
        configureToast({ max: 1 });
        const first = send('A', null, 'success', Infinity);
        void send('B', null, 'constructor' as ToastStyle, Infinity);
        dismiss(first);
        await settle();
        expect(toasts().map(t => t.dataset['amStyle'])).toEqual(['primary']);
    });

    it('aumentar o máximo mostra na hora os da fila', () => {
        configureToast({ max: 1 });
        void send('A', null, 'success', Infinity);
        void send('B', null, 'success', Infinity);
        void send('C', null, 'success', Infinity);
        expect(toasts()).toHaveLength(1);
        configureToast({ max: 5 });
        expect(toasts()).toHaveLength(3);
    });

    it('rótulos configuráveis', () => {
        configureToast({ regionLabel: 'Notificações', closeLabel: 'Fechar' });
        void send('A');
        expect(document.querySelector('.am-toast-region')!.getAttribute('aria-label')).toBe('Notificações');
        expect(toasts()[0].querySelector('.am-toast-close')!.getAttribute('aria-label')).toBe('Fechar');
        configureToast({ regionLabel: 'Notifications', closeLabel: 'Close' });
    });

});

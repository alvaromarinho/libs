import { Component, DestroyRef, inject, signal } from '@angular/core';
import { configureToast, dismiss, dismissAll, toast } from '@alvaromarinho/ui-core/toast';
import type { ToastStyle } from '@alvaromarinho/ui-core/toast';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { DemoCardComponent } from '../shared/demo-card.component';
import { PageIndexComponent } from '../shared/page-index.component';
import type { PageSection } from '../shared/page-index.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { SNIPPETS } from './toast.snippets';

const DEFAULT_MAX = 5;
const MAX_LIMIT = 10;

interface StyleItem {
    style: ToastStyle;
    label: string;
    title: string;
    message: string | null;
}

@Component({
    selector: 'ui-toast-example',
    imports: [DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './toast.component.html'
})
export class ToastExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'ts-styles', label: 'Estilos' },
        { id: 'ts-duration', label: 'Duração' },
        { id: 'ts-action', label: 'Ação' },
        { id: 'ts-promise', label: 'Promessa e fechar' },
        { id: 'ts-queue', label: 'Fila e limite' },
        { id: 'ts-pause', label: 'Pausa' },
        { id: 'ts-text', label: 'Texto extremo' },
        { id: 'ts-modal', label: 'Sobre modal' },
        { id: 'ts-config', label: 'Rótulos' },
        { id: 'ts-teclado', label: 'Teclado' },
        { id: 'ts-opcoes', label: 'Opções' },
    ];
    readonly styles: StyleItem[] = [
        { style: 'success', label: 'Sucesso', title: 'Registro salvo', message: 'As alterações foram gravadas.' },
        { style: 'danger', label: 'Erro', title: 'Não foi possível salvar', message: 'Confira a conexão e tente de novo.' },
        { style: 'warning', label: 'Aviso', title: 'Tarefa atrasada', message: 'O prazo venceu há 2 dias.' },
        { style: 'info', label: 'Informação', title: 'Nova versão', message: 'Recarregue a página para usar.' },
        { style: 'primary', label: 'Primário', title: 'Lembrete criado', message: null },
        { style: 'secondary', label: 'Secundário', title: 'Rascunho guardado', message: 'Só neste aparelho.' },
        { style: 'dark', label: 'Escuro', title: 'Modo avião', message: 'As mudanças sobem quando voltar a rede.' },
        { style: 'light', label: 'Claro', title: 'Foto enviada', message: null },
    ];
    closed = signal(0);
    durationLog = signal<string[]>([]);
    undone = signal(0);
    max = signal(DEFAULT_MAX);
    maxLimit = MAX_LIMIT;
    sent = signal(0);
    log = signal<string[]>([]);
    lastClosable: Promise<void> | undefined;

    // ---------- ciclo de vida ----------

    constructor() {
        inject(DestroyRef).onDestroy(() => {
            configureToast({ max: DEFAULT_MAX });
            dismissAll();
        });
    }

    // ---------- ações ----------

    send(style: ToastStyle, title: string, message: string | null): void {
        toast.send(title, message, style);
    }

    sendAction(): void {
        toast.send('Pronto', 'Item feito.', 'success', { action: { label: 'Desfazer', onClick: () => this.undone.update(n => n + 1) } });
    }

    sendDuration(duration: number | undefined, label: string): void {
        const closed = toast.send(label, duration === undefined ? 'Duração do estilo.' : `duration = ${duration}`, 'info', duration);
        closed.then(() => {
            this.durationLog.update(lines => [`${label} fechou`, ...lines].slice(0, 5));
        });
    }

    sendInfinite(): void {
        const closed = toast.send('Sem prazo', 'Só fecha pelo X, por dismiss ou dismissAll.', 'info', Infinity);
        this.lastClosable = closed;
        closed.then(() => {
            this.closed.update(count => count + 1);
            this.log.update(lines => ['Sem prazo fechou', ...lines].slice(0, 5));
        });
    }

    dismissLast(): void {
        if (this.lastClosable) {
            dismiss(this.lastClosable);
        }
    }

    dismissAll(): void {
        dismissAll();
    }

    sendMany(): void {
        for (let index = 1; index <= 8; index++) {
            this.sent.update(count => count + 1);
            toast.send(`Aviso ${index} de 8`, `Até ${this.max()} na tela; o resto espera na fila.`, 'secondary');
        }
    }

    setMax(input: HTMLInputElement): void {
        const max = Math.max(1, Math.min(MAX_LIMIT, Number.parseInt(input.value, 10) || 1));
        input.value = String(max);
        this.max.set(max);
        configureToast({ max });
    }

    sendPause(): void {
        toast.send('Passe o mouse', 'O prazo para enquanto o ponteiro estiver aqui.', 'info', 6000);
    }

    sendMarkup(): void {
        toast.send('<b>Texto</b>', '<img src=x onerror=alert(1)>', 'warning');
    }

    sendLong(): void {
        toast.send('Título longo '.repeat(8), 'Mensagem longa. '.repeat(20), 'info');
    }

    sendUnbroken(): void {
        toast.send('A'.repeat(120), 'B'.repeat(160), 'secondary');
    }

    sendEmpty(): void {
        toast.send('', null, 'secondary');
    }

    sendTitleOnly(): void {
        toast.send('Só título', null, 'success');
    }

    sendMessageOnly(): void {
        toast.send('', 'Só mensagem, sem título.', 'info');
    }

    sendUnknown(): void {
        toast.send('Estilo desconhecido', 'Cai em primary.', 'xyz' as ToastStyle);
    }

    openModal(dialog: HTMLDialogElement): void {
        dialog.showModal();
    }

    sendInModal(): void {
        toast.send('Dentro do modal', 'Continua clicável.', 'success');
    }

}

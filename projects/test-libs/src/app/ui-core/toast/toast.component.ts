import { Component, afterNextRender, signal } from '@angular/core';
import { dismissAll, toast } from '@alvaromarinho/ui-core/toast';
import type { ToastStyle } from '@alvaromarinho/ui-core/toast';
import { NgCollapseComponent } from 'ng-collapse';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { highlightCode } from '../shared/prism';

@Component({
    selector: 'ui-toast-example',
    imports: [NgCollapseComponent, PageHeaderComponent, PageIntroComponent],
    templateUrl: './toast.component.html'
})
export class ToastExampleComponent {

    toggleCode = signal(false);
    closed = signal(0);
    readonly styles: { style: ToastStyle; label: string; title: string; message: string | null; }[] = [
        { style: 'success', label: 'Sucesso', title: 'Registro salvo', message: 'As alterações foram gravadas.' },
        { style: 'danger', label: 'Erro', title: 'Não foi possível salvar', message: 'Confira a conexão e tente de novo.' },
        { style: 'warning', label: 'Aviso', title: 'Tarefa atrasada', message: 'O prazo venceu há 2 dias.' },
        { style: 'info', label: 'Informação', title: 'Nova versão', message: 'Recarregue a página para usar.' },
        { style: 'primary', label: 'Primário', title: 'Lembrete criado', message: null },
        { style: 'secondary', label: 'Secundário', title: 'Rascunho guardado', message: 'Só neste aparelho.' },
        { style: 'dark', label: 'Escuro', title: 'Modo avião', message: 'As mudanças sobem quando voltar a rede.' },
        { style: 'light', label: 'Claro', title: 'Foto enviada', message: null },
    ];

    constructor() {
        afterNextRender(() => {
            highlightCode();
        });
    }

    send(style: ToastStyle, title: string, message: string | null) {
        toast.send(title, message, style);
    }

    sendSticky() {
        toast.send('Sem prazo', 'Este só fecha pelo X.', 'info', Infinity).then(() => {
            this.closed.update(count => count + 1);
        });
    }

    sendMany() {
        for (let index = 1; index <= 8; index++) {
            toast.send(`Aviso ${index} de 8`, 'Até 5 na tela; o resto espera na fila.', 'secondary');
        }
    }

    dismissAll() {
        dismissAll();
    }

}

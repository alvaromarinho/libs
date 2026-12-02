import { Component, inject, signal } from '@angular/core';
import { NgBsToastService } from 'ng-bs-toast-service';
import type { ToastPosition, ToastStyle, ToastTheme } from 'ng-bs-toast-service';
import { PageHeaderComponent } from '../shared/page-header/page-header.component';
import { DemoCardComponent } from '../ui-core/shared/demo-card.component';
import { PageIndexComponent } from '../ui-core/shared/page-index.component';
import type { PageSection } from '../ui-core/shared/page-index.component';
import { PageIntroComponent } from '../ui-core/shared/page-intro.component';
import { SNIPPETS } from './ng-bs-toast-service.snippets';

const STYLES: ToastStyle[] = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'];
const POSITIONS: ToastPosition[] = ['top-start', 'top-center', 'top-end', 'middle-center', 'bottom-start', 'bottom-center', 'bottom-end'];
const THEMES: ToastTheme[] = ['bootstrap', 'bootstrap-dark'];
const DURATIONS = [
    { style: 'primary', label: 'Padrão (4 s)', duration: undefined },
    { style: 'warning', label: 'Aviso (7 s)', duration: undefined },
    { style: 'danger', label: 'Erro (10 s)', duration: undefined },
    { style: 'info', label: '1 s', duration: 1000 },
    { style: 'info', label: '15 s', duration: 15000 },
] as const;

@Component({
    selector: 'bs-toast-example',
    imports: [DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './ng-bs-toast-service.component.html'
})
export class BsToastExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'tg-estilos', label: 'Estilos, tema e posição' },
        { id: 'tg-duracao', label: 'Duração e pausa' },
        { id: 'tg-fila', label: 'Fila' },
        { id: 'tg-fechamento', label: 'Fechamento' },
        { id: 'tg-pior', label: 'Pior caso' },
        { id: 'tg-teclado', label: 'Teclado e leitor de tela' },
        { id: 'tg-api', label: 'Opções e funções' },
    ];
    readonly styles = STYLES;
    readonly positions = POSITIONS;
    readonly themes = THEMES;
    readonly durations = DURATIONS;
    theme = signal<ToastTheme>('bootstrap');
    position = signal<ToastPosition>('top-end');
    lastSent = signal('nenhum');
    closeLog = signal<string[]>([]);

    private toastService = inject(NgBsToastService);

    // ---------- ações ----------

    send(style: ToastStyle): void {
        this.note(`${style}, tema ${this.theme()}, ${this.position()}`);
        this.toastService.send(this.title(style), 'Passe o mouse para pausar a barra de progresso.', style, undefined, this.options());
    }

    sendTitleOnly(): void {
        this.note('só título');
        this.toastService.send('Apenas título, sem mensagem', null, 'primary', undefined, this.options());
    }

    sendAll(): void {
        this.note('os 8 estilos em sequência');
        STYLES.forEach((style, index) => {
            setTimeout(() => {
                this.toastService.send(this.title(style), 'Mensagem', style, undefined, this.options());
            }, index * 300);
        });
    }

    sendDuration(style: ToastStyle, label: string, duration: number | undefined): void {
        this.note(`${style}, ${label}`);
        this.toastService.send(label, 'Passe o mouse: a barra para e o tempo restante é guardado.', style, duration, this.options());
    }

    sendQueue(count: number): void {
        this.note(`${count} de uma vez, máximo 5 visíveis por posição`);
        for (let index = 1; index <= count; index++) {
            this.toastService.send(`Toast ${index}`, 'Fila de notificações', 'primary', 6000, this.options());
        }
    }

    sendWithClose(): void {
        this.note('aguardando o fechamento');
        this.toastService.send('Fecho em 3 s', 'Ou pelo X: o Observable completa do mesmo jeito.', 'info', 3000, this.options())
            .subscribe(() => {
                this.closeLog.update(lines => [`send() completou às ${new Date().toLocaleTimeString('pt-BR')}`, ...lines].slice(0, 4));
            });
    }

    dismissAll(): void {
        this.note('dismissAll()');
        this.toastService.dismissAll();
    }

    sendWorst(kind: 'long' | 'html' | 'zero' | 'positions'): void {
        this.note(`pior caso: ${kind}`);
        if (kind === 'long') {
            this.toastService.send('T'.repeat(5) + ' título muito longo '.repeat(8), 'M'.repeat(300), 'warning', undefined, this.options());
        } else if (kind === 'html') {
            this.toastService.send('<b>Título</b> com tag', '<img src="x" onerror="alert(1)"> aparece como texto', 'danger', undefined, this.options());
        } else if (kind === 'zero') {
            this.toastService.send('Duração 0', 'Fecha assim que aparece.', 'secondary', 0, this.options());
        } else {
            POSITIONS.forEach(position => {
                this.toastService.send(position, 'Um em cada posição', 'success', 6000, { theme: this.theme(), position });
            });
        }
    }

    // ---------- privados ----------

    private options(): { theme: ToastTheme; position: ToastPosition } {
        return { theme: this.theme(), position: this.position() };
    }

    private note(text: string): void {
        this.lastSent.set(text);
    }

    private title(style: ToastStyle): string {
        return style.charAt(0).toUpperCase() + style.slice(1);
    }

}

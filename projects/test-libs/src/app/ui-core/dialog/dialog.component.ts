import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { lightDismiss, lockScroll } from '@alvaromarinho/ui-core/dialog';
import { toast } from '@alvaromarinho/ui-core/toast';
import { NgCollapseComponent } from 'ng-collapse';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { highlightCode } from '../shared/prism';

@Component({
    selector: 'ui-dialog-example',
    imports: [NgCollapseComponent, PageHeaderComponent, PageIntroComponent],
    templateUrl: './dialog.component.html'
})
export class DialogExampleComponent {

    toggleCode = signal(false);
    chosen = signal('nenhuma');

    private host = inject<ElementRef<HTMLElement>>(ElementRef);
    private cleanups: (() => void)[] = [];

    constructor() {
        afterNextRender(() => {
            this.host.nativeElement.querySelectorAll('dialog').forEach(dialog => {
                this.cleanups.push(lightDismiss(dialog));
            });
            highlightCode();
        });
        inject(DestroyRef).onDestroy(() => {
            this.host.nativeElement.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(dialog => {
                lockScroll(dialog)();
            });
            this.cleanups.forEach(cleanup => {
                cleanup();
            });
        });
    }

    open(dialog: HTMLDialogElement) {
        dialog.showModal();
        lockScroll(dialog);
    }

    save(dialog: HTMLDialogElement) {
        dialog.close();
        toast.send('Registro salvo', 'As alterações foram gravadas.', 'success');
    }

    remove(...dialogs: HTMLDialogElement[]) {
        dialogs.forEach(dialog => {
            dialog.close();
        });
        toast.send('Item apagado', 'Ele saiu da lista.', 'success');
    }

    choose(action: string, menu: HTMLElement) {
        this.chosen.set(action);
        menu.hidePopover();
    }

}

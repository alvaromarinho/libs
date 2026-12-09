import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { lightDismiss, lockScroll, swipeToClose } from '@alvaromarinho/ui-core/dialog';
import { toast } from '@alvaromarinho/ui-core/toast';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { DemoCardComponent } from '../shared/demo-card.component';
import { PageIndexComponent } from '../shared/page-index.component';
import type { PageSection } from '../shared/page-index.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { SNIPPETS } from './dialog.snippets';

@Component({
    selector: 'ui-dialog-example',
    imports: [DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './dialog.component.html'
})
export class DialogExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'dl-modal', label: 'Modal' },
        { id: 'dl-form', label: 'Formulário' },
        { id: 'dl-long', label: 'Corpo longo' },
        { id: 'dl-guard', label: 'Proteger' },
        { id: 'dl-drawer', label: 'Gaveta e folha' },
        { id: 'dl-lock', label: 'Com e sem trava' },
        { id: 'dl-menu', label: 'Menu' },
        { id: 'dl-tip', label: 'Dica' },
        { id: 'dl-details', label: 'Detalhes' },
        { id: 'dl-teclado', label: 'Teclado' },
        { id: 'dl-opcoes', label: 'Classes e funções' },
    ];
    chosen = signal('nenhuma');
    formResult = signal('nenhum');
    guardMessage = signal('');
    lockInfo = signal('');
    isDirty = false;

    // ---------- ciclo de vida ----------

    private host = inject<ElementRef<HTMLElement>>(ElementRef);
    private cleanups: (() => void)[] = [];

    constructor() {
        afterNextRender(() => {
            this.host.nativeElement.querySelectorAll<HTMLDialogElement>('dialog:not([data-no-dismiss])').forEach(dialog => {
                this.cleanups.push(lightDismiss(dialog));
            });
            this.host.nativeElement.querySelectorAll<HTMLDialogElement>('dialog.am-sheet:not([data-am-side])').forEach(sheet => {
                const handle = sheet.querySelector<HTMLElement>('.am-dialog-header');
                if (handle) {
                    this.cleanups.push(swipeToClose(sheet, handle, () => sheet.close()));
                }
            });
            this.host.nativeElement.querySelectorAll<HTMLDialogElement>('dialog.am-drawer').forEach(drawer => {
                this.cleanups.push(swipeToClose(drawer, drawer, () => drawer.close()));
            });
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

    // ---------- ações ----------

    open(dialog: HTMLDialogElement): void {
        dialog.returnValue = '';
        dialog.showModal();
        lockScroll(dialog);
        const root = document.documentElement;
        const width = root.style.getPropertyValue('--am-scrollbar-width') || '0px';
        this.lockInfo.set(`data-am-scroll-lock ${root.hasAttribute('data-am-scroll-lock') ? 'ativo' : 'inativo'}, barra de ${width}`);
    }

    openUnlocked(dialog: HTMLDialogElement): void {
        dialog.showModal();
    }

    save(dialog: HTMLDialogElement): void {
        dialog.close();
        toast.send('Registro salvo', 'As alterações foram gravadas.', 'success');
    }

    remove(...dialogs: HTMLDialogElement[]): void {
        dialogs.forEach(dialog => {
            dialog.close();
        });
        toast.send('Item apagado', 'Ele saiu da lista.', 'success');
    }

    choose(action: string, menu: HTMLElement): void {
        this.chosen.set(action);
        menu.hidePopover();
    }

    onFormClose(dialog: HTMLDialogElement): void {
        this.formResult.set(dialog.returnValue === '' ? 'fechado sem escolha (Esc ou toque fora)' : dialog.returnValue);
    }

    markDirty(): void {
        this.isDirty = true;
    }

    guardCancel(event: Event): void {
        if (this.isDirty) {
            event.preventDefault();
            this.guardMessage.set('Há alterações não salvas. Salve ou descarte para fechar.');
        }
    }

    resetGuard(note: HTMLTextAreaElement): void {
        note.value = '';
        this.isDirty = false;
        this.guardMessage.set('');
    }

}

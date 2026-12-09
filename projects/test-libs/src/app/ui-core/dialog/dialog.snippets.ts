export const SNIPPETS: Record<string, string> = {

    'dl-modal': `<button type="button" class="btn btn-primary" (click)="open(edit)">Editar registro</button>

<dialog #edit class="am-dialog" aria-labelledby="edit-title">
    <div class="am-dialog-header">
        <h2 id="edit-title" class="am-dialog-title">Editar registro</h2>
        <button type="button" class="btn-close" aria-label="Fechar" (click)="edit.close()"></button>
    </div>
    <div class="am-dialog-body">...</div>
    <div class="am-dialog-footer">...</div>
</dialog>

import { lightDismiss, lockScroll } from '@alvaromarinho/ui-core/dialog';

const off = lightDismiss(dialog);
dialog.showModal();
const release = lockScroll(dialog);`,

    'dl-form': `<dialog #choice class="am-dialog" aria-labelledby="choice-title" (close)="read(choice)">
    <form method="dialog">
        <div class="am-dialog-header">
            <h2 id="choice-title" class="am-dialog-title">Aprovar a proposta?</h2>
        </div>
        <div class="am-dialog-body">...</div>
        <div class="am-dialog-footer">
            <button value="recusada" class="btn btn-outline-danger">Recusar</button>
            <button value="aprovada" class="btn btn-primary">Aprovar</button>
        </div>
    </form>
</dialog>

read(dialog: HTMLDialogElement): void {
    result = dialog.returnValue;
}`,

    'dl-long': `<dialog class="am-dialog" aria-labelledby="long-title">
    <div class="am-dialog-header">...</div>
    <div class="am-dialog-body">...muito texto...</div>
    <div class="am-dialog-footer">...</div>
</dialog>`,

    'dl-guard': `<dialog #guard class="am-dialog" (cancel)="guardCancel($event)" (close)="resetGuard(note)">
    ...
    <textarea #note (input)="markDirty()"></textarea>
</dialog>

guardCancel(event: Event): void {
    if (isDirty) {
        event.preventDefault();
        message.set('Há alterações não salvas.');
    }
}

resetGuard(note: HTMLTextAreaElement): void {
    note.value = '';
    isDirty = false;
}`,

    'dl-drawer': `<dialog #drawer class="am-drawer" data-am-side="start" aria-labelledby="drawer-title">...</dialog>
<dialog class="am-drawer" data-am-side="end" aria-labelledby="drawer-end-title">...</dialog>
<dialog #sheet class="am-sheet" aria-labelledby="sheet-title">...</dialog>
<dialog #sheetTop class="am-sheet" data-am-side="top" aria-labelledby="sheet-top-title">...</dialog>

<!-- no X dentro da alça, para sumir no toque -->
<button type="button" class="btn-close" aria-label="Fechar" data-am-hide-on-swipe></button>

// folha: arrasta o cabeçalho para baixo
const offSheet = swipeToClose(sheet, sheet.querySelector('.am-dialog-header'), () => sheet.close());

// gaveta: arrasta a própria gaveta para o lado dela
const offDrawer = swipeToClose(drawer, drawer, () => drawer.close());

// fora do lockScroll, para o painel ficar acima do teclado
const release = followViewport();`,

    'dl-lock': `// sem trava: só dialog.showModal();

// com trava:
dialog.showModal();
const release = lockScroll(dialog);

document.documentElement.hasAttribute('data-am-scroll-lock');
document.documentElement.style.getPropertyValue('--am-scrollbar-width');

release();`,

    'dl-menu': `<button type="button" class="btn btn-outline-secondary" popovertarget="actions">Ações</button>
<ul id="actions" class="am-menu" popover>
    <li><button type="button" class="dropdown-item">Duplicar</button></li>
    <li><hr class="dropdown-divider"></li>
    <li><button type="button" class="dropdown-item text-danger">Apagar</button></li>
</ul>`,

    'dl-tip': `<button type="button" class="btn btn-sm btn-link p-1" popovertarget="tip" aria-label="Por que 7 dias?">
    <i class="bi bi-info-circle" aria-hidden="true"></i>
</button>
<span id="tip" class="am-tip" popover>O prazo padrão de resposta do contrato.</span>`,

    'dl-details': `<details class="am-details">
    <summary>Histórico de alterações</summary>
    <p>12/11, 05/11 e 29/10.</p>
</details>

<details class="am-details" name="faq">...</details>
<details class="am-details" name="faq">...</details>`,
};

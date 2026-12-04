import { Component, input, signal } from '@angular/core';

@Component({
    selector: 'copy-line',
    host: { class: 'd-block' },
    template: `
        <div class="import-line">
            <code>{{ text() }}</code>
            <button type="button" class="shell-btn" [attr.aria-label]="(failed() ? 'Falha ao copiar ' : copied() ? 'Copiado: ' : 'Copiar ') + label()" #button (click)="button.focus(); copy()" (blur)="copied.set(false); failed.set(false)">
                <i class="bi" [class]="failed() ? 'bi-x-lg' : copied() ? 'bi-check2' : 'bi-copy'" aria-hidden="true"></i>
            </button>
        </div>
    `
})
export class CopyLineComponent {

    text = input.required<string>();
    label = input.required<string>();
    copied = signal(false);
    failed = signal(false);

    async copy(): Promise<void> {
        this.failed.set(false);
        try {
            await navigator.clipboard.writeText(this.text());
            this.copied.set(true);
        } catch (error) {
            console.error('Falha ao copiar', error);
            this.copied.set(false);
            this.failed.set(true);
        }
    }

}

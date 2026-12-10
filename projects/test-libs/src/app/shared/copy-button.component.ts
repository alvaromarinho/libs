import { Component, ElementRef, inject, input, signal } from '@angular/core';

@Component({
    selector: 'button[copy-button]',
    host: {
        type: 'button',
        '[attr.aria-label]': "(failed() ? 'Falha ao copiar ' : copied() ? 'Copiado: ' : 'Copiar ') + label()",
        '(click)': 'copy()',
        '(blur)': 'reset()',
    },
    template: `<i class="bi" [class]="failed() ? 'bi-x-lg' : copied() ? 'bi-check2' : 'bi-copy'" aria-hidden="true"></i>`,
})
export class CopyButtonComponent {

    text = input.required<string>();
    label = input.required<string>();
    copied = signal(false);
    failed = signal(false);

    private button = inject<ElementRef<HTMLButtonElement>>(ElementRef);

    async copy(): Promise<void> {
        this.button.nativeElement.focus();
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

    reset(): void {
        this.copied.set(false);
        this.failed.set(false);
    }

}

import { Component, ElementRef, afterRenderEffect, computed, inject, input, signal, viewChild } from '@angular/core';
import { ShellService } from '@demo/shared/shell.service';
import { highlightElement } from './prism';

@Component({
    selector: 'demo-card',
    host: { class: 'd-block' },
    templateUrl: './demo-card.component.html'
})
export class DemoCardComponent {

    cardId = input.required<string>();
    heading = input.required<string>();
    code = input('');
    language = input<'js' | 'html'>('js');
    isOpen = signal(false);
    copied = signal(false);
    failed = signal(false);

    private shell = inject(ShellService);
    private source = viewChild<ElementRef<HTMLElement>>('source');

    wide = computed(() => this.shell.current()?.item.wide === true);

    constructor() {
        afterRenderEffect(() => {
            const element = this.source()?.nativeElement;
            if (element) {
                element.textContent = this.code();
                highlightElement(element);
            }
        });
    }

    async copy(): Promise<void> {
        this.failed.set(false);
        try {
            await navigator.clipboard.writeText(this.code());
            this.copied.set(true);
        } catch (error) {
            console.error('Falha ao copiar', error);
            this.copied.set(false);
            this.failed.set(true);
        }
    }

}

import { Component, ElementRef, afterRenderEffect, computed, inject, input, signal, viewChild } from '@angular/core';
import { ShellService } from '@demo/shared/shell.service';
import { CopyButtonComponent } from '@demo/shared/copy-button.component';
import { highlightSnippet } from './prism';

@Component({
    selector: 'demo-card',
    host: { class: 'd-block' },
    imports: [CopyButtonComponent],
    templateUrl: './demo-card.component.html'
})
export class DemoCardComponent {

    cardId = input.required<string>();
    heading = input.required<string>();
    code = input('');
    isOpen = signal(false);

    private shell = inject(ShellService);
    private source = viewChild<ElementRef<HTMLElement>>('source');

    wide = computed(() => this.shell.current()?.item.wide === true);

    constructor() {
        afterRenderEffect(() => {
            const element = this.source()?.nativeElement;
            if (element) {
                highlightSnippet(element, this.code());
            }
        });
    }

}

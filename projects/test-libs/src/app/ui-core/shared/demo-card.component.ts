import { Component, Injector, afterNextRender, inject, input, signal } from '@angular/core';
import { NgCollapseComponent } from 'ng-collapse';
import { highlightCode } from './prism';

@Component({
    selector: 'demo-card',
    imports: [NgCollapseComponent],
    host: { class: 'd-block' },
    templateUrl: './demo-card.component.html'
})
export class DemoCardComponent {

    cardId = input.required<string>();
    heading = input.required<string>();
    code = input('');
    language = input<'js' | 'html'>('js');
    isOpen = signal(false);

    private injector = inject(Injector);

    toggle(): void {
        this.isOpen.update(open => !open);
        afterNextRender(() => {
            highlightCode();
        }, { injector: this.injector });
    }

}

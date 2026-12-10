import { Component, input } from '@angular/core';
import { CopyButtonComponent } from './copy-button.component';

@Component({
    selector: 'copy-line',
    host: { class: 'd-block' },
    imports: [CopyButtonComponent],
    template: `
        <div class="import-line">
            <code>{{ text() }}</code>
            <button copy-button class="shell-btn" [text]="text()" [label]="label()"></button>
        </div>
    `
})
export class CopyLineComponent {

    text = input.required<string>();
    label = input.required<string>();

}

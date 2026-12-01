import { Component, input } from '@angular/core';

@Component({
    selector: 'ui-page-intro',
    template: `
        <p class="ui-entry small mb-2">
            <code>import {{ '{' }} {{ names() }} {{ '}' }} from '{{ entry() }}';</code>
        </p>
    `
})
export class PageIntroComponent {

    entry = input.required<string>();
    names = input.required<string>();

}

import { Component, computed, input } from '@angular/core';
import { CopyLineComponent } from '@demo/shared/copy-line.component';

@Component({
    selector: 'ui-page-intro',
    imports: [CopyLineComponent],
    template: `<copy-line [text]="line()" label="import" />`
})
export class PageIntroComponent {

    entry = input.required<string>();
    names = input.required<string>();
    line = computed(() => `import { ${this.names()} } from '${this.entry()}';`);

}

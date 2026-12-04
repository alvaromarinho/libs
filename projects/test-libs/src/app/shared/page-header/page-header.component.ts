import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LEGACY } from '@demo/navigation';
import { CopyLineComponent } from '@demo/shared/copy-line.component';
import { ShellService } from '@demo/shared/shell.service';

@Component({
    selector: 'page-header',
    imports: [RouterLink, CopyLineComponent],
    host: { class: 'd-contents' },
    templateUrl: './page-header.component.html'
})
export class PageHeaderComponent {

    readonly shell = inject(ShellService);

    legacy = computed(() => LEGACY.find(entry => entry.lib === this.shell.current()?.version.lib));

    install(lib: string, version: string): string {
        return `npm i ${lib}@${version} --save-exact`;
    }

}

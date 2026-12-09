import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CopyLineComponent } from '@demo/shared/copy-line.component';
import { CATALOG, GROUPS, Group, LEGACY } from '@demo/navigation';

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

@Component({
    selector: 'app-home',
    imports: [RouterLink, CopyLineComponent],
    templateUrl: './home.component.html'
})
export class HomeComponent {

    readonly groups = GROUPS;
    readonly legacy = LEGACY;
    tab = signal<'catalog' | 'install'>('catalog');
    query = signal('');
    group = signal<Group | null>(null);

    items = computed(() => {
        const query = plain(this.query().trim());
        const group = this.group();
        return CATALOG.filter(item => (!group || item.group === group)
            && plain([item.label, item.description, item.group, ...item.versions.map(version => version.lib)].join(' ')).includes(query));
    });

    readonly core = {
        npm: 'npm i @alvaromarinho/ui-core',
        css: "@import '@alvaromarinho/ui-core/ui-core.css';",
        ts: "import { toast } from '@alvaromarinho/ui-core/toast';\n\ntoast.send('Salvo', 'Cliente cadastrado.', 'success');",
        base: "@import '@alvaromarinho/ui-core/base.css';",
    };

    readonly skin = {
        npm: 'npm i @alvaromarinho/ui-bootstrap',
        css: "@import 'bootstrap/dist/css/bootstrap.css';\n@import '@alvaromarinho/ui-core/ui-core.css';\n@import '@alvaromarinho/ui-bootstrap/ui-bootstrap.css';",
    };

    search(event: Event): void {
        this.query.set((event.target as HTMLInputElement).value);
    }

}

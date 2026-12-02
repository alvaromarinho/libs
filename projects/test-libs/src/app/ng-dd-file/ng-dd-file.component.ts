import { Component, signal } from '@angular/core';
import { NgDdFileComponent } from 'ng-dd-file';
import type { FileError, FileWithBase64 } from 'ng-dd-file';
import { PageHeaderComponent } from '../shared/page-header/page-header.component';
import { DemoCardComponent } from '../ui-core/shared/demo-card.component';
import { PageIndexComponent } from '../ui-core/shared/page-index.component';
import type { PageSection } from '../ui-core/shared/page-index.component';
import { PageIntroComponent } from '../ui-core/shared/page-intro.component';
import { SNIPPETS } from './ng-dd-file.snippets';

type ListKey = 'basic' | 'limits' | 'type' | 'single' | 'labels';

@Component({
    selector: 'dd-file-example',
    imports: [DemoCardComponent, NgDdFileComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './ng-dd-file.component.html'
})
export class DdFileExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'dd-basico', label: 'Básico e preview' },
        { id: 'dd-limites', label: 'Limites' },
        { id: 'dd-tipos', label: 'Tipos aceitos' },
        { id: 'dd-unico', label: 'Arquivo único' },
        { id: 'dd-visual', label: 'Textos e classes' },
        { id: 'dd-teclado', label: 'Teclado' },
        { id: 'dd-api', label: 'Entradas e saídas' },
    ];
    readonly accepts = [
        { value: '*', label: 'Tudo (*)' },
        { value: 'image/*', label: 'Imagens (image/*)' },
        { value: '.pdf', label: 'PDF (.pdf)' },
        { value: '.csv,application/json', label: 'CSV e JSON (.csv,application/json)' },
    ];

    lists = signal<Record<ListKey, FileWithBase64[]>>({ basic: [], limits: [], type: [], single: [], labels: [] });
    errors = signal<Record<ListKey, string[]>>({ basic: [], limits: [], type: [], single: [], labels: [] });
    accept = signal('*');

    // ---------- ações ----------

    add(key: ListKey, files: FileWithBase64[]): void {
        this.lists.update(lists => ({ ...lists, [key]: [...lists[key], ...files] }));
    }

    remove(key: ListKey, index: number): void {
        this.lists.update(lists => ({ ...lists, [key]: lists[key].filter((_, i) => i !== index) }));
    }

    fail(key: ListKey, error: FileError): void {
        const line = error.file ? `${error.type}: ${error.message} (${error.file.name})` : `${error.type}: ${error.message}`;
        this.errors.update(errors => ({ ...errors, [key]: [line, ...errors[key]].slice(0, 5) }));
    }

    clearErrors(key: ListKey): void {
        this.errors.update(errors => ({ ...errors, [key]: [] }));
    }

    setAccept(event: Event): void {
        this.accept.set((event.target as HTMLSelectElement).value);
    }

    size(file: File): string {
        return file.size < 1024 ? `${file.size} B` : `${(file.size / 1024).toFixed(1)} KB`;
    }

}

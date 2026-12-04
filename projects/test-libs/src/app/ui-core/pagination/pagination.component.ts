import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { pageCount, pageRange, pages } from '@alvaromarinho/ui-core/pagination';
import { PageHeaderComponent } from '@demo/shared/page-header/page-header.component';
import { DemoCardComponent } from '@demo/ui-core/shared/demo-card.component';
import { PageIndexComponent } from '@demo/ui-core/shared/page-index.component';
import type { PageSection } from '@demo/ui-core/shared/page-index.component';
import { PageIntroComponent } from '@demo/ui-core/shared/page-intro.component';
import { PagerComponent } from '@demo/ui-core/shared/pager.component';
import { SNIPPETS } from './pagination.snippets';

@Component({
    selector: 'ui-pagination-example',
    imports: [RouterLink, DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent, PagerComponent],
    templateUrl: './pagination.component.html'
})
export class PaginationExampleComponent {

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'pgc-calculo', label: 'Cálculo' },
        { id: 'pgc-teclado', label: 'Teclado' },
        { id: 'pgc-funcoes', label: 'Funções' },
    ];

    pgTotal = signal(250);
    pgPer = signal(10);
    pgSpan = signal(5);
    pgPage = signal(1);
    pgLast = computed(() => pageCount(this.pgTotal(), this.pgPer()));
    pgItems = computed(() => pages(this.pgPage(), this.pgLast(), this.pgSpan()));
    pgRange = computed(() => pageRange(this.pgPage(), this.pgPer(), this.pgTotal()));
    pgJson = computed(() => JSON.stringify(this.pgItems()).replaceAll('"', "'").replaceAll(',', ', '));

    setPg(field: 'pgTotal' | 'pgPer' | 'pgSpan', input: HTMLInputElement): void {
        const value = Math.max(Number(input.min || 0), Math.floor(Number(input.value)) || 0);
        this[field].set(value);
        input.value = String(value);
        this.pgPage.set(Math.min(this.pgPage(), this.pgLast()));
    }

    goToPg(page: number): void {
        this.pgPage.set(page);
    }

}

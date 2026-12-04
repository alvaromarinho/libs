import { Component, input } from '@angular/core';

export interface PageSection {
    id: string;
    label: string;
}

@Component({
    selector: 'ui-page-index',
    template: `
        <nav class="d-flex flex-nowrap flex-sm-wrap gap-2 mb-4" aria-label="Seções desta página">
            @for (section of sections(); track section.id) {
                <button type="button" class="btn btn-sm btn-outline-secondary" (click)="scrollTo(section.id)">{{ section.label }}</button>
            }
        </nav>
    `
})
export class PageIndexComponent {

    sections = input.required<PageSection[]>();

    scrollTo(id: string): void {
        const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    }

}

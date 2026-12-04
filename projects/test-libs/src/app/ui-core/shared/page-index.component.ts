import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, signal } from '@angular/core';

export interface PageSection {
    id: string;
    label: string;
}

@Component({
    selector: 'ui-page-index',
    template: `
        <nav class="page-index" aria-label="Seções desta página">
            @for (section of sections(); track section.id) {
                <button type="button" [attr.aria-current]="active() === section.id ? 'true' : null" (click)="scrollTo(section.id)">{{ section.label }}</button>
            }
        </nav>
    `
})
export class PageIndexComponent {

    sections = input.required<PageSection[]>();
    active = signal('');

    private host = inject<ElementRef<HTMLElement>>(ElementRef);
    private isPinned = false;

    constructor() {
        const destroy = inject(DestroyRef);
        afterNextRender(() => {
            const update = () => this.update();
            const unpin = () => this.isPinned = false;
            addEventListener('scroll', update, { passive: true });
            addEventListener('resize', update);
            addEventListener('wheel', unpin, { passive: true });
            addEventListener('touchstart', unpin, { passive: true });
            addEventListener('keydown', unpin);
            addEventListener('pointerdown', unpin);
            update();
            destroy.onDestroy(() => {
                removeEventListener('scroll', update);
                removeEventListener('resize', update);
                removeEventListener('wheel', unpin);
                removeEventListener('touchstart', unpin);
                removeEventListener('keydown', unpin);
                removeEventListener('pointerdown', unpin);
            });
        });
    }

    scrollTo(id: string): void {
        const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.isPinned = true;
        this.select(id);
        document.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    }

    private update(): void {
        if (this.isPinned) {
            return;
        }
        const headings = this.sections().map(section => document.getElementById(section.id)).filter(element => element !== null);
        const atEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
        const passed = headings.filter(element => element.getBoundingClientRect().top <= parseFloat(getComputedStyle(element).scrollMarginTop) + 24);
        const current = atEnd ? headings.at(-1) : passed.at(-1) ?? headings[0];
        if (current) {
            this.select(current.id);
        }
    }

    private select(id: string): void {
        if (this.active() === id) {
            return;
        }
        this.active.set(id);
        const nav = this.host.nativeElement.querySelector('nav');
        const button = nav?.children[this.sections().findIndex(section => section.id === id)];
        if (nav && button) {
            const box = nav.getBoundingClientRect();
            const item = button.getBoundingClientRect();
            nav.scrollBy({ left: item.left - box.left - 16, top: item.top < box.top || item.bottom > box.bottom ? item.top - box.top - 16 : 0 });
        }
    }

}

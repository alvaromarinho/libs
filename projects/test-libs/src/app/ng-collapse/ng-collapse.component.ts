import { Component, signal } from '@angular/core';
import { NgCollapseComponent } from 'ng-collapse';
import { NgMonthYearPickerComponent } from 'ng-month-year-picker';
import { PageHeaderComponent } from '../shared/page-header/page-header.component';
import { DemoCardComponent } from '../ui-core/shared/demo-card.component';
import { PageIndexComponent } from '../ui-core/shared/page-index.component';
import type { PageSection } from '../ui-core/shared/page-index.component';
import { PageIntroComponent } from '../ui-core/shared/page-intro.component';
import { SNIPPETS } from './ng-collapse.snippets';

interface Faq {
    id: string;
    question: string;
    answer: string;
}

@Component({
    selector: 'collapse-example',
    imports: [DemoCardComponent, NgCollapseComponent, NgMonthYearPickerComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './ng-collapse.component.html'
})
export class CollapseExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'col-basico', label: 'Abrir e fechar' },
        { id: 'col-duracao', label: 'Duração' },
        { id: 'col-acordeao', label: 'Acordeão' },
        { id: 'col-conteudo', label: 'Conteúdo que muda' },
        { id: 'col-sobreposto', label: 'Conteúdo que sai da caixa' },
        { id: 'col-inicial', label: 'Aberto desde o início' },
        { id: 'col-pior', label: 'Pior caso' },
        { id: 'col-teclado', label: 'Teclado' },
        { id: 'col-api', label: 'Entradas e saídas' },
    ];

    readonly faqs: Faq[] = [
        { id: 'faq-1', question: 'O que é o ng-collapse?', answer: 'Um envoltório que abre e fecha o conteúdo com uma transição de altura.' },
        { id: 'faq-2', question: 'Precisa do Bootstrap?', answer: 'Não: a animação é só CSS de max-height, sem dependência.' },
        { id: 'faq-3', question: 'Quem guarda o estado?', answer: 'Quem usa. O componente só lê o boolean toggle e nunca o altera.' },
    ];
    readonly durations = [200, 500, 1000, 2000];
    readonly lorem = 'Lorem ipsum dolor sit amet consectetur adipisicing elit. Quasi expedita quisquam necessitatibus vitae maxime temporibus minima ex officia nostrum aspernatur deserunt dolorum quaerat sunt aliquam.';

    open = signal(false);

    duration = signal(500);
    durationOpen = signal(false);

    openFaq = signal<string | null>('faq-1');

    growOpen = signal(true);
    items = signal<string[]>(['Item 1', 'Item 2']);
    outerOpen = signal(true);
    innerOpen = signal(false);

    overflowOpen = signal(true);
    month = signal('2025-03');

    initialOpen = signal(true);

    worstOpen = signal(false);
    worstKind = signal<'text' | 'empty' | 'huge' | 'focus'>('text');
    worstLabel = signal('Texto curto');
    readonly huge = Array.from({ length: 200 }, (_, index) => `Linha ${index + 1}`);

    // ---------- ações ----------

    flip(target: 'open' | 'durationOpen' | 'growOpen' | 'outerOpen' | 'innerOpen' | 'overflowOpen' | 'initialOpen' | 'worstOpen'): void {
        this[target].update(value => !value);
    }

    setDuration(event: Event): void {
        this.duration.set(Number((event.target as HTMLSelectElement).value));
    }

    pickFaq(id: string): void {
        this.openFaq.update(current => current === id ? null : id);
    }

    addItem(): void {
        this.items.update(list => [...list, `Item ${list.length + 1}`]);
    }

    removeItem(): void {
        this.items.update(list => list.slice(0, -1));
    }

    setWorst(kind: 'text' | 'empty' | 'huge' | 'focus', label: string): void {
        this.worstKind.set(kind);
        this.worstLabel.set(label);
    }

    flipFast(): void {
        this.worstOpen.set(true);
        setTimeout(() => this.worstOpen.set(false), 60);
        setTimeout(() => this.worstOpen.set(true), 120);
    }

}

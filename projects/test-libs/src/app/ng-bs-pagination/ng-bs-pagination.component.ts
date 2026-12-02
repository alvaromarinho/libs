import { Component, signal } from '@angular/core';
import { NgBsPaginationComponent } from 'ng-bs-pagination';
import type { PaginationLayoutType } from 'ng-bs-pagination';
import { PageHeaderComponent } from '../shared/page-header/page-header.component';
import { DemoCardComponent } from '../ui-core/shared/demo-card.component';
import { PageIndexComponent } from '../ui-core/shared/page-index.component';
import type { PageSection } from '../ui-core/shared/page-index.component';
import { PageIntroComponent } from '../ui-core/shared/page-intro.component';
import { SNIPPETS } from './ng-bs-pagination.snippets';

interface Worst {
    total: number;
    perPage: number;
    current: number;
}

type WorstKind = 'zero' | 'single' | 'outside' | 'below' | 'perPageZero' | 'huge' | 'reset';

const WORST: Record<WorstKind, Worst> = {
    zero: { total: 0, perPage: 10, current: 1 },
    single: { total: 5, perPage: 10, current: 1 },
    outside: { total: 124, perPage: 10, current: 99 },
    below: { total: 124, perPage: 10, current: -3 },
    perPageZero: { total: 124, perPage: 0, current: 1 },
    huge: { total: 987654321, perPage: 10, current: 49382716 },
    reset: { total: 124, perPage: 10, current: 1 },
};

@Component({
    selector: 'bs-pagination-example',
    imports: [DemoCardComponent, NgBsPaginationComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './ng-bs-pagination.component.html'
})
export class BsPaginationExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'pg-layouts', label: 'Layouts' },
        { id: 'pg-janela', label: 'Janela de páginas' },
        { id: 'pg-botoes', label: 'Botões e tamanhos' },
        { id: 'pg-info', label: 'Texto de informação' },
        { id: 'pg-controle', label: 'Controle por código' },
        { id: 'pg-pior', label: 'Pior caso' },
        { id: 'pg-teclado', label: 'Teclado' },
        { id: 'pg-api', label: 'Entradas e saídas' },
    ];
    readonly layouts: { type: PaginationLayoutType; end: boolean; label: string }[] = [
        { type: 'stacked', end: false, label: 'Empilhado, info em cima (padrão)' },
        { type: 'stacked', end: true, label: 'Empilhado, info embaixo' },
        { type: 'split', end: false, label: 'Dividido, info à esquerda' },
        { type: 'split', end: true, label: 'Dividido, info à direita' },
        { type: 'center', end: false, label: 'Centralizado, info à esquerda' },
        { type: 'center', end: true, label: 'Centralizado, info à direita' },
    ];
    readonly windows = [3, 5, 9];
    readonly worstKinds: { kind: WorstKind; label: string }[] = [
        { kind: 'zero', label: 'Total 0' },
        { kind: 'single', label: 'Uma página só' },
        { kind: 'outside', label: 'Página 99 de 13' },
        { kind: 'below', label: 'Página −3' },
        { kind: 'perPageZero', label: 'Zero por página' },
        { kind: 'huge', label: '987 milhões de itens' },
        { kind: 'reset', label: 'Voltar ao normal' },
    ];

    page = signal(1);
    layoutPages = signal<number[]>(this.layouts.map(() => 1));
    windowPages = signal<number[]>(this.windows.map(() => 1));
    buttons = signal({ icons: 1, text: 1, small: 1, large: 1 });
    info = signal({ template: 1, hidden: 1 });

    total = signal(124);
    perPage = signal(10);
    maxPages = signal(5);
    current = signal(1);
    events = signal<string[]>([]);

    worst = signal<Worst>(WORST.reset);

    // ---------- ações ----------

    setLayoutPage(index: number, page: number): void {
        this.layoutPages.update(pages => pages.with(index, page));
    }

    setWindowPage(index: number, page: number): void {
        this.windowPages.update(pages => pages.with(index, page));
    }

    setButtons(key: 'icons' | 'text' | 'small' | 'large', page: number): void {
        this.buttons.update(value => ({ ...value, [key]: page }));
    }

    setInfo(key: 'template' | 'hidden', page: number): void {
        this.info.update(value => ({ ...value, [key]: page }));
    }

    setNumber(target: 'total' | 'perPage' | 'maxPages' | 'current', event: Event): void {
        const value = (event.target as HTMLInputElement).valueAsNumber;
        if (Number.isNaN(value)) {
            return;
        }
        this[target].set(value);
    }

    receive(name: 'change' | 'first' | 'last', page: number): void {
        this.current.set(page);
        this.events.update(lines => [`${name}(${page})`, ...lines].slice(0, 5));
    }

    setWorst(kind: WorstKind): void {
        this.worst.set(WORST[kind]);
    }

    setWorstPage(page: number): void {
        this.worst.update(value => ({ ...value, current: page }));
    }

}

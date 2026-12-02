import { Component, inject, signal, TemplateRef } from '@angular/core';
import { NgBsModalService } from 'ng-bs-modal-service';
import type { NgBsModalServiceOptions } from 'ng-bs-modal-service';
import { PageHeaderComponent } from '../shared/page-header/page-header.component';
import { DemoCardComponent } from '../ui-core/shared/demo-card.component';
import { PageIndexComponent } from '../ui-core/shared/page-index.component';
import type { PageSection } from '../ui-core/shared/page-index.component';
import { PageIntroComponent } from '../ui-core/shared/page-intro.component';
import { SNIPPETS } from './ng-bs-modal-service.snippets';

type Size = NonNullable<NgBsModalServiceOptions['size']>;
type Flag = 'staticBackdrop' | 'withoutClose' | 'disabledBodyScroll';

const palette = (color: string, label: string, width: number, height: number): string => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/><text x="50%" y="50%" fill="#fff" font-family="sans-serif" font-size="32" text-anchor="middle" dominant-baseline="middle">${label}</text></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

@Component({
    selector: 'bs-modal-example',
    imports: [DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    styles: [`:host { --modal-image-height: 50vh; }`],
    templateUrl: './ng-bs-modal-service.component.html'
})
export class BsModalExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'md-basico', label: 'Texto e rodapé' },
        { id: 'md-template', label: 'Template completo' },
        { id: 'md-fechamento', label: 'Detectar fechamento' },
        { id: 'md-opcoes', label: 'Tamanho e comportamento' },
        { id: 'md-popover', label: 'Popover' },
        { id: 'md-carousel', label: 'Carrossel' },
        { id: 'md-fila', label: 'Fila' },
        { id: 'md-controle', label: 'Fechar por código' },
        { id: 'md-pior', label: 'Pior caso' },
        { id: 'md-teclado', label: 'Teclado' },
        { id: 'md-api', label: 'Opções e funções' },
    ];
    readonly sizes: Size[] = ['sm', 'lg', 'xl'];
    readonly images = [
        { url: palette('#0d6efd', 'Imagem 1 (410×1210)', 410, 1210), name: 'Imagem 1' },
        { url: palette('#198754', 'Imagem 2 (420×220)', 420, 220), name: 'Imagem 2' },
        { url: palette('#dc3545', 'Imagem 3 (830×830)', 830, 830), name: 'Imagem 3' },
    ];
    readonly paragraphs = Array.from({ length: 30 }, (_, index) => index + 1);
    lastAction = signal('nenhum');
    closeCount = signal(0);
    flags = signal<Record<Flag, boolean>>({ staticBackdrop: false, withoutClose: false, disabledBodyScroll: false });

    private modalService = inject(NgBsModalService);

    // ---------- ações ----------

    openText(footer: TemplateRef<unknown>): void {
        this.lastAction.set('Texto e rodapé');
        this.modalService.open({ header: 'Salvar alterações?', body: 'Os dados do <strong>cadastro</strong> serão gravados.', footer });
    }

    openTemplate(content: TemplateRef<unknown>): void {
        this.lastAction.set('Template completo');
        this.modalService.open(content);
    }

    openClosed(body: TemplateRef<unknown>): void {
        this.lastAction.set('Aguardando o fechamento');
        this.modalService.open({ header: 'Feche como quiser', body }).subscribe(() => {
            this.closeCount.update(count => count + 1);
            this.lastAction.set('Fechado: o Observable de open() disparou');
        });
    }

    openSize(size: Size, body: TemplateRef<unknown>): void {
        this.lastAction.set(`Tamanho ${size}`);
        this.modalService.open({ header: `Tamanho ${size}`, body }, { size, ...this.flags() });
    }

    openFlags(body: TemplateRef<unknown>): void {
        this.lastAction.set(`Opções ${this.describeFlags()}`);
        this.modalService.open({ header: 'Comportamento', body }, this.flags());
    }

    toggleFlag(flag: Flag): void {
        this.flags.update(flags => ({ ...flags, [flag]: !flags[flag] }));
    }

    openStyled(body: TemplateRef<unknown>): void {
        this.lastAction.set('Classes customizadas');
        this.modalService.open({ header: 'Alerta', body }, {
            customClass: { modalHeader: 'bg-danger text-white', modalBody: 'bg-body-tertiary', modalFooter: 'justify-content-center' },
        });
    }

    openPopover(body: TemplateRef<unknown>, anchor: HTMLElement): void {
        this.lastAction.set('Popover');
        this.modalService.open({ header: 'Ancorado ao botão', body }, { size: 'lg', popoverTo: anchor, customClass: { modalHeader: 'bg-danger text-white' } });
    }

    openCarousel(index: number): void {
        this.lastAction.set(`Carrossel, imagem ${index + 1}`);
        this.modalService.open({ header: 'Carrossel' }, { carousel: { index, images: this.images } });
    }

    openSingleImage(): void {
        this.lastAction.set('Carrossel com uma imagem');
        this.modalService.open({ header: 'Uma imagem só' }, { carousel: { index: 0, images: this.images.slice(1, 2) } });
    }

    openQueue(label: string, body?: TemplateRef<unknown>): void {
        this.lastAction.set(`Fila: modal ${label}`);
        this.modalService.open({ header: `Modal ${label}`, body: body ?? 'Fecha este e o A reaparece.' });
    }

    openLong(body: TemplateRef<unknown>): void {
        this.lastAction.set(`Corpo longo ${this.flags().disabledBodyScroll ? 'sem' : 'com'} rolagem interna`);
        this.modalService.open({ header: 'Corpo longo', body }, { disabledBodyScroll: this.flags().disabledBodyScroll });
    }

    openHtml(): void {
        this.lastAction.set('HTML no corpo');
        this.modalService.open({
            header: 'HTML no corpo',
            body: 'Texto com <strong>negrito</strong>, <script>alert(1)</script><img src="x" onerror="alert(2)"> e <a href="javascript:alert(3)">link</a>.',
        });
    }

    close(): void {
        this.lastAction.set('close()');
        this.modalService.close();
    }

    closeAll(): void {
        this.lastAction.set('closeAll()');
        this.modalService.closeAll();
    }

    // ---------- privados ----------

    private describeFlags(): string {
        const active = Object.entries(this.flags()).filter(([, on]) => on).map(([name]) => name);
        return active.length > 0 ? active.join(', ') : 'padrão';
    }

}

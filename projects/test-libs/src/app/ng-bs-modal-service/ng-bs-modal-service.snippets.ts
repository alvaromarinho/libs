export const SNIPPETS: Record<string, string> = {

    'md-basico': `<!-- app.component.html, uma vez -->
<ng-bs-modal-service />

modalService = inject(NgBsModalService);

this.modalService.open({
    header: 'Salvar alterações?',
    body: 'Os dados do <strong>cadastro</strong> serão gravados.',   // string vai por innerHTML, sanitizada
    footer,                                                         // TemplateRef
});`,

    'md-template': `<ng-template #content>
    <div class="modal-header">Header</div>
    <div class="modal-body">Body</div>
    <div class="modal-footer">Footer</div>
</ng-template>

this.modalService.open(content);   // o template traz header, body e footer`,

    'md-fechamento': `this.modalService.open({ header: 'Feche como quiser', body })
    .subscribe(() => save());   // X, fundo, Esc, close() ou closeAll(); o Observable completa`,

    'md-opcoes': `this.modalService.open({ header: 'Tamanho lg', body }, {
    size: 'lg',                  // 'sm' | 'lg' | 'xl'; sem valor, o padrão do Bootstrap
    staticBackdrop: true,        // fundo e Esc não fecham
    withoutClose: true,          // sem o X do cabeçalho
    disabledBodyScroll: true,    // o modal inteiro rola, não só o corpo
    customClass: { modal: '', modalHeader: 'bg-danger text-white', modalBody: '', modalFooter: 'justify-content-center' },
});`,

    'md-popover': `<button #anchor (click)="open(body, anchor)">Popover</button>

this.modalService.open({ header: 'Ancorado ao botão', body }, {
    size: 'lg',
    popoverTo: anchor,   // fica junto do elemento, com seta; vira para cima se faltar espaço embaixo
});`,

    'md-carousel': `this.modalService.open({ header: 'Carrossel' }, {
    carousel: { index: 1, images: [{ url, name }, { url, name }] },   // setas do teclado trocam a imagem
});`,

    'md-fila': `this.modalService.open({ header: 'Modal A', body: bodyComBotao });   // abre
this.modalService.open({ header: 'Modal B', body: 'texto' });         // A esconde, B aparece

// fechar B reabre A: o serviço mantém os modais em fila`,

    'md-controle': `this.modalService.close();      // fecha o de cima; o anterior volta
this.modalService.closeAll();   // fecha todos; cada Observable de open() completa`,

    'md-pior': `this.modalService.open({ header: 'HTML', body: '<script>alert(1)</script><img src=x onerror=alert(2)>' });   // sanitizado
this.modalService.open({ header: 'Longo', body }, { disabledBodyScroll: true });   // o modal inteiro rola
this.modalService.open({ header: 'Uma imagem' }, { carousel: { index: 0, images: [image] } });   // sem setas`,

};

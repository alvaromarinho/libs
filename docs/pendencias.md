# Pendências

Implementações e correções decididas para depois. O Claude relembra esta lista no início de cada sessão; item resolvido sai daqui.

## Foco não volta ao fechar o modal

- **Registrado:** 15/nov/2026
- **Onde:** ng-bs-modal-service (`ng-bs-modal-service.component.ts`, `this.modal?.show()` nas linhas 120 e 153)
- **Tipo:** correção
- **Risco:** o modal abre por `Modal.show()` sem gatilho. Nesse caso o Bootstrap não devolve o foco a quem abriu, e ao fechar o foco cai no `body`. Quem usa teclado ou leitor de tela perde o lugar na página, por exemplo na linha da tabela de onde abriu a edição. Atinge todos os projetos que usam a lib.
- **Correção proposta:** guardar `document.activeElement` no `open()` e, no `hidden.bs.modal`, devolver o foco a ele se ainda estiver no documento. No Safari o botão clicado não recebe foco, então devolver também quando o foco estiver no `body`.
- **Primeiro passo:** confirmar no navegador, pelo `test-libs`: abrir o modal por um botão, fechar com Esc e ver onde o foco fica.

## Seletor de mês/ano sem teclado nem estado

- **Registrado:** 15/nov/2026
- **Onde:** ng-month-year-picker (`ng-month-year-picker.component.html`, botão `.trigger` na linha 1, e `.component.ts`)
- **Tipo:** correção
- **Risco:** o popup fecha só com clique fora. Esc não fecha, o gatilho não tem `aria-expanded` nem `aria-haspopup`, o foco não entra no popup ao abrir e não volta ao gatilho ao fechar. Leitor de tela não anuncia que algo abriu, e quem usa teclado fica preso fora do popup.
- **Correção proposta:** `[attr.aria-expanded]="showPicker"` e `aria-haspopup="dialog"` no gatilho; `@HostListener('document:keydown.escape')` que fecha e devolve o foco ao gatilho; ao abrir, focar o mês selecionado (ou o atual); mês selecionado com `aria-pressed` ou `aria-current`.
- **Primeiro passo:** escrever o comportamento esperado (foco ao abrir, Esc, foco ao fechar) e conferir no `test-libs` antes e depois.

## Botão de fechar do toast em inglês

- **Registrado:** 15/nov/2026
- **Onde:** ng-bs-toast-service (`ng-bs-toast-service.component.html`, linha 18)
- **Tipo:** correção
- **Risco:** o botão de fechar tem `aria-label="Close"`. Leitor de tela anuncia em inglês num sistema em português.
- **Correção proposta:** `aria-label="Fechar notificação"`, ou um input para o texto se a lib precisar servir outro idioma.
- **Primeiro passo:** trocar o texto e publicar junto com a próxima versão da lib.

## Erro de leitura derruba o lote no dd-file

- **Registrado:** 25/nov/2026
- **Onde:** ng-dd-file (`ng-dd-file.component.ts`, `addFiles()`, leitura do `base64` com `getBase64`)
- **Tipo:** correção
- **Risco:** se o `FileReader` falhar num arquivo (ex.: `NotReadableError`, arquivo removido entre a escolha e a leitura), a promise rejeita e o lote inteiro some, inclusive os arquivos válidos, sem `filesAdd` nem `fileError`. O erro só chega ao `ErrorHandler`. O `pending` é limpo no `finally`, então o limite não trava.
- **Correção proposta:** `try/catch` em cada leitura; o arquivo que falhar sai do lote e emite `fileError` com tipo novo `'read'` (minor, 2.1.0). Teste com `readAsDataURL` disparando `onerror`, seguido de um drop que precisa ser aceito.
- **Primeiro passo:** escrever o teste que falha hoje.

## Contraste do foco e do dia de hoje na pele do ui-bootstrap

- **Registrado:** 03/dez/2026
- **Onde:** ui-bootstrap (`ui-bootstrap.css`, tokens `--am-focus` e `--am-primary`), medido na grade do `createWeekGrid`
- **Tipo:** correção
- **Risco:** o anel de foco (`rgba(var(--bs-primary-rgb), 0.5)`) fica em 1,77:1 no escuro e 2,07:1 no claro, abaixo de 3:1; o token vale para todos os componentes da pele. No escuro, o número do dia de hoje (`--bs-primary`, 18px semibold) fica em 3,43:1, abaixo de 4,5:1. Sem a pele (só `base.css`), foco e número de hoje passam. A barra lateral do evento depende da cor que o chamador passa (na demo, roxo no escuro e amarelo no claro ficam abaixo de 3:1); o título do evento passa.
- **Correção proposta:** `--am-focus` opaco na pele; no escuro, número de hoje com `--bs-primary-text-emphasis` ou `--bs-link-color`. Medir de novo nos quatro temas e nos outros componentes que usam os tokens.
- **Primeiro passo:** decidir o visual do anel de foco.

## Contraste da hora do evento no hover e no toque na grade semanal

- **Registrado:** 03/dez/2026
- **Onde:** ui-core (`ui-core.css`, `.am-event-time`, `.am-week .am-event:hover` e `:active`)
- **Tipo:** correção
- **Risco:** a hora usa `--am-muted` sobre o fundo tingido. No hover (30%) cai para 4,42:1 na pele escura, 3,88:1 no `base.css` escuro e 3,82:1 no claro; com o fundo de toque (35%), 4,03:1, 3,41:1 e 3,51:1 (mínimo 4,5:1). A regra de `:hover` vem depois da de `:active`, então com mouse o `:active` nunca aparece.
- **Correção proposta:** hora do evento em `--am-fg` no hover e no active (ou sempre), e `:active` declarado depois do `:hover`.
- **Primeiro passo:** trocar a cor e medir nos quatro temas.

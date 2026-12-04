# Pendências

Implementações e correções decididas para depois. O Claude relembra esta lista no início de cada sessão; item resolvido sai daqui.

## Indicadores do carrossel do modal sem nome

- **Registrado:** 03/dez/2026
- **Onde:** ng-bs-modal-service (`ng-bs-modal-service.component.html`, botões de `.carousel-indicators`)
- **Tipo:** correção
- **Risco:** os botões não têm texto nem `aria-label`. Leitor de tela anuncia só "botão".
- **Correção proposta:** `[attr.aria-label]` com o nome da imagem e a posição.
- **Primeiro passo:** teste no spec do carrossel.

## Contraste dos eventos no ng-bs-calendar

- **Registrado:** 04/dez/2026
- **Onde:** ng-bs-calendar (texto branco sobre evento esmaecido e cabeçalho com `opacity-50`)
- **Tipo:** correção
- **Risco:** o axe aponta texto abaixo de 4,5:1 nos dois temas; o pior medido é 1,29:1.
- **Correção proposta:** esmaecer pelo fundo, não pelo texto, e escolher a cor do texto pela cor do evento.
- **Primeiro passo:** teste no spec com evento amarelo e ciano.

## Botão do ng-month-year-picker sem nome

- **Registrado:** 04/dez/2026
- **Onde:** ng-month-year-picker (`.trigger` com `value` vazio)
- **Tipo:** correção
- **Risco:** leitor de tela anuncia só "botão".
- **Correção proposta:** `aria-label` ou texto padrão quando não há valor.
- **Primeiro passo:** teste no spec com `value` vazio.

## Papéis ARIA da linha clicável no ng-generate-table

- **Registrado:** 04/dez/2026
- **Onde:** ng-generate-table (`tr` com `role="button"`); o `.nggt-table-wrapper` rolável também não recebe foco
- **Tipo:** correção
- **Risco:** as células perdem a linha como pai, e quem usa teclado não rola a tabela larga.
- **Correção proposta:** manter `role="row"`, pôr o controle numa célula e dar `tabindex="0"` ao wrapper que rola.
- **Primeiro passo:** teste no spec com linha clicável.

## Avisos menores do axe

- **Registrado:** 04/dez/2026
- **Onde:** ui-core/week-grid (canto `columnheader` vazio), ng-bs-pagination (dois `nav` com o mesmo nome), demo do calendário (duas listas do mesmo dia com o mesmo nome)
- **Tipo:** melhoria (regra `best-practice`, fora da WCAG)
- **Risco:** leitor de tela lista marcos repetidos e um cabeçalho sem nome.
- **Correção proposta:** nome no canto da grade e rótulo distinto por instância.
- **Primeiro passo:** decidir o texto padrão do canto.

## aria-current da barra lateral na versão Angular

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/app.component.html — aria-current da barra lateral na versão Angular
- **Apontado:** o link aponta para a primeira versão e é anunciado como página atual; usar true
- **Por que não corrigiu:** teto de correção da rodada de revisão
- **Gatilho:** próxima mudança na demo

## Contagem da busca no singular

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/home/home.component.html — Contagem da busca no singular
- **Apontado:** o leitor de tela anuncia 1 componentes
- **Por que não corrigiu:** teto de correção da rodada de revisão
- **Gatilho:** próxima mudança na demo

## Método openUnlocked só repassa

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/ui-core/dialog/dialog.component.ts — Método openUnlocked só repassa
- **Apontado:** chamar showModal no template
- **Por que não corrigiu:** teto de correção da rodada de revisão
- **Gatilho:** próxima mudança na demo

## Nota da linha 1.x repetida na home

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/home/home.component.html — Nota da linha 1.x repetida na home
- **Apontado:** texto fixo duplica a note de LEGACY
- **Por que não corrigiu:** teto de correção da rodada de revisão
- **Gatilho:** próxima mudança na demo

## Regra CSS .ui-entry code sem uso

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/styles.css — Regra CSS .ui-entry code sem uso
- **Apontado:** o elemento ui-entry foi removido
- **Por que não corrigiu:** teto de correção da rodada de revisão
- **Gatilho:** próxima mudança na demo

## Piscar do Bootstrap ao abrir rota nativa sem Bootstrap

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/shared/shell.service.ts — Piscar do Bootstrap ao abrir rota nativa sem Bootstrap
- **Apontado:** o primeiro effect roda antes da navegação e desliga data-plain; deduzido do código
- **Por que não corrigiu:** teto de correção da rodada de revisão
- **Gatilho:** próxima mudança na demo

## Import relativo entre pastas na home

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/home/home.component.ts — Import relativo entre pastas na home
- **Apontado:** usar o alias @demo
- **Por que não corrigiu:** teto de correção da rodada de revisão
- **Gatilho:** próxima mudança na demo

## $any na busca da home

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/home/home.component.html — $any na busca da home
- **Apontado:** trocar por método tipado
- **Por que não corrigiu:** teto de correção da rodada de revisão
- **Gatilho:** próxima mudança na demo

## Arrow de uma linha em navigation e home

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/navigation.ts — Arrow de uma linha em navigation e home
- **Apontado:** confirmar se a regra de formatação cobre arrow
- **Por que não corrigiu:** teto de correção da rodada de revisão
- **Gatilho:** próxima mudança na demo

## Botão de copiar repetido entre copy-line e demo-card

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/ui-core/shared/demo-card.component.ts — Botão de copiar repetido entre copy-line e demo-card
- **Apontado:** estados, ícone e reset duplicados; unificar num componente
- **Por que não corrigiu:** refactor fora da correção
- **Gatilho:** próxima mudança no botão de copiar

## peerDependencies das ng-* 1.x promete Angular que não linka

- **Registrado:** 04/dez/2026
- **Onde:** npm, linha 1.x das ng-* (`peerDependencies` `>=14.0.0`)
- **Tipo:** correção
- **Risco:** modal-service 1.1.2 a 1.2.2, toast-service 1.1.2 e 1.2.0, pagination 1.0.1, dd-file 1.1.2 e month-year-picker 1.1.1 falham no linker do 17 ao 20 (`Unsupported change detection strategy`) e passam no 21.2 e no 22. Várias 1.x intermediárias também prometem o 14 e não o atendem; a tabela `LEGACY` da demo diz a versão certa por faixa.
- **Correção proposta:** versão publicada não muda de peer; rodar `npm deprecate` nas versões do linker acima (o dono roda). As demais 1.x ficam sem aviso, de propósito.
- **Primeiro passo:** conferir com `npm view ng-bs-pagination@1.0.1 deprecated`; com o aviso em todas, apagar este item.

## Nome das células difere do texto visível no calendar e no week-grid

- **Registrado:** 04/dez/2026
- **Onde:** ui-core/calendar (`td` com `aria-label` de data e contagem) e ui-core/week-grid (`.am-week-cell`, `.am-week-allday-cell`, `.am-week-event`)
- **Tipo:** melhoria (regra experimental `label-content-name-mismatch` do axe)
- **Risco:** quem usa controle por voz fala o texto que vê e pode não acionar o elemento.
- **Correção proposta:** nome acessível que comece pelo texto visível, ou que o contenha.
- **Primeiro passo:** teste com a regra ligada nas duas páginas da demo.

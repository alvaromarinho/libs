# Pendências

Implementações e correções decididas para depois. O Claude relembra esta lista no início de cada sessão; item resolvido sai daqui.

## Piscar do Bootstrap ao abrir rota nativa sem Bootstrap

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/shared/shell.service.ts — Piscar do Bootstrap ao abrir rota nativa sem Bootstrap
- **Apontado:** o primeiro effect roda antes da navegação e desliga data-plain; deduzido do código
- **Por que não corrigiu:** teto de correção da rodada de revisão
- **Gatilho:** próxima mudança na demo

## Botão de copiar repetido entre copy-line e demo-card

- **Registrado:** 2026-12-04
- **Origem:** projects/test-libs/src/app/ui-core/shared/demo-card.component.ts — Botão de copiar repetido entre copy-line e demo-card
- **Apontado:** estados, ícone e reset duplicados; unificar num componente
- **Por que não corrigiu:** refactor fora da correção
- **Gatilho:** próxima mudança no botão de copiar

## Nome das células difere do texto visível no calendar e no week-grid

- **Registrado:** 04/dez/2026
- **Onde:** ui-core/calendar (`td` com `aria-label` de data e contagem) e ui-core/week-grid (`.am-week-cell`, `.am-week-allday-cell`, `.am-week-event`)
- **Tipo:** melhoria (regra experimental `label-content-name-mismatch` do axe)
- **Risco:** quem usa controle por voz fala o texto que vê e pode não acionar o elemento.
- **Correção proposta:** nome acessível que comece pelo texto visível, ou que o contenha.
- **Primeiro passo:** teste com a regra ligada nas duas páginas da demo.

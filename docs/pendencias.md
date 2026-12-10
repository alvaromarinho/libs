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

## Nome das células do week-grid não contém o texto dos eventos dentro delas

- **Registrado:** 04/dez/2026; revisto em 10/dez/2026
- **Onde:** ui-core/week-grid (`.am-week-cell`, `.am-week-allday-cell`)
- **Tipo:** melhoria (regra experimental `label-content-name-mismatch` do axe)
- **Estado:** os botões de evento passam e o calendar não acusa nada. Sobram as células que contêm um botão: o nome diz data e horário, e o texto visível é o do botão filho, que tem nome próprio.
- **Proposta:** aceitar e remover o item. Pôr os títulos no nome da célula faria o leitor de tela repetir cada evento.
- **Gatilho:** decisão do usuário

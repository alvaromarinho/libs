# Pendências

Implementações e correções decididas para depois. O Claude relembra esta lista no início de cada sessão; item resolvido sai daqui.

## Nome das células do week-grid não contém o texto dos eventos dentro delas

- **Registrado:** 04/dez/2026; revisto em 10/dez/2026
- **Onde:** ui-core/week-grid (`.am-week-cell`, `.am-week-allday-cell`)
- **Tipo:** melhoria (regra experimental `label-content-name-mismatch` do axe)
- **Estado:** os botões de evento passam e o calendar não acusa nada. Sobram as células que contêm um botão: o nome diz data e horário, e o texto visível é o do botão filho, que tem nome próprio.
- **Proposta:** aceitar e remover o item. Pôr os títulos no nome da célula faria o leitor de tela repetir cada evento.
- **Gatilho:** decisão do usuário

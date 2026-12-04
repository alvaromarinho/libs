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

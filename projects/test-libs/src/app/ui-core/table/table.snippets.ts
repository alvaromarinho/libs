export const SNIPPETS: Record<string, string> = {

    'tb-lista': `<div class="am-table-wrap am-table-cards">
    <table #table class="table"><caption>Clientes</caption></table>
</div>

const table = createTable<Client>(element, {
    columns: [
        { label: 'Nome', field: 'name', sortable: true },
        { label: 'Prazo', field: 'term', sortable: true, align: 'end', format: v => v == null ? 'sem prazo' : \`\${v} dias\` },
        { label: 'Ações', render: client => editButton(client), click: client => edit(client) },
    ],
    onSort: sort => load(sort),   // a tabela nunca reordena sozinha
});
table.update({ rows: pageRows, sort });`,

    'tb-estados': `table.update({ loading: true });          // aria-busy, linhas esmaecidas, "Carregando…"
table.update({ rows: [], loading: false }); // labels.empty

createTable(element, {
    columns,
    labels: {
        empty: () => {                       // vazio que explica e oferece a ação
            const button = document.createElement('button');
            button.textContent = 'Limpar filtro';
            button.addEventListener('click', clearFilter);
            return button;
        },
    },
});`,

    'tb-colunas': `{ label: 'Valor', field: 'amount', align: 'end', format: v => formatNumber(v as number, { currency: 'BRL', locale: 'pt-BR' }) },
{ label: 'Situação', render: row => badge(row.status) },     // Node, nunca markup em string
{ label: 'Observação', field: 'note', width: '14rem', classes: 'text-body-secondary' },
{ label: 'Nome', field: 'name', align: 'center' },
// valor nulo, undefined ou '' mostra labels.missing ('—')`,

    'tb-cartao': `<div class="am-table-wrap am-table-cards">   <!-- o contêiner é obrigatório -->
    <table class="table"></table>
</div>
<!-- abaixo de 36rem de largura do contêiner cada linha vira um cartão -->

createTable(table, {
    columns,
    sortControl: true,                 // botão de ordenar no lugar do cabeçalho
    labels: { sortBy: 'Ordenar por' },
    onSort: sort => load(sort),
});`,

    'tb-pior': `table.update({ rows: [] });                            // vazio
table.update({ rows: [one] });                         // uma linha
table.update({ rows: hundred.slice(start, start + 10) });   // 100 itens, 10 por página: pages(page, 10)`,

};

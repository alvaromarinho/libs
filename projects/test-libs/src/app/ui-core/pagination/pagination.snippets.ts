export const SNIPPETS: Record<string, string> = {

    'pgc-calculo': `import { pageCount, pageRange, pages } from '@alvaromarinho/ui-core/pagination';

pages(10, 20);           // [1, '…', 8, 9, 10, 11, 12, '…', 20]
pages(10, 20, 3);        // [1, '…', 9, 10, 11, '…', 20]
pageCount(25, 10);       // 3
pageRange(3, 10, 25);    // { start: 21, end: 25 }

<!-- modo compacto: abaixo de 36rem só aparecem as setas e o status -->
<nav class="am-pagination" aria-label="Páginas">
    <ul class="pagination">
        <li class="page-item">...anterior...</li>
        <li class="page-item am-pagination-page">...1...</li>
        <li class="page-item am-pagination-status"><span class="page-link">3 de 12</span></li>
        <li class="page-item">...próxima...</li>
    </ul>
</nav>`,

};

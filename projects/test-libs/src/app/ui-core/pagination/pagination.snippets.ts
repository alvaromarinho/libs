export const SNIPPETS: Record<string, string> = {

    'pgc-calculo': `import { pageCount, pageRange, pages } from '@alvaromarinho/ui-core/pagination';

pages(10, 20);           // [1, '…', 8, 9, 10, 11, 12, '…', 20]
pages(10, 20, 3);        // [1, '…', 9, 10, 11, '…', 20]
pageCount(25, 10);       // 3
pageRange(3, 10, 25);    // { start: 21, end: 25 }`,

};

import { type Page, expect, test } from '@playwright/test';

const PAGINA = '/projects/ui-core/e2e/tabela.html';

function nomes(page: Page): Promise<string[]> {
    return page.locator('#tabela .am-table-body tr td:first-child').evaluateAll(tds => tds.map(td => td.textContent ?? ''));
}

async function carregada(page: Page): Promise<void> {
    await expect(page.locator('#tabela')).not.toHaveAttribute('aria-busy');
}

test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(PAGINA);
    await carregada(page);
});

test.describe('tabela', () => {

    test('árvore de acessibilidade: tabela nomeada, cabeçalhos de coluna e células', async ({ page }) => {
        const tabela = page.getByRole('table', { name: 'Plantas' });
        await expect(tabela.getByRole('columnheader')).toHaveCount(4);
        await expect(tabela.getByRole('columnheader', { name: 'Nome' })).toBeVisible();
        await expect(tabela.getByRole('row')).toHaveCount(7);
        await expect(tabela.getByRole('cell', { name: 'Planta 02', exact: true })).toBeVisible();
        await expect(page.locator('#tabela b')).toHaveCount(0);
        await expect(page.locator('#tabela tfoot')).toHaveText('Rodapé do projeto');
    });

    test('ordena pelo teclado; o foco fica no botão depois da resposta', async ({ page }) => {
        const nome = page.locator('#tabela').getByRole('button', { name: 'Nome' });
        await nome.focus();
        await page.keyboard.press('Enter');
        await carregada(page);
        await expect(page.locator('#tabela').getByRole('columnheader', { name: 'Nome' })).toHaveAttribute('aria-sort', 'ascending');
        await page.keyboard.press('Enter');
        await carregada(page);
        await expect(page.locator('#tabela').getByRole('columnheader', { name: 'Nome' })).toHaveAttribute('aria-sort', 'descending');
        expect((await nomes(page))[0]).toBe('Planta 23');
        await expect(nome).toBeFocused();
        await page.keyboard.press('Space');
        await carregada(page);
        await expect(page.locator('#tabela').getByRole('columnheader', { name: 'Nome' })).not.toHaveAttribute('aria-sort');
        await expect(page.locator('#ordem')).toHaveText('nenhuma');
    });

    test('ação da coluna pelo botão, com teclado; clique na célula fora do botão não dispara', async ({ page }) => {
        await page.locator('#tabela .am-table-body tr').nth(1).locator('td').first().click();
        await expect(page.locator('#acao')).toHaveText('');
        await page.getByRole('button', { name: 'Editar Planta 03' }).focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#acao')).toHaveText('editar 3');
    });

    test('vazia: mensagem ocupando todas as colunas', async ({ page }) => {
        const td = page.locator('#vazia .am-table-empty');
        await expect(td).toHaveText('Nenhuma planta');
        await expect(td).toHaveAttribute('colspan', '2');
    });

    test('celular: um cartão por linha com o rótulo antes do valor, sem perder a tabela na árvore', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        const linha = page.locator('#tabela .am-table-body tr').first();
        await expect(page.locator('#tabela .am-table-head')).toHaveCSS('position', 'absolute');
        await expect(linha).toHaveCSS('display', 'block');
        const rotulo = await linha.locator('td').nth(1).evaluate(td => getComputedStyle(td, '::before').content);
        expect(rotulo).toContain('Rega');
        await expect(page.locator('#tabela .am-table-body tr').nth(1).locator('td').nth(2)).toBeHidden();
        await expect(linha.locator('td').nth(2)).toBeVisible();
        const caixa = await linha.boundingBox();
        expect(caixa!.width).toBeLessThanOrEqual(390);
        const tabela = page.getByRole('table', { name: 'Plantas' });
        await expect(tabela.getByRole('cell', { name: 'Planta 02', exact: true })).toBeVisible();
        await expect(tabela.getByRole('columnheader')).toHaveCount(4);
    });

    test('largura da moldura, não da tela: moldura estreita no desktop vira cartão', async ({ page }) => {
        await page.locator('#moldura').evaluate(el => { el.style.inlineSize = '20rem'; });
        await expect(page.locator('#tabela .am-table-body tr').first()).toHaveCSS('display', 'block');
    });
});

test.describe('paginação', () => {

    test('nav nomeada, página atual marcada e "Mostrando"', async ({ page }) => {
        const nav = page.getByRole('navigation', { name: 'Paginação' });
        await expect(nav.locator('[aria-current="page"]')).toHaveText('1');
        await expect(nav.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
        await expect(page.locator('#info')).toHaveText('Mostrando 1–5 de 23');
        await nav.getByRole('button', { name: '2', exact: true }).click();
        await carregada(page);
        await expect(nav.locator('[aria-current="page"]')).toHaveText('2');
        await expect(page.locator('#info')).toHaveText('Mostrando 6–10 de 23');
        await nav.getByRole('button', { name: '5', exact: true }).click();
        await carregada(page);
        await expect(page.locator('#info')).toHaveText('Mostrando 21–23 de 23');
        await expect(nav.getByRole('button', { name: 'Próxima página' })).toBeDisabled();
    });

    test('página atual com as cores ativas do Bootstrap', async ({ page }) => {
        const atual = page.locator('#paginacao [aria-current="page"]');
        const ativo = await page.evaluate(() => getComputedStyle(document.querySelector('.pagination')!).getPropertyValue('--bs-pagination-active-bg').trim());
        const fundo = await atual.evaluate(el => getComputedStyle(el).backgroundColor);
        expect(ativo).toBe('#0d6efd');
        expect(fundo).toBe('rgb(13, 110, 253)');
        expect(await atual.evaluate(el => getComputedStyle(el).borderTopColor)).toBe('rgb(13, 110, 253)');
    });

    test('alvo de 24 px com mouse e 44 px no toque', async ({ page, browser }) => {
        const caixa = await page.locator('#paginacao .page-link').first().boundingBox();
        expect(caixa!.height).toBeGreaterThanOrEqual(24);
        const toque = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
        const celular = await toque.newPage();
        await celular.goto(PAGINA);
        const alvo = await celular.locator('#paginacao .page-link').first().boundingBox();
        expect(alvo!.height).toBeGreaterThanOrEqual(44);
        expect(alvo!.width).toBeGreaterThanOrEqual(44);
        await toque.close();
    });
});

test('área rolável: a borda com mais conteúdo esmaece e a do fim some no fim', async ({ page }) => {
    const suporte = await page.evaluate(() => CSS.supports('animation-timeline: scroll()'));
    test.skip(!suporte, 'sem scroll timeline o esmaecer não existe (melhoria progressiva)');
    await page.evaluate(() => {
        const wrap = document.createElement('div');
        wrap.className = 'am-table-wrap';
        wrap.id = 'larga';
        wrap.style.inlineSize = '400px';
        wrap.innerHTML = '<table style="inline-size: 1200px"><tr><td>a</td></tr></table>';
        document.body.append(wrap);
    });
    const larga = page.locator('#larga');
    const fimDaBorda = () => larga.evaluate(wrap => parseFloat(getComputedStyle(wrap).getPropertyValue('--am-fade-end')));
    await expect.poll(fimDaBorda).toBeGreaterThan(0);
    await larga.evaluate(wrap => {
        wrap.scrollLeft = wrap.scrollWidth;
    });
    await expect.poll(fimDaBorda).toBe(0);
});

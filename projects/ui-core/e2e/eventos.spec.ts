import { type Page, expect, test } from '@playwright/test';

const PAGINA = '/projects/ui-core/e2e/eventos.html';

function focado(page: Page): Promise<string | null> {
    return page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset['amDate'] ?? null);
}

test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(PAGINA);
});

test.describe('calendário com eventos', () => {

    test('árvore de acessibilidade: a contagem entra no nome do dia e a célula não tem botão', async ({ page }) => {
        const grade = page.getByRole('grid', { name: 'novembro de 2026' });
        await expect(grade.getByRole('gridcell', { name: 'terça-feira, 3 de novembro de 2026, 2 eventos' })).toBeVisible();
        await expect(grade.getByRole('gridcell', { name: 'quarta-feira, 4 de novembro de 2026', exact: true })).toBeVisible();
        await expect(grade.getByRole('button')).toHaveCount(0);
        await expect(page.locator('td[data-am-date="2026-11-20"] .am-events-more')).toHaveText('+1');
    });

    test('lista do dia: setas e Enter escolhem, Tab entra na lista e Enter abre o evento', async ({ page, browserName }) => {
        const lista = page.getByRole('region', { name: 'terça-feira, 3 de novembro' });
        await expect(lista.getByRole('button')).toHaveCount(2);
        await page.locator('td[data-am-date="2026-11-03"]').focus();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('ArrowRight');
        expect(await focado(page)).toBe('2026-11-11');
        await page.keyboard.press('Enter');
        const dia = page.getByRole('region', { name: 'quarta-feira, 11 de novembro' });
        await expect(dia.getByRole('button', { name: /Curso de poda/ })).toBeVisible();
        // O Safari do macOS só leva o Tab a botões com a opção de teclado ligada; o WebKit do Playwright segue esse padrão.
        if (browserName === 'webkit') {
            await dia.getByRole('button', { name: /Curso de poda/ }).focus();
        } else {
            await page.keyboard.press('Tab');
        }
        await expect(dia.getByRole('button', { name: /Curso de poda/ })).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('#clicado')).toHaveText('Curso de poda');
    });

    test('dia sem evento mostra o aviso; próximo mês avisa o intervalo e mostra os eventos dele', async ({ page }) => {
        await page.locator('td[data-am-date="2026-11-05"]').click();
        await expect(page.locator('.am-events-list')).toHaveText('Nenhum evento');
        await page.getByRole('button', { name: 'Próximo mês' }).click();
        await expect(page.locator('#intervalo')).toHaveText('2026-11-29 a 2027-01-02');
        await expect(page.locator('td[data-am-date="2026-12-15"] .am-event')).toHaveText('Confraternização');
    });

    test('largura de celular: pontos na célula e títulos só na lista', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 800 });
        const marca = page.locator('td[data-am-date="2026-11-03"] .am-event').first();
        const caixa = await marca.boundingBox();
        expect(caixa!.width).toBeLessThan(10);
        await expect(page.getByRole('region', { name: 'terça-feira, 3 de novembro' }).getByRole('button', { name: /Consulta/ })).toBeVisible();
    });
});

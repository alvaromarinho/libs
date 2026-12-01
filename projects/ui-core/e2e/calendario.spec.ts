import { type Page, expect, test } from '@playwright/test';

const PAGINA = '/projects/ui-core/e2e/calendario.html';

function focado(page: Page): Promise<string | null> {
    return page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset['amDate'] ?? null);
}

test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(PAGINA);
});

test.describe('grade do mês', () => {

    test('árvore de acessibilidade: grade nomeada pelo mês, cabeçalhos e células', async ({ page }) => {
        const grade = page.locator('#grade').getByRole('grid', { name: 'novembro de 2026' });
        await expect(grade).toBeVisible();
        await expect(grade.getByRole('columnheader')).toHaveCount(7);
        await expect(grade.getByRole('gridcell')).toHaveCount(35);
        await expect(grade.getByRole('gridcell', { name: 'segunda-feira, 30 de novembro de 2026' })).toHaveAttribute('aria-current', 'date');
        await expect(grade.getByRole('gridcell', { name: 'terça-feira, 10 de novembro de 2026' })).toHaveAttribute('aria-selected', 'true');
        await expect(page.locator('#grade').getByRole('button', { name: 'Próximo mês' })).toBeVisible();
    });

    test('domingo primeiro em pt-BR e segunda quando pedido', async ({ page }) => {
        await expect(page.locator('#grade th').first()).toHaveText('dom.');
        await expect(page.locator('#limitada th').first()).toHaveText('seg.');
    });

    test('Tab entra no dia selecionado; setas, Home/End e PageUp/PageDown movem o foco', async ({ page }) => {
        await page.locator('#grade .am-calendar-next').focus();
        await page.keyboard.press('Tab');
        expect(await focado(page)).toBe('2026-11-10');
        await page.keyboard.press('ArrowRight');
        expect(await focado(page)).toBe('2026-11-11');
        await page.keyboard.press('ArrowDown');
        expect(await focado(page)).toBe('2026-11-18');
        await page.keyboard.press('Home');
        expect(await focado(page)).toBe('2026-11-15');
        await page.keyboard.press('End');
        expect(await focado(page)).toBe('2026-11-21');
        await page.keyboard.press('PageDown');
        expect(await focado(page)).toBe('2026-12-21');
        await expect(page.locator('#mes')).toHaveText('2026-12');
        await expect(page.locator('#grade').getByRole('grid')).toHaveAccessibleName('dezembro de 2026');
        await page.keyboard.press('Shift+PageUp');
        expect(await focado(page)).toBe('2025-12-21');
        await expect(page.locator('#grade [tabindex="0"]')).toHaveCount(1);
    });

    test('Enter e Espaço selecionam; clique também', async ({ page }) => {
        await page.locator('#grade td[data-am-date="2026-11-10"]').focus();
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('Enter');
        await expect(page.locator('#selecionado')).toHaveText('2026-11-09');
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press(' ');
        await expect(page.locator('#selecionado')).toHaveText('2026-11-08');
        await page.locator('#grade td[data-am-date="2026-11-20"]').click();
        await expect(page.locator('#selecionado')).toHaveText('2026-11-20');
        await expect(page.locator('#grade [aria-selected="true"]')).toHaveCount(1);
    });

    test('mínimo e máximo: dia fora não seleciona, foco para no limite, botão de mês fica sem efeito', async ({ page }) => {
        const limitada = page.locator('#limitada');
        await expect(limitada.locator('td[data-am-date="2026-11-09"]')).toHaveAttribute('aria-disabled', 'true');
        await expect(limitada.locator('.am-calendar-prev')).toHaveAttribute('aria-disabled', 'true');
        await limitada.locator('td[data-am-date="2026-11-15"]').focus();
        await page.keyboard.press('ArrowUp');
        expect(await focado(page)).toBe('2026-11-10');
        await page.keyboard.press('PageDown');
        await page.keyboard.press('PageDown');
        expect(await focado(page)).toBe('2026-12-20');
        await expect(limitada.locator('.am-calendar-next')).toHaveAttribute('aria-disabled', 'true');
        await limitada.locator('.am-calendar-next').click({ force: true });
        await expect(limitada.getByRole('grid')).toHaveAccessibleName('dezembro de 2026');
    });

    test('alvo dos dias e dos botões tem pelo menos 24 px', async ({ page }) => {
        const tamanhos = await page.locator('#grade td, #grade button').evaluateAll(els => els.map(el => {
            const r = el.getBoundingClientRect();
            return Math.min(r.width, r.height);
        }));
        expect(Math.min(...tamanhos)).toBeGreaterThanOrEqual(24);
    });
});

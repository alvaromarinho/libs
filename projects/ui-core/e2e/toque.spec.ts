import { expect, test, type Page } from '@playwright/test';

const base = '/projects/ui-core/e2e';

const bottomOf = (page: Page, selector: string) => page.locator(selector).evaluate(element => {
    const box = element.getBoundingClientRect();
    return { left: box.left, right: box.right, bottom: Math.round(box.bottom), width: innerWidth, height: innerHeight };
});

// The panel enters from scale(.97): wait for it to rest against the three edges.
const expectDocked = (page: Page, selector: string) => expect.poll(async () => {
    const box = await bottomOf(page, selector);
    return [Math.round(box.left), box.width - Math.round(box.right), box.height - box.bottom];
}).toEqual([0, 0, 0]);

test('combobox abre como painel, sem focar a busca, e a escolha fecha', async ({ page }) => {
    await page.goto(`${base}/combobox.html`);
    await page.locator('#cidade').tap();
    const panel = page.locator('.am-combobox-popup.am-panel:popover-open');
    await expect(panel).toBeVisible();
    await expect(panel.locator('.am-panel-search')).not.toBeFocused();
    await expect(page.locator('#cidade')).toHaveAttribute('inputmode', 'none');
    await expectDocked(page, '.am-combobox-popup.am-panel:popover-open');

    await panel.locator('.am-panel-search').tap();
    await panel.locator('.am-panel-search').fill('camp');
    await panel.getByRole('option', { name: 'Campinas' }).tap();
    await expect(panel).toHaveCount(0);
    await expect(page.locator('#cidade')).toHaveValue('Campinas');
});

test('toque no cabeçalho não fecha; Fechar e toque fora fecham', async ({ page }) => {
    await page.goto(`${base}/combobox.html`);
    const panel = page.locator('.am-combobox-popup.am-panel:popover-open');
    await page.locator('#cidade').tap();
    await panel.locator('.am-panel-header strong').tap();
    await expect(panel).toBeVisible();
    await panel.getByRole('button', { name: 'Close' }).tap();
    await expect(panel).toHaveCount(0);

    await page.locator('#cidade').tap();
    await expect(panel).toBeVisible();
    await page.touchscreen.tap(20, 20);
    await expect(panel).toHaveCount(0);
});

test('lista fixa não tem busca e mostra o item escolhido desenhado', async ({ page }) => {
    await page.goto(`${base}/combobox.html`);
    await expect(page.locator('.am-combobox-value')).toHaveText('● Nubank');
    await page.locator('#conta').tap();
    const panel = page.locator('.am-combobox-popup.am-panel:popover-open');
    await expect(panel.locator('.am-panel-search')).toHaveCount(0);
    await panel.getByRole('option', { name: 'Inter' }).tap();
    await expect(page.locator('.am-combobox-value')).toHaveText('● Inter');
});

test('painel dentro de um diálogo: escolher fecha só o painel', async ({ page }) => {
    await page.goto(`${base}/combobox.html`);
    await page.locator('#abrir').tap();
    await page.locator('#cidade-modal').tap();
    await page.locator('.am-panel:popover-open').getByRole('option', { name: 'Goiânia' }).tap();
    await expect(page.locator('#modal')).toBeVisible();
    await expect(page.locator('#cidade-modal')).toHaveValue('Goiânia');
});

test('seletor de data abre como painel que cabe em 320px e o título leva a outro ano', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${base}/data.html`);
    await page.locator('#inicio-abrir').tap();
    const picker = page.locator('.am-datepicker.am-panel:popover-open');
    await expectDocked(page, '.am-datepicker.am-panel:popover-open');
    expect(await picker.locator('.am-calendar-grid').first().evaluate(table => table.getBoundingClientRect().right <= innerWidth)).toBe(true);

    await picker.locator('button.am-calendar-title').first().tap();
    await picker.locator('button.am-calendar-title:visible').tap();
    await picker.locator('td[data-am-value="2020"]').tap();
    await picker.locator('td[data-am-value="2020-03"]').tap();
    await picker.locator('td[data-am-day="2020-03-10"], td:visible', { hasText: /^10$/ }).first().tap();
    await expect(page.locator('#valor-inicio')).toHaveText('2020-03-10');
});

test('página inline de calendário não estoura a largura em 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${base}/calendario.html`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('teclado simulado: o diálogo termina acima dele', async ({ page }) => {
    await page.addInitScript(() => {
        const fake = Object.assign(new EventTarget(), { height: innerHeight, offsetTop: 0, scale: 1 });
        Object.defineProperty(window, 'visualViewport', { value: fake });
    });
    await page.goto(`${base}/pagina.html`);
    await page.locator('#abrir-a').tap();
    await page.evaluate(() => {
        const view = window.visualViewport as unknown as { height: number } & EventTarget;
        view.height = innerHeight - 300;
        view.dispatchEvent(new Event('resize'));
    });
    await expect.poll(async () => (await bottomOf(page, '#dialog-a')).bottom).toBeLessThanOrEqual((page.viewportSize()?.height ?? 0) - 300);
});

test('menu vira painel e a tabela em cartões ordena pelo controle', async ({ page }) => {
    await page.goto(`${base}/pagina.html`);
    await page.locator('#menu-botao').tap();
    await expect.poll(async () => (await bottomOf(page, '#menu')).bottom).toBe(page.viewportSize()?.height);

    await page.goto(`${base}/tabela.html`);
    const trigger = page.locator('.am-table-sortbar-button').first();
    await trigger.tap();
    const item = page.locator('.am-table-sortbar .am-menu:popover-open button').first();
    const label = (await item.textContent()) ?? '';
    await item.tap();
    await expect(trigger).toHaveText(`Sort by: ${label} ↑`);
    await expect(page.locator('.am-pagination-status')).toBeVisible();
    await expect(page.locator('.am-pagination-page').first()).toBeHidden();
});

test('arrastar a grade para o lado troca o mês', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'toque real só pelo CDP');
    await page.goto(`${base}/calendario.html`);
    const day = page.locator('#grade td[data-am-date$="-15"]');
    const before = await day.getAttribute('data-am-date');
    const box = (await day.boundingBox())!;
    const cdp = await context.newCDPSession(page);
    const point = (x: number) => [{ x, y: box.y + box.height / 2 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(box.x + 20) });
    for (let step = 1; step <= 6; step++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(box.x + 20 - step * 20) });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(day).not.toHaveAttribute('data-am-date', before!);
});


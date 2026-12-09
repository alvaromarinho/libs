import { expect, test, type Page } from '@playwright/test';

const base = '/projects/ui-core/e2e';

const bottomOf = (page: Page, selector: string) => page.locator(selector).evaluate(element => {
    const box = element.getBoundingClientRect();
    return { left: box.left, right: box.right, bottom: Math.round(box.bottom), width: innerWidth, height: innerHeight };
});

// The card enters from scale(.97): wait for it to rest with equal side margins and clear of the bottom.
const expectCard = (page: Page, selector: string) => expect.poll(async () => {
    const box = await bottomOf(page, selector);
    return Math.abs(box.left - (box.width - box.right)) <= 1 && box.left >= 4 && box.height - box.bottom >= 4;
}).toBe(true);

test('combobox abre como cartão, sem focar a busca, e a escolha fecha', async ({ page }) => {
    await page.goto(`${base}/combobox.html`);
    await page.locator('#cidade').tap();
    const panel = page.locator('.am-combobox-popup.am-panel:popover-open');
    await expect(panel).toBeVisible();
    await expect(panel.locator('.am-panel-search')).not.toBeFocused();
    await expect(page.locator('#cidade')).toHaveAttribute('inputmode', 'none');
    await expectCard(page, '.am-combobox-popup.am-panel:popover-open');
    // Centered, and the title is as far from the top as from the side.
    await expect.poll(() => panel.evaluate(element => {
        const card = element.getBoundingClientRect();
        const title = element.querySelector('strong')!.getBoundingClientRect();
        return [Math.abs(card.top - (innerHeight - card.bottom)) <= 1, Math.abs((title.top - card.top) - (title.left - card.left)) <= 1];
    })).toEqual([true, true]);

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
    await page.touchscreen.tap(5, 5);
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

test('seletor de data abre como cartão com título que cabe em 320px e o título leva a outro ano', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${base}/data.html`);
    await page.locator('#inicio-abrir').tap();
    const picker = page.locator('.am-datepicker.am-panel:popover-open');
    await expectCard(page, '.am-datepicker.am-panel:popover-open');
    await expect(picker.locator('.am-panel-header strong')).not.toBeEmpty();
    await picker.getByRole('button', { name: 'Close' }).tap();
    await expect(picker).toHaveCount(0);
    await page.locator('#inicio-abrir').tap();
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

test('menu abre junto do botão e a tabela em cartões ordena pelo controle', async ({ page }) => {
    await page.goto(`${base}/pagina.html`);
    await page.locator('#menu-botao').tap();
    await expect(page.locator('#menu')).toBeVisible();
    expect((await bottomOf(page, '#menu')).right - (await bottomOf(page, '#menu')).left).toBeLessThan(page.viewportSize()!.width);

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


test('gaveta: o X some da vista, arrastar para o lado fecha e um arrasto curto não segue o link', async ({ page, context, browserName }) => {
    await page.goto(`${base}/pagina.html`);
    await page.locator('[data-open="gaveta"]').tap();
    const drawer = page.locator('#gaveta');
    const close = drawer.getByRole('button', { name: 'Fechar' });
    await expect(close).toHaveCount(1);
    expect(await close.evaluate(element => element.getBoundingClientRect().width)).toBeLessThanOrEqual(1);

    test.skip(browserName !== 'chromium', 'toque real só pelo CDP');
    const link = drawer.getByRole('link', { name: 'Plantas' });
    await expect.poll(() => drawer.evaluate(element => Math.round(element.getBoundingClientRect().left))).toBe(0);
    const box = (await link.boundingBox())!;
    const cdp = await context.newCDPSession(page);
    const swipe = async (distance: number) => {
        const point = (x: number) => [{ x, y: box.y + box.height / 2 }];
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(box.x + 150) });
        for (let step = 1; step <= 6; step++) {
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(box.x + 150 - step * distance / 6) });
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await swipe(48);
    await expect(drawer).toBeVisible();
    expect(new URL(page.url()).hash).toBe('');
    await swipe(140);
    await expect(drawer).toBeHidden();
    expect(new URL(page.url()).hash).toBe('');
});

test('fechar o cartão não desmonta o layout durante a saída, nem com o teclado aberto', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(window, 'visualViewport', { value: Object.assign(new EventTarget(), { height: innerHeight, offsetTop: 0, scale: 1 }) });
    });
    await page.goto(`${base}/combobox.html`);
    for (const [field, keyboard] of [['#cidade', 300], ['#conta', 0]] as const) {
        await page.locator(field).tap();
        await page.evaluate(hidden => {
            const view = window.visualViewport as unknown as { height: number } & EventTarget;
            view.height = innerHeight - hidden;
            view.dispatchEvent(new Event('resize'));
        }, keyboard);
        const frames = await page.locator('.am-combobox-popup.am-panel:popover-open').evaluate(popup => new Promise<string[]>(done => {
            const header = popup.querySelector<HTMLElement>('.am-panel-header')!;
            const read = () => `${(popup as HTMLElement).offsetHeight} ${header.offsetWidth}`;
            // Only after the entry ends: the card enters scaled.
            void Promise.all(popup.getAnimations().map(animation => animation.finished)).then(() => {
                const seen = [read()];
                popup.querySelector<HTMLElement>('.am-panel-close')!.click();
                const tick = () => {
                    // WebKit hides at once, with no exit to look at.
                    if (getComputedStyle(popup).display !== 'none') {
                        seen.push(read());
                        requestAnimationFrame(tick);
                    } else {
                        done(seen);
                    }
                };
                tick();
            });
        }));
        expect([...new Set(frames)]).toHaveLength(1);
    }
});

test('cartão com lista longa vai até a tela e só a lista rola', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 320 });
    await page.goto(`${base}/combobox.html`);
    await page.locator('#cidade').tap();
    await expect.poll(() => page.locator('.am-combobox-popup.am-panel:popover-open').evaluate(popup => {
        const list = popup.querySelector('[role="listbox"]')!;
        return [(popup as HTMLElement).offsetHeight, popup.scrollHeight <= popup.clientHeight, list.scrollHeight > list.clientHeight];
    })).toEqual([304, true, true]);
});

test('panel: false mantém o popover no toque, no combobox e no seletor de data', async ({ page }) => {
    await page.goto(`${base}/combobox.html`);
    await page.evaluate(async path => {
        const { createCombobox } = await import(`${path}/combobox.js`);
        const { createDatePicker } = await import(`${path}/date-picker.js`);
        document.querySelector('main')!.insertAdjacentHTML('afterbegin', '<div class="am-combobox"><input id="solto" aria-label="Solto"></div><button type="button" id="data-solta">Data</button>');
        createCombobox(document.querySelector('#solto'), { items: ['Um', 'Dois'], panel: false });
        createDatePicker({ button: document.querySelector('#data-solta'), panel: false });
    }, '/projects/ui-core/dist');

    await page.locator('#solto').tap();
    await expect(page.locator('.am-combobox-popup:popover-open')).toBeVisible();
    await expect(page.locator('.am-panel:popover-open')).toHaveCount(0);
    await page.keyboard.press('Escape');

    await page.locator('#data-solta').tap();
    await expect(page.locator('.am-datepicker:popover-open')).toBeVisible();
    await expect(page.locator('.am-panel:popover-open')).toHaveCount(0);
});

test('sem label, o cartão usa o aria-label como título; o seletor traduz o fechar', async ({ page }) => {
    await page.goto(`${base}/combobox.html`);
    await page.evaluate(async path => {
        const { createCombobox } = await import(`${path}/combobox.js`);
        const { createDatePicker } = await import(`${path}/date-picker.js`);
        document.querySelector('main')!.insertAdjacentHTML('afterbegin', '<div class="am-combobox"><input id="solto" aria-label="Fornecedor"></div><button type="button" id="data-solta">Data</button>');
        createCombobox(document.querySelector('#solto'), { items: ['Um', 'Dois'] });
        createDatePicker({ button: document.querySelector('#data-solta'), labels: { open: 'Vencimento', close: 'Fechar' } });
    }, '/projects/ui-core/dist');

    const panel = page.locator('.am-panel:popover-open');
    await page.locator('#solto').tap();
    await expect(panel.locator('.am-panel-header strong')).toHaveText('Fornecedor');
    await page.touchscreen.tap(5, 5);
    await expect(panel).toHaveCount(0);

    await page.locator('#data-solta').tap();
    await expect(panel.locator('.am-panel-header strong')).toHaveText('Vencimento');
    await panel.getByRole('button', { name: 'Fechar' }).tap();
    await expect(panel).toHaveCount(0);
});

test('--am-panel-width é o teto da largura do cartão', async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 800 });
    await page.goto(`${base}/combobox.html`);
    await page.evaluate(async path => {
        const { createCombobox } = await import(`${path}/combobox.js`);
        document.querySelector('main')!.insertAdjacentHTML('afterbegin', '<div class="am-combobox"><input id="largo"></div>');
        createCombobox(document.querySelector('#largo'), { items: ['Uma opção com um texto bem comprido para esticar o cartão até o teto'], searchable: false });
        document.documentElement.style.setProperty('--am-panel-width', '18rem');
    }, '/projects/ui-core/dist');
    await page.locator('#largo').tap();
    const panel = page.locator('.am-combobox-popup.am-panel:popover-open');
    await expect.poll(() => panel.evaluate(element => Math.round(element.getBoundingClientRect().width))).toBe(288);
});

test('o título vem do label ligado depois da criação, e o cartão se ajusta às opções', async ({ page }) => {
    await page.goto(`${base}/combobox.html`);
    await page.evaluate(async path => {
        const { createCombobox } = await import(`${path}/combobox.js`);
        document.querySelector('main')!.insertAdjacentHTML('afterbegin', '<div class="am-combobox"><input id="curto"></div><div class="am-combobox"><input id="largo"></div>');
        createCombobox(document.querySelector('#curto'), { items: ['08:00', '09:00'], searchable: false });
        createCombobox(document.querySelector('#largo'), { items: ['Uma opção com um texto bem comprido para esticar o cartão até o limite da tela do aparelho'], searchable: false });
        document.querySelector('main')!.insertAdjacentHTML('afterbegin', '<label for="curto">Hora</label>');
    }, '/projects/ui-core/dist');

    const panel = page.locator('.am-combobox-popup.am-panel:popover-open');
    await page.locator('#curto').tap();
    await expect(panel.locator('.am-panel-header strong')).toHaveText('Hora');
    const short = await expect.poll(() => panel.evaluate(element => element.getBoundingClientRect().width)).toBeGreaterThanOrEqual(255).then(() => panel.evaluate(element => element.getBoundingClientRect().width));
    expect(short).toBeLessThan(300);
    await page.touchscreen.tap(5, 5);
    await expect(panel).toHaveCount(0);

    await page.locator('#largo').tap();
    await expect.poll(() => panel.evaluate(element => element.getBoundingClientRect().width)).toBeGreaterThan(short + 30);
});

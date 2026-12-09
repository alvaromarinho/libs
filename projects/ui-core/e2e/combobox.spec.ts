import { type Locator, type Page, expect, test } from '@playwright/test';

const PAGINA = '/projects/ui-core/e2e/combobox.html';

/** The popover enters and leaves with a scale: measure only after it settles. */
async function parado(alvo: Locator): Promise<void> {
    await alvo.evaluate(elemento => Promise.all(elemento.getAnimations().filter(animacao => animacao instanceof CSSTransition).map(animacao => animacao.finished)));
}

async function listaDe(page: Page, campo: string) {
    const id = await page.locator(campo).getAttribute('aria-controls');
    return page.locator(`#${id}`);
}

test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(PAGINA);
});

test('teclado escolhe e a árvore de acessibilidade mostra combobox, lista, grupo e opção escolhida', async ({ page }) => {
    const cidade = page.locator('#cidade');
    await expect(cidade).toHaveValue('Brasília');
    await cidade.focus();
    await page.keyboard.press('ArrowDown');
    await expect(cidade).toHaveAttribute('aria-expanded', 'true');
    const listbox = await listaDe(page, '#cidade');
    await expect(listbox).toMatchAriaSnapshot(`
      - listbox "Cidade":
        - group "DF":
          - option "Brasília" [selected]
        - group "GO":
          - option "Goiânia"
          - option "Anápolis"
        - group "SP":
          - option "São Paulo"
          - option "Campinas"
    `);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(cidade).toHaveAttribute('aria-activedescendant', await listbox.getByRole('option', { name: 'Anápolis' }).getAttribute('id') ?? '');
    await page.keyboard.press('Enter');
    await expect(cidade).toHaveValue('Anápolis');
    await expect(cidade).toHaveAttribute('aria-expanded', 'false');
    await expect(cidade).toBeFocused();
});

test('busca sem acento filtra; clique escolhe e o foco fica no campo', async ({ page }) => {
    const cidade = page.locator('#cidade');
    await cidade.fill('sao');
    const listbox = await listaDe(page, '#cidade');
    await expect(listbox.getByRole('option')).toHaveText(['São Paulo']);
    await listbox.getByRole('option', { name: 'São Paulo' }).click();
    await expect(cidade).toHaveValue('São Paulo');
    await expect(cidade).toBeFocused();
});

test('escuro: a opção ativa se distingue da superfície da lista', async ({ page }) => {
    await page.evaluate(() => document.documentElement.setAttribute('data-bs-theme', 'dark'));
    await page.locator('#cidade').click();
    await page.keyboard.press('ArrowDown');
    const lista = await listaDe(page, '#cidade');
    const cores = await lista.evaluate(elemento => ({
        lista: getComputedStyle(elemento.parentElement!).backgroundColor,
        ativa: getComputedStyle(elemento.querySelector('[data-am-active]')!).backgroundColor,
    }));
    expect(cores.ativa).not.toBe(cores.lista);
});

test('seta: clicar abre e fecha a lista, o foco fica no campo e ela gira', async ({ page }) => {
    const seta = page.locator('#cidade').locator('..').locator('.am-combobox-arrow');
    await expect(seta).toBeVisible();
    await seta.click();
    await expect(page.locator('#cidade')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#cidade')).toBeFocused();
    await parado(seta);
    expect(await seta.evaluate(elemento => getComputedStyle(elemento).rotate)).toBe('180deg');
    await seta.click();
    await expect(page.locator('#cidade')).toHaveAttribute('aria-expanded', 'false');
});

test('lista abre logo abaixo do campo, com a largura dele', async ({ page }) => {
    const ancora = await page.evaluate(() => CSS.supports('position-area: block-end') && CSS.supports('inline-size: anchor-size(inline)'));
    test.skip(!ancora, 'sem anchor positioning a lista fica centralizada');
    await page.locator('#cidade').click();
    const campo = await page.locator('#cidade').locator('..').boundingBox();
    await parado((await listaDe(page, '#cidade')).locator('..'));
    const caixa = await (await listaDe(page, '#cidade')).locator('..').boundingBox();
    expect(Math.abs(caixa!.y - (campo!.y + campo!.height + 4))).toBeLessThan(2);
    expect(Math.abs(caixa!.x - campo!.x)).toBeLessThan(2);
    expect(caixa!.width).toBeGreaterThanOrEqual(campo!.width - 1);
});

test('múltiplo: chips com botão de remover, Backspace tira o último, a lista fica aberta', async ({ page }) => {
    const clientes = page.locator('#clientes');
    await clientes.fill('cor');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(clientes).toHaveAttribute('aria-expanded', 'true');
    await clientes.fill('acme');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Remover CORA' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remover ACME' })).toBeVisible();
    await page.keyboard.press('Backspace');
    await expect(page.getByRole('button', { name: 'Remover ACME' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Remover CORA' }).click();
    await expect(page.locator('#clientes').locator('..').locator('.am-combobox-chip')).toHaveCount(0);
    await expect(clientes).toBeFocused();
});

test('carregar: mínimo de letras, buscando e resultado', async ({ page }) => {
    const usuario = page.locator('#usuario');
    const caixa = (await listaDe(page, '#usuario')).locator('..');
    await usuario.pressSequentially('an');
    await expect(caixa.getByRole('status')).toHaveText('Digite 3 ou mais letras');
    await usuario.pressSequentially('a');
    await expect(caixa.getByRole('status')).toHaveText('Buscando…');
    await expect(caixa.getByRole('option')).toHaveText(['Ana Souza', 'Mariana Lima', 'Juliana Rocha']);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(usuario).toHaveValue('Mariana Lima');
});

test('valor novo e envio nativo com os campos escondidos', async ({ page }) => {
    await page.locator('#motivo').fill('Chuva');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator('#motivo')).toHaveValue('Chuva');
    await page.locator('#clientes').fill('bema');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.locator('#enviado')).toHaveText(JSON.stringify([['bsb'], ['bema'], [''], ['Chuva']]));
});

test('botão de desfazer volta à primeira escolha no campo e no envio', async ({ page }) => {
    const cidade = page.locator('#cidade');
    await cidade.click();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(cidade).toHaveValue('Goiânia');
    await page.getByRole('button', { name: 'Desfazer' }).click();
    await expect(cidade).toHaveValue('Brasília');
    await page.getByRole('button', { name: 'Enviar' }).click();
    await expect(page.locator('#enviado')).toHaveText(JSON.stringify([['bsb'], [], [''], ['']]));
});

test('clique na linha de status mantém a lista aberta e o foco no campo', async ({ page }) => {
    const cidade = page.locator('#cidade');
    await cidade.fill('xyz');
    const status = (await listaDe(page, '#cidade')).locator('..').getByRole('status');
    await expect(status).toHaveText('Nenhum item encontrado');
    await status.click();
    await expect(cidade).toBeFocused();
    await expect(cidade).toHaveAttribute('aria-expanded', 'true');
});

test('Esc dentro do modal fecha só a lista; o segundo fecha o modal', async ({ page }) => {
    await page.getByRole('button', { name: 'Abrir modal' }).click();
    const modal = page.locator('#modal');
    const campo = page.locator('#cidade-modal');
    await campo.click();
    await expect(campo).toHaveAttribute('aria-expanded', 'true');
    await expect(await listaDe(page, '#cidade-modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(campo).toHaveAttribute('aria-expanded', 'false');
    await expect(modal).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
});

test('lista no modal fica por cima do modal e aceita clique', async ({ page }) => {
    await page.getByRole('button', { name: 'Abrir modal' }).click();
    await page.locator('#cidade-modal').click();
    await (await listaDe(page, '#cidade-modal')).getByRole('option', { name: 'Campinas' }).click();
    await expect(page.locator('#cidade-modal')).toHaveValue('Campinas');
});

test('composição de IME filtra no fim', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'IME simulado pelo CDP, só no Chromium');
    await page.locator('#cidade').fill('');
    const cdp = await page.context().newCDPSession(page);
    for (const text of ['s', 'sã']) {
        await cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
    }
    await cdp.send('Input.insertText', { text: 'sã' });
    await expect((await listaDe(page, '#cidade')).getByRole('option')).toHaveText(['São Paulo']);
});

test('em 390 px a lista cabe na tela', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.locator('#clientes').click();
    const caixa = await (await listaDe(page, '#clientes')).locator('..').boundingBox();
    expect(caixa!.x).toBeGreaterThanOrEqual(0);
    expect(caixa!.x + caixa!.width).toBeLessThanOrEqual(390);
});

test('escolher não muda a largura do rótulo (cópia em negrito reserva o espaço)', async ({ page }) => {
    const cidade = page.locator('#cidade');
    const lista = await listaDe(page, '#cidade');
    await cidade.click();
    await parado(lista.locator('..'));
    const rotulo = lista.locator('.am-combobox-label', { hasText: 'Goiânia' });
    const antes = (await rotulo.boundingBox())!.width;
    await rotulo.click();
    await cidade.click();
    await parado(lista.locator('..'));
    await expect(lista.getByRole('option', { name: 'Goiânia' })).toHaveAttribute('aria-selected', 'true');
    expect((await rotulo.boundingBox())!.width).toBe(antes);
});

test('toque: campo com 16 px e X do chip com 44 px', async ({ browser }) => {
    const toque = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    const celular = await toque.newPage();
    await celular.goto(PAGINA);
    const clientes = celular.locator('#clientes');
    await clientes.fill('acme');
    await celular.keyboard.press('Enter');
    expect(await clientes.evaluate(campo => parseFloat(getComputedStyle(campo).fontSize))).toBeGreaterThanOrEqual(16);
    const caixa = (await celular.getByRole('button', { name: 'Remover ACME' }).boundingBox())!;
    expect(Math.min(caixa.width, caixa.height)).toBeGreaterThanOrEqual(44);
    await toque.close();
});

test('no canto direito de baixo a lista abre para cima e cabe na tela', async ({ page }) => {
    const suporte = await page.evaluate(() => CSS.supports('position-area: block-end'));
    test.skip(!suporte, 'sem anchor positioning a lista fica no centro');
    await page.locator('#cidade').locator('..').evaluate(campo => {
        campo.setAttribute('style', 'position: fixed; bottom: 8px; right: 8px; inline-size: 12rem');
    });
    await page.locator('#cidade').click();
    const lista = (await (await listaDe(page, '#cidade')).locator('..').boundingBox())!;
    const campo = (await page.locator('#cidade').locator('..').boundingBox())!;
    const tela = page.viewportSize()!;
    expect(lista.y + lista.height).toBeLessThanOrEqual(campo.y + 1);
    expect(lista.x + lista.width).toBeLessThanOrEqual(tela.width);
    expect(lista.x).toBeGreaterThanOrEqual(0);
});

test('a lista no desktop não rola na horizontal, nem com a barra vertical e o item escolhido', async ({ page }) => {
    await page.evaluate(async path => {
        const { createCombobox } = await import(`${path}/combobox.js`);
        document.querySelector('main')!.insertAdjacentHTML('afterbegin', '<div class="am-combobox" style="width: 7rem"><input id="hora"></div>');
        const hours = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`);
        createCombobox(document.querySelector('#hora'), { items: hours, searchable: false, values: ['16:00'] });
    }, '/projects/ui-core/dist');
    await page.locator('#hora').click();
    const lista = await listaDe(page, '#hora');
    await expect(lista).toBeVisible();
    await parado(lista);
    const medidas = await lista.evaluate(item => { const element = item.closest('.am-combobox-popup') ?? item; return { vertical: element.scrollHeight > element.clientHeight, horizontal: element.scrollWidth > element.clientWidth }; });
    expect(medidas).toEqual({ vertical: true, horizontal: false });
});

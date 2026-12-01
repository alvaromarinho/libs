import { type Locator, type Page, expect, test } from '@playwright/test';

const PAGINA = '/projects/ui-core/e2e/data.html';

/** The popover enters and leaves with a scale: measure only after it settles. */
async function parado(alvo: Locator): Promise<void> {
    await alvo.evaluate(elemento => Promise.all(elemento.getAnimations().filter(animacao => animacao instanceof CSSTransition).map(animacao => animacao.finished)));
}

function focado(page: Page, atributo = 'data-am-date'): Promise<string | null> {
    return page.evaluate(nome => document.activeElement?.getAttribute(nome) ?? null, atributo);
}

test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(PAGINA);
});

test.describe('seletor de data', () => {

    test('campo no formato local; botão nomeado com a data e ligado ao popover', async ({ page }) => {
        await expect(page.locator('#inicio')).toHaveValue('10/11/2026');
        await expect(page.getByRole('button', { name: 'Escolher data, 10 de novembro de 2026' })).toBeVisible();
        await expect(page.locator('input[type="hidden"][name="inicio"]')).toHaveValue('2026-11-10');
    });

    test('abre pelo botão com o foco no dia; teclado escolhe, fecha e devolve o foco ao botão', async ({ page }) => {
        await page.locator('#inicio-abrir').click();
        const dialogo = page.getByRole('dialog', { name: 'Escolher data' });
        await expect(dialogo).toBeVisible();
        await expect(dialogo.getByRole('grid', { name: 'novembro de 2026' })).toBeVisible();
        await expect.poll(() => focado(page)).toBe('2026-11-10');
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        await expect(dialogo).toBeHidden();
        await expect(page.locator('#inicio')).toHaveValue('17/11/2026');
        await expect(page.locator('#valor-inicio')).toHaveText('2026-11-17');
        await expect(page.locator('#inicio-abrir')).toBeFocused();
    });

    test('open e close na mesma tarefa deixam o seletor fechado', async ({ page }) => {
        await page.evaluate(() => {
            const seletor = (window as unknown as { inicio: { open(): void; close(): void } }).inicio;
            seletor.open();
            seletor.close();
        });
        await expect(page.getByRole('dialog', { name: 'Escolher data' })).toBeHidden();
    });

    test('popover fora do input-group: o botão mantém o raio e o popover não herda a margem do grupo', async ({ page }) => {
        const raio = await page.locator('#inicio-abrir').evaluate(el => getComputedStyle(el).borderTopRightRadius);
        expect(raio).not.toBe('0px');
        await page.locator('#inicio-abrir').click();
        const margem = await page.locator('.am-datepicker:popover-open').evaluate(el => getComputedStyle(el).marginLeft);
        expect(margem).not.toBe('-1px');
    });

    test('não abre ao focar o campo; Esc fecha e devolve o foco ao botão', async ({ page }) => {
        await page.locator('#inicio').focus();
        await expect(page.getByRole('dialog', { name: 'Escolher data' })).toBeHidden();
        await page.locator('#inicio-abrir').click();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog', { name: 'Escolher data' })).toBeHidden();
        await expect(page.locator('#inicio-abrir')).toBeFocused();
    });

    test('digitação: separador livre ou só dígitos; texto que não é data marca o campo inválido', async ({ page }) => {
        const campo = page.locator('#inicio');
        await campo.fill('3/12/2026');
        await expect(page.locator('#valor-inicio')).toHaveText('2026-12-03');
        await campo.fill('04122026');
        await expect(page.locator('#valor-inicio')).toHaveText('2026-12-04');
        await campo.blur();
        await expect(campo).toHaveValue('04/12/2026');
        await campo.fill('31/02/2026');
        await expect(page.locator('#valor-inicio')).toHaveText('');
        expect(await campo.evaluate(el => (el as HTMLInputElement).validationMessage)).toBe('Data inválida');
    });

    test('dentro de um dialog modal: abre por cima, escolhe e Esc fecha só o seletor', async ({ page }) => {
        await page.locator('#abrir-modal').click();
        const modal = page.getByRole('dialog', { name: 'Registrar' });
        await expect(modal).toBeVisible();
        await modal.locator('#no-modal-abrir').click();
        const seletor = page.getByRole('dialog', { name: 'Escolher data' });
        await expect(seletor).toBeVisible();
        await expect.poll(() => focado(page)).toBe('2026-11-30');
        await page.keyboard.press('Escape');
        await expect(seletor).toBeHidden();
        await expect(modal).toBeVisible();
        await modal.locator('#no-modal-abrir').click();
        await page.locator('#modal td[data-am-date="2026-11-12"]').click();
        await expect(page.locator('#valor-modal')).toHaveText('2026-11-12');
        await expect(modal).toBeVisible();
    });

    test('mês com campo: grade de doze meses e PageDown passa o ano', async ({ page }) => {
        await page.locator('#competencia-abrir').click();
        const seletor = page.getByRole('dialog', { name: 'Escolher mês' });
        await expect(seletor.getByRole('gridcell')).toHaveCount(12);
        await expect.poll(() => focado(page, 'data-am-value')).toBe('2026-11');
        await page.keyboard.press('PageDown');
        await expect(seletor.getByRole('grid')).toHaveAccessibleName('2027');
        await page.keyboard.press('Enter');
        await expect(page.locator('#competencia')).toHaveValue('11/2027');
    });

    test('filtro de mês sem campo: o botão mostra o mês e muda ao escolher', async ({ page }) => {
        const filtro = page.locator('#filtro');
        await expect(filtro).toHaveText('novembro de 2026');
        await filtro.click();
        await page.locator('.am-datepicker:popover-open td[data-am-value="2026-03"]').click();
        await expect(filtro).toHaveText('março de 2026');
        await expect(page.locator('#valor-filtro')).toHaveText('2026-03');
        await expect(filtro).toBeFocused();
    });

    test('popover ancorado abaixo do botão quando há espaço', async ({ page, browserName }) => {
        await page.locator('#inicio-abrir').click();
        const botao = await page.locator('#inicio-abrir').boundingBox();
        const pop = await page.locator('.am-datepicker:popover-open').boundingBox();
        const ancora = await page.evaluate(() => CSS.supports('position-area: block-end'));
        test.skip(!ancora, `${browserName} sem anchor positioning: fica centralizado`);
        expect(pop!.y).toBeGreaterThanOrEqual(botao!.y + botao!.height);
    });

    test('botão no meio de tela estreita: o seletor mantém a largura e cabe na tela', async ({ page, browserName }) => {
        const ancora = await page.evaluate(() => CSS.supports('position-area: block-end'));
        test.skip(!ancora, `${browserName} sem anchor positioning: fica centralizado`);
        const pop = page.locator('.am-datepicker:popover-open');
        await page.locator('#inicio-abrir').click();
        await parado(pop);
        const largura = (await pop.boundingBox())!.width;
        await page.keyboard.press('Escape');

        await page.setViewportSize({ width: 390, height: 844 });
        await page.addStyleTag({ content: '#formulario { inline-size: 12rem; }' });
        await page.locator('#inicio-abrir').click();
        await parado(pop);
        const caixa = (await pop.boundingBox())!;
        expect(caixa.width).toBeCloseTo(largura, 0);
        expect(caixa.x).toBeGreaterThanOrEqual(0);
        expect(caixa.x + caixa.width).toBeLessThanOrEqual(390);
    });
});

test('botão de desfazer limpa o texto e o valor enviado', async ({ page }) => {
    const inicio = page.locator('#inicio');
    await inicio.fill('');
    await inicio.pressSequentially('15032025');
    await inicio.blur();
    await page.getByRole('button', { name: 'Desfazer' }).click();
    await expect(inicio).toHaveValue('');
    await expect.poll(() => {
        return page.evaluate(() => {
            const formulario = document.querySelector<HTMLFormElement>('#formulario')!;
            return new FormData(formulario).get('inicio');
        });
    }).toBe('');
});

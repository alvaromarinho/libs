import { type Page, expect, test } from '@playwright/test';

const PAGINA = '/projects/ui-core/e2e/mascara.html';

function caret(page: Page, id: string): Promise<number | null> {
    return page.locator(id).evaluate((input: HTMLInputElement) => input.selectionStart);
}

async function caretAt(page: Page, id: string, at: number): Promise<void> {
    await page.locator(id).evaluate((input: HTMLInputElement, position) => {
        input.focus();
        input.setSelectionRange(position, position);
    }, at);
}

function brl(value: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

test.beforeEach(async ({ page }) => {
    await page.goto(PAGINA);
});

test.describe('máscara', () => {

    test('digitação formata e o valor sai sem máscara', async ({ page }) => {
        await page.locator('#cpf').pressSequentially('12345678909');
        await expect(page.locator('#cpf')).toHaveValue('123.456.789-09');
        await expect(page.locator('#valor-cpf')).toHaveText('12345678909');
        await expect(page.locator('#cpf')).toHaveAttribute('inputmode', 'numeric');
    });

    test('digitar no meio mantém o cursor depois do caractere digitado', async ({ page }) => {
        await page.locator('#cpf').pressSequentially('12345678');
        await caretAt(page, '#cpf', 2);
        await page.keyboard.type('0');
        await expect(page.locator('#cpf')).toHaveValue('120.345.678');
        expect(await caret(page, '#cpf')).toBe(3);
        await page.keyboard.type('9');
        await expect(page.locator('#cpf')).toHaveValue('120.934.567-8');
        expect(await caret(page, '#cpf')).toBe(5);
    });

    test('Backspace e Delete junto do separador apagam o dígito vizinho', async ({ page }) => {
        await page.locator('#cpf').pressSequentially('123456');
        await caretAt(page, '#cpf', 4);
        await page.keyboard.press('Backspace');
        await expect(page.locator('#cpf')).toHaveValue('124.56');
        expect(await caret(page, '#cpf')).toBe(2);
        await caretAt(page, '#cpf', 3);
        await page.keyboard.press('Delete');
        await expect(page.locator('#cpf')).toHaveValue('124.6');
        expect(await caret(page, '#cpf')).toBe(3);
    });

    test('colar texto formatado ou cru', async ({ page }) => {
        const telefone = page.locator('#telefone');
        await telefone.focus();
        await page.keyboard.insertText('(11) 98765-4321');
        await expect(telefone).toHaveValue('(11) 98765-4321');
        await telefone.fill('');
        await page.keyboard.insertText('1134567890');
        await expect(telefone).toHaveValue('(11) 3456-7890');
    });

    test('telefone troca de 8 para 9 dígitos e volta', async ({ page }) => {
        const telefone = page.locator('#telefone');
        await telefone.pressSequentially('1134567890');
        await expect(telefone).toHaveValue('(11) 3456-7890');
        await telefone.press('End');
        await page.keyboard.type('1');
        await expect(telefone).toHaveValue('(11) 34567-8901');
        await expect(page.locator('#valor-telefone')).toHaveText('11345678901');
        await page.keyboard.press('Backspace');
        await expect(telefone).toHaveValue('(11) 3456-7890');
        expect(await caret(page, '#telefone')).toBe(14);
    });

    test('placa em maiúsculas; IP com ponto digitado e valor com máscara', async ({ page }) => {
        await page.locator('#placa').pressSequentially('abc1d23');
        await expect(page.locator('#placa')).toHaveValue('ABC-1D23');
        await expect(page.locator('#placa')).toHaveAttribute('inputmode', 'text');
        await page.locator('#ip').pressSequentially('10.0.0.254');
        await expect(page.locator('#ip')).toHaveValue('10.0.0.254');
        await expect(page.locator('#valor-ip')).toHaveText('10.0.0.254');
    });

    test('Backspace no fim depois do separador digitado apaga só o separador', async ({ page }) => {
        const cpf = page.locator('#cpf');
        await cpf.pressSequentially('123.');
        await expect(cpf).toHaveValue('123.');
        await cpf.press('Backspace');
        await expect(cpf).toHaveValue('123');
    });

    test('composição de IME formata só no fim', async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'IME simulado pelo CDP, só no Chromium');
        await page.locator('#placa').focus();
        const cdp = await page.context().newCDPSession(page);
        for (const text of ['a', 'ab', 'abc']) {
            await cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
        }
        await cdp.send('Input.insertText', { text: 'abc' });
        await expect(page.locator('#placa')).toHaveValue('ABC');
    });

    test('funções puras formatam fora do campo', async ({ page }) => {
        await expect(page.locator('#formatados')).toHaveText(`123.456.789-09 · ${brl(1234.5)}`);
    });

});

test.describe('valor em reais', () => {

    test('digitação por centavos e Backspace até esvaziar', async ({ page }) => {
        const valor = page.locator('#valor');
        await expect(valor).toHaveAttribute('inputmode', 'decimal');
        await valor.pressSequentially('123456');
        await expect(valor).toHaveValue(brl(1234.56));
        await expect(page.locator('#valor-valor')).toHaveText('1234.56');
        for (let i = 0; i < 6; i++) {
            await valor.press('Backspace');
        }
        await expect(valor).toHaveValue('');
        await expect(page.locator('#valor-valor')).toHaveText('null');
    });

    test('colar lê o separador decimal do idioma', async ({ page }) => {
        const valor = page.locator('#valor');
        for (const [texto, numero] of [['12,5', 12.5], ['1.500', 1500]] as const) {
            await valor.evaluate((input: HTMLInputElement, data) => {
                input.focus();
                const dataTransfer = new DataTransfer();
                dataTransfer.setData('text/plain', data);
                input.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertFromPaste', data, dataTransfer, cancelable: true, bubbles: true }));
            }, texto);
            await expect(valor).toHaveValue(brl(numero));
        }
    });

    test('colar de verdade pela área de transferência', async ({ page, context, browserName }) => {
        test.skip(browserName !== 'chromium', 'o Playwright só libera a área de transferência no Chromium');
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.evaluate(() => navigator.clipboard.writeText('12,5'));
        const valor = page.locator('#valor');
        await valor.focus();
        await page.keyboard.press('ControlOrMeta+V');
        await expect(valor).toHaveValue(brl(12.5));
    });

    test('editar no meio deixa o cursor logo depois do dígito digitado', async ({ page }) => {
        const valor = page.locator('#valor');
        await valor.pressSequentially('123456');
        const texto = brl(1234.56);
        await caretAt(page, '#valor', texto.indexOf('2'));
        await page.keyboard.type('9');
        await expect(valor).toHaveValue(brl(19234.56));
        const depois = brl(19234.56);
        expect(await caret(page, '#valor')).toBe(depois.indexOf('9') + 1);
    });

});

test('botão de desfazer volta ao texto inicial já formatado', async ({ page }) => {
    const cep = page.locator('#cep');
    await expect(cep).toHaveValue('70040-010');
    await cep.fill('');
    await cep.pressSequentially('12345678');
    await expect(cep).toHaveValue('12345-678');
    await page.getByRole('button', { name: 'Desfazer' }).click();
    await expect(cep).toHaveValue('70040-010');
});

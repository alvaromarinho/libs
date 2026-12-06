import { type Page, expect, test } from '@playwright/test';

const PAGINA = '/projects/ui-core/e2e/pagina.html';

async function abrirA(page: Page): Promise<void> {
    await page.locator('#abrir-a').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Editar planta' })).toBeVisible();
}

function regiaoPai(page: Page): Promise<string> {
    return page.locator('.am-toast-region').evaluate(r => r.parentElement!.id || r.parentElement!.tagName);
}

test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(PAGINA);
});

test.describe('dialog', () => {

    test('Esc fecha e o foco volta ao botão que abriu', async ({ page }) => {
        await abrirA(page);
        await page.keyboard.press('Escape');
        await expect(page.locator('#dialog-a')).not.toHaveAttribute('open');
        await expect(page.locator('#abrir-a')).toBeFocused();
    });

    test('fechar anima a saída: o dialog continua visível por um instante e some depois', async ({ page, browserName }) => {
        test.skip(browserName === 'webkit', 'WebKit fecha o dialog de uma vez (sem overlay em transição)');
        await abrirA(page);
        await page.waitForTimeout(600);
        await page.locator('#dialog-a').evaluate(d => {
            (window as unknown as { saiu: boolean }).saiu = false;
            d.addEventListener('transitionrun', evento => {
                (window as unknown as { saiu: boolean }).saiu ||= !d.hasAttribute('open') && evento.propertyName === 'opacity';
            });
        });
        await page.keyboard.press('Escape');
        await expect(page.locator('#dialog-a')).not.toHaveAttribute('open');
        await expect.poll(() => page.evaluate(() => (window as unknown as { saiu: boolean }).saiu)).toBe(true);
        await expect(page.locator('#dialog-a')).toBeHidden();
    });

    test('X focado ao abrir: anel só quando abriu pelo teclado', async ({ page, browserName }) => {
        test.skip(browserName === 'webkit', 'no WebKit o X focado pelo showModal() casa com :focus-visible mesmo após clique');
        const anel = () => page.locator('#dialog-a .btn-close').evaluate(b => getComputedStyle(b).boxShadow);
        await page.locator('#abrir-a').click();
        await expect(page.locator('#dialog-a .btn-close')).toBeFocused();
        expect(await anel()).toBe('none');
        await page.keyboard.press('Escape');
        await abrirA(page);
        await expect(page.locator('#dialog-a .btn-close')).toBeFocused();
        expect(await anel()).not.toBe('none');
    });

    test('tocar fora fecha; tocar dentro não', async ({ page }) => {
        await abrirA(page);
        await page.getByLabel('Nome').click();
        await expect(page.locator('#dialog-a')).toHaveAttribute('open');
        await page.mouse.click(8, 8);
        await expect(page.locator('#dialog-a')).not.toHaveAttribute('open');
    });

    test('toque no backdrop fecha; toque no conteúdo não', async ({ browser, browserName }) => {
        const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 }, isMobile: browserName === 'chromium' });
        const page = await context.newPage();
        await page.goto(PAGINA);
        await page.locator('#abrir-a').tap();
        await expect(page.locator('#dialog-a')).toHaveAttribute('open');
        await page.getByLabel('Nome').tap();
        await expect(page.locator('#dialog-a')).toHaveAttribute('open');
        await page.touchscreen.tap(4, 4);
        await expect(page.locator('#dialog-a')).not.toHaveAttribute('open');
        await context.close();
    });

    test('entrada por keyframes, sem rubber-band e cabeçalho sem arrasto', async ({ page }) => {
        await abrirA(page);
        const estilo = await page.locator('#dialog-a').evaluate(d => {
            const cabecalho = d.querySelector('.am-dialog-header');
            return {
                animacao: getComputedStyle(d).animationName,
                duracao: Number.parseFloat(getComputedStyle(d).animationDuration),
                overscroll: getComputedStyle(d).overscrollBehaviorY,
                pagina: getComputedStyle(document.documentElement).overscrollBehaviorY,
                toque: cabecalho ? getComputedStyle(cabecalho).touchAction : 'none',
            };
        });
        expect(estilo).toEqual({ animacao: 'am-enter-dialog', duracao: 0.35, overscroll: 'none', pagina: 'none', toque: 'none' });
    });

    test('arrastar de dentro para fora não fecha', async ({ page }) => {
        await abrirA(page);
        const box = (await page.getByLabel('Nome').boundingBox())!;
        await page.mouse.move(box.x + 5, box.y + 5);
        await page.mouse.down();
        await page.mouse.move(8, 8);
        await page.mouse.up();
        await expect(page.locator('#dialog-a')).toHaveAttribute('open');
    });

    test('dois dialogs empilhados: Esc fecha só o de cima', async ({ page }) => {
        await abrirA(page);
        await page.locator('#abrir-b').click();
        await expect(page.getByRole('dialog', { name: 'Apagar planta?' })).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('#dialog-b')).not.toHaveAttribute('open');
        await expect(page.locator('#dialog-a')).toHaveAttribute('open');
    });

    test('trava a rolagem enquanto houver dialog aberto', async ({ page }) => {
        await abrirA(page);
        await page.locator('#abrir-b').click();
        const trava = page.locator('html');
        await expect(trava).toHaveAttribute('data-am-scroll-lock');
        await page.keyboard.press('Escape');
        await expect(trava).toHaveAttribute('data-am-scroll-lock');
        await page.keyboard.press('Escape');
        await expect(trava).not.toHaveAttribute('data-am-scroll-lock');
    });

    test('árvore de acessibilidade: modal nomeado e o resto inerte', async ({ page }) => {
        await abrirA(page);
        const dialog = page.locator('#dialog-a');
        expect(await dialog.evaluate(d => d.matches(':modal'))).toBe(true);
        await expect(dialog).toMatchAriaSnapshot(`
            - dialog "Editar planta":
              - heading "Editar planta" [level=2]
              - button "Fechar"
              - text: Nome
              - textbox "Nome"
              - button "Erro"
              - button "Apagar"
        `);
        expect(await page.locator('#abrir-a').evaluate(b => {
            const { x, y, width, height } = b.getBoundingClientRect();
            return document.elementFromPoint(x + width / 2, y + height / 2) === b;
        })).toBe(false);
    });

});

test.describe('dialog: cancel ao tocar fora', () => {

    for (const semRequestClose of [false, true]) {
        test(`preventDefault no cancel mantém aberto${semRequestClose ? ' (sem requestClose)' : ''}`, async ({ page }) => {
            if (semRequestClose) {
                await page.addInitScript(() => {
                    Object.defineProperty(HTMLDialogElement.prototype, 'requestClose', { value: undefined });
                });
                await page.goto(PAGINA);
            }
            await abrirA(page);
            await page.locator('#dialog-a').evaluate(d => {
                d.addEventListener('cancel', event => {
                    event.preventDefault();
                }, { once: true });
            });
            await page.mouse.click(8, 8);
            await expect(page.locator('#dialog-a')).toHaveAttribute('open');
            await page.mouse.click(8, 8);
            await expect(page.locator('#dialog-a')).not.toHaveAttribute('open');
        });
    }

});

test.describe('toast', () => {

    test('sem modal: região nomeada no body, toast clicável', async ({ page }) => {
        await page.getByRole('button', { name: 'Toast de sucesso' }).click();
        const regiao = page.getByRole('region', { name: 'Notificações' });
        await expect(regiao.getByRole('status')).toContainText('Salvo');
        expect(await regiaoPai(page)).toBe('BODY');
        await regiao.getByRole('button', { name: 'Fechar' }).click();
        await expect(page.locator('.am-toast')).toHaveCount(0);
    });

    test('celular: região ocupa a largura da tela; desktop: largura fixa à direita', async ({ page }) => {
        await page.addStyleTag({ content: '*, ::before, ::after { box-sizing: content-box; }' });
        await page.getByRole('button', { name: 'Toast de sucesso' }).click();
        const regiao = page.getByRole('region', { name: 'Notificações' });
        expect((await regiao.boundingBox())!.width).toBeLessThan(400);
        await page.setViewportSize({ width: 390, height: 844 });
        const caixa = (await regiao.boundingBox())!;
        expect(caixa.x).toBe(0);
        expect(caixa.width).toBe(390);
    });

    test('com um modal: o toast fica na frente e recebe o clique', async ({ page }) => {
        await abrirA(page);
        await page.locator('#dialog-a').getByRole('button', { name: 'Erro' }).click();
        await expect(page.getByRole('alert')).toContainText('Falhou ao salvar');
        expect(await regiaoPai(page)).toBe('dialog-a');
        await page.getByRole('alert').getByRole('button', { name: 'Fechar' }).click();
        await expect(page.locator('.am-toast')).toHaveCount(0);
        await expect(page.locator('#dialog-a')).toHaveAttribute('open');
    });

    test('ação: roda e fecha, no body e dentro do modal', async ({ page }) => {
        await page.getByRole('button', { name: 'Toast com ação' }).click();
        await page.getByRole('status').getByRole('button', { name: 'Desfazer' }).click();
        await expect(page.locator('body')).toHaveAttribute('data-acao', 'Feito');
        await expect(page.locator('.am-toast')).toHaveCount(0);
        await abrirA(page);
        await page.locator('#dialog-a').getByRole('button', { name: 'Com ação' }).click();
        await page.getByRole('status').getByRole('button', { name: 'Desfazer' }).click();
        await expect(page.locator('body')).toHaveAttribute('data-acao', 'Feito no modal');
        await expect(page.locator('#dialog-a')).toHaveAttribute('open');
    });

    test('com dois modais: vai para o de cima e volta ao fechar cada um', async ({ page }) => {
        await abrirA(page);
        await page.locator('#dialog-a').getByRole('button', { name: 'Erro' }).click();
        await page.locator('#abrir-b').click();
        await page.locator('#dialog-b').getByRole('button', { name: 'Erro' }).click();
        await expect(page.getByRole('alert')).toHaveCount(2);
        expect(await regiaoPai(page)).toBe('dialog-b');
        await page.getByRole('alert').filter({ hasText: 'Não apagou' }).getByRole('button', { name: 'Fechar' }).click();
        await expect(page.getByRole('alert')).toHaveCount(1);

        await page.keyboard.press('Escape');
        await expect.poll(() => regiaoPai(page)).toBe('dialog-a');
        await expect(page.getByRole('alert')).toBeVisible();
        await page.getByRole('alert').getByRole('button', { name: 'Fechar' }).click();
        await expect(page.getByRole('alert')).toHaveCount(0);

        await page.getByRole('button', { name: 'Fechar' }).first().focus();
        await page.keyboard.press('Escape');
        await page.evaluate(() => {
            void (window as unknown as { amToast: { send: (t: string) => Promise<void> } }).amToast.send('Depois');
        });
        await expect.poll(() => regiaoPai(page)).toBe('BODY');
        await expect(page.getByRole('region', { name: 'Notificações' }).getByRole('status')).toContainText('Depois');
    });

    test('dialog removido aberto: a região volta ao body', async ({ page }) => {
        await abrirA(page);
        await page.locator('#dialog-a').getByRole('button', { name: 'Erro' }).click();
        await page.locator('#dialog-a').evaluate(d => d.remove());
        await expect.poll(() => regiaoPai(page)).toBe('BODY');
        await expect(page.getByRole('alert')).toBeVisible();
        await page.getByRole('alert').getByRole('button', { name: 'Fechar' }).click();
        await expect(page.getByRole('alert')).toHaveCount(0);
    });

});

test.describe('menu', () => {

    test('abre perto do botão e fecha ao escolher', async ({ page }) => {
        await page.getByRole('button', { name: 'Opções' }).click();
        const menu = page.locator('#menu');
        await expect(menu).toBeVisible();
        const botao = (await page.locator('#menu-botao').boundingBox())!;
        const caixa = (await menu.boundingBox())!;
        expect(Math.abs(caixa.y - (botao.y + botao.height))).toBeLessThan(16);
        await menu.getByRole('button', { name: 'Apagar' }).click();
        await expect(menu).toBeHidden();
        await expect(page.locator('#escolhido')).toHaveText('Apagar');
    });

    for (const canto of [{ nome: 'esquerdo de cima', css: 'top: 8px; left: 8px', abaixo: true }, { nome: 'direito de baixo', css: 'bottom: 8px; right: 8px', abaixo: false }]) {
        test(`no canto ${canto.nome} o menu inverte e cabe na tela`, async ({ page }) => {
            const suporte = await page.evaluate(() => CSS.supports('position-area: block-end'));
            test.skip(!suporte, 'sem anchor positioning o menu fica no centro (outro teste)');
            await page.locator('#menu-botao').evaluate((botao, css) => {
                botao.setAttribute('style', `position: fixed; ${css}`);
            }, canto.css);
            await page.getByRole('button', { name: 'Opções' }).click();
            await page.locator('#menu').evaluate(menu => Promise.all(menu.getAnimations().map(animacao => animacao.finished)));
            const tela = page.viewportSize()!;
            const botao = (await page.locator('#menu-botao').boundingBox())!;
            const caixa = (await page.locator('#menu').boundingBox())!;
            expect(caixa.x).toBeGreaterThanOrEqual(0);
            expect(caixa.y).toBeGreaterThanOrEqual(0);
            expect(caixa.x + caixa.width).toBeLessThanOrEqual(tela.width);
            expect(caixa.y + caixa.height).toBeLessThanOrEqual(tela.height);
            expect(caixa.y >= botao.y + botao.height - 1).toBe(canto.abaixo);
            expect(Math.abs((canto.abaixo ? caixa.x - botao.x : botao.x + botao.width - (caixa.x + caixa.width)))).toBeLessThan(2);
        });
    }

    test('Esc fecha o menu', async ({ page }) => {
        await page.getByRole('button', { name: 'Opções' }).click();
        await expect(page.locator('#menu')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('#menu')).toBeHidden();
    });

    test('divisor com a margem e a cor do dropdown do Bootstrap', async ({ page }) => {
        await page.getByRole('button', { name: 'Opções' }).click();
        const divisor = await page.locator('#menu .dropdown-divider').evaluate(d => {
            const estilo = getComputedStyle(d);
            return { margem: estilo.marginTop, borda: estilo.borderTopWidth, cor: estilo.borderTopColor, texto: estilo.color };
        });
        expect(divisor.margem).toBe('8px');
        expect(divisor.borda).toBe('1px');
        expect(divisor.cor).not.toBe(divisor.texto);
    });

    test('sem anchor positioning: o menu fica no centro da tela', async ({ page }) => {
        await page.route('**/ui-core.css', async rota => {
            const resposta = await rota.fetch();
            const css = (await resposta.text()).replace('@supports (position-area: block-end)', '@supports (sem-suporte: sim)');
            await rota.fulfill({ response: resposta, body: css });
        });
        await page.goto(PAGINA);
        await page.getByRole('button', { name: 'Opções' }).click();
        const caixa = (await page.locator('#menu').boundingBox())!;
        expect(Math.abs(caixa.x + caixa.width / 2 - 640)).toBeLessThan(2);
        expect(Math.abs(caixa.y + caixa.height / 2 - 400)).toBeLessThan(2);
    });

});

test.describe('gaveta', () => {

    test('desktop: coluna é navegação e não há diálogo na árvore', async ({ page }) => {
        await expect(page.getByRole('navigation', { name: 'Menu' })).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeHidden();
    });

    test('celular: gaveta abre como modal presa à esquerda e fecha ao tocar fora', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(page.getByRole('navigation', { name: 'Menu' })).toBeHidden();
        await page.getByRole('button', { name: 'Abrir menu' }).click();
        const gaveta = page.getByRole('dialog', { name: 'Menu' });
        await expect(gaveta).toBeVisible();
        await gaveta.evaluate(d => Promise.all(d.getAnimations().map(a => a.finished)));
        const caixa = (await gaveta.boundingBox())!;
        expect(caixa.x).toBe(0);
        expect(caixa.height).toBeGreaterThanOrEqual(843);
        await page.mouse.click(385, 400);
        await expect(page.locator('#gaveta')).not.toHaveAttribute('open');
    });

});

test('animação infinita no toast não segura a saída', async ({ page }) => {
    await page.addStyleTag({ content: '@keyframes pulso { to { opacity: 0.8; } } .am-toast { animation: pulso 1s infinite; }' });
    const fechou = await page.evaluate(async () => {
        const toast = (window as unknown as { amToast: { send: (t: string, m: null, s: string, d: number) => Promise<void> } }).amToast;
        const inicio = performance.now();
        await toast.send('Pulsa', null, 'success', 100);
        return performance.now() - inicio;
    });
    expect(fechou).toBeLessThan(500);
    await expect(page.locator('.am-toast')).toHaveCount(0);
});

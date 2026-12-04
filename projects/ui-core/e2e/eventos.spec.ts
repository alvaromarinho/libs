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

const PALETA = ['#0d6efd', '#6610f2', '#6f42c1', '#d63384', '#dc3545', '#fd7e14', '#ffc107', '#198754', '#20c997', '#0dcaf0'];

for (const tema of ['light', 'dark'] as const) {
    test(`barra do evento mantém 3:1 com o fundo do evento e o de fora (${tema})`, async ({ page }) => {
        await page.evaluate(valor => {
            document.documentElement.setAttribute('data-bs-theme', valor);
            document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')!.content = valor;
        }, tema);
        const evento = page.locator('.am-events-list .am-event').first();
        const medir = () => evento.evaluate(element => {
            const contexto = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
            const luminancia = (...camadas: string[]) => {
                contexto.clearRect(0, 0, 1, 1);
                for (const camada of ['#fff', ...camadas]) {
                    contexto.fillStyle = camada;
                    contexto.fillRect(0, 0, 1, 1);
                }
                const [r, g, b] = [...contexto.getImageData(0, 0, 1, 1).data].slice(0, 3).map(valor => {
                    const canal = valor / 255;
                    return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
                });
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const fundos = (no: Element | null): string[] => no ? [...fundos(no.parentElement), getComputedStyle(no).backgroundColor] : [];
            const barra = luminancia(...fundos(element), getComputedStyle(element).borderInlineStartColor);
            const razao = (outra: number) => (Math.max(barra, outra) + 0.05) / (Math.min(barra, outra) + 0.05);
            return Math.min(razao(luminancia(...fundos(element))), razao(luminancia(...fundos(element.parentElement))));
        });
        for (const cor of PALETA) {
            await evento.evaluate((element, valor) => (element as HTMLElement).style.setProperty('--am-event-color', valor), cor);
            await page.mouse.move(0, 0);
            expect.soft(await medir(), `${cor} em repouso`).toBeGreaterThanOrEqual(3);
            await evento.hover();
            expect.soft(await medir(), `${cor} no hover`).toBeGreaterThanOrEqual(3);
            await page.mouse.down();
            expect.soft(await medir(), `${cor} pressionado`).toBeGreaterThanOrEqual(3);
            await page.mouse.move(0, 0);
            await page.mouse.up();
        }
    });
}

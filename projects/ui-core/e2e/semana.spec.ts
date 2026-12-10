import { type Page, expect, test } from '@playwright/test';

const PAGINA = '/projects/ui-core/e2e/semana.html';

function celula(page: Page, dia: string, minuto: number) {
    return page.locator(`[data-am-day="${dia}"][data-am-minute="${minuto}"]`);
}

function focado(page: Page): Promise<string | null> {
    return page.evaluate(() => {
        const e = document.activeElement as HTMLElement | null;
        return e?.dataset['amDay'] ? `${e.dataset['amDay']} ${e.dataset['amMinute']}` : null;
    });
}

test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(PAGINA);
});

test.describe('grade de semana', () => {

    test('árvore de acessibilidade: grade com cabeçalhos de dia, linha de dia todo e uma célula por horário', async ({ page }) => {
        const grade = page.getByRole('grid', { name: '29 de nov. – 5 de dez. de 2026' });
        await expect(grade.getByRole('columnheader', { name: 'quarta-feira, 2 de dezembro de 2026' })).toHaveAttribute('aria-current', 'date');
        await expect(grade.getByRole('gridcell', { name: 'quarta-feira, 2 de dezembro de 2026, 09:00' })).toBeVisible();
        await expect(grade.getByRole('rowheader', { name: 'Dia todo' })).toBeVisible();
        await expect(page.locator('.am-week-slot')).toHaveCount(12);
    });

    test('o nome de cada evento contém o texto visível, para o controle por voz', async ({ page }) => {
        const faltando = await page.locator('.am-week-event').evaluateAll(botoes => {
            const letras = (texto: string) => texto.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
            return botoes.filter(b => !letras(b.getAttribute('aria-label')!).includes(letras(b.textContent!))).map(b => b.textContent);
        });
        expect(faltando).toEqual([]);
        await expect(page.locator('.am-week-event .am-event-time').first()).toBeVisible();
    });

    test('uma parada de Tab: Tab entra no horário ativo e setas movem sem sair da grade', async ({ page }) => {
        await celula(page, '2026-12-02', 420).focus();
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('ArrowRight');
        expect(await focado(page)).toBe('2026-12-03 450');
        await page.keyboard.press('End');
        expect(await focado(page)).toBe('2026-12-05 450');
        await page.keyboard.press('Home');
        expect(await focado(page)).toBe('2026-11-29 450');
        await expect(page.locator('.am-week-cell[tabindex="0"]')).toHaveCount(1);
    });

    test('PageDown muda a semana, avisa o intervalo e mantém o foco na grade', async ({ page }) => {
        await celula(page, '2026-12-02', 420).focus();
        await page.keyboard.press('PageDown');
        await expect(page.locator('#intervalo')).toHaveText('2026-12-06 a 2026-12-12');
        expect(await focado(page)).toBe('2026-12-09 420');
    });

    test('Enter num horário livre avisa dia e hora; na pausa não avisa nada', async ({ page }) => {
        await celula(page, '2026-12-04', 480).focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#livre')).toHaveText('2026-12-04 08:00');
        await celula(page, '2026-12-04', 720).focus();
        await expect(celula(page, '2026-12-04', 720)).toHaveAttribute('aria-disabled', 'true');
        await page.keyboard.press('Enter');
        await expect(page.locator('#livre')).toHaveText('2026-12-04 08:00');
    });

    test('evento é botão: clique e Enter avisam o evento, sem avisar horário livre', async ({ page }) => {
        const evento = page.getByRole('button', { name: 'Consulta, 09:00 – 10:30' });
        await evento.click();
        await expect(page.locator('#evento')).toHaveText('Consulta');
        await expect(page.locator('#livre')).toHaveText('');
        await page.getByRole('button', { name: /Exame/ }).focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#evento')).toHaveText('Exame');
    });

    test('eventos sobrepostos ficam lado a lado, sem cobrir um ao outro', async ({ page }) => {
        const caixas = await Promise.all(['Consulta', 'Retorno', 'Exame'].map(async nome => (await page.getByRole('button', { name: new RegExp(nome) }).boundingBox())!));
        for (let i = 0; i < caixas.length; i++) {
            for (let j = i + 1; j < caixas.length; j++) {
                const dentro = caixas[i].x < caixas[j].x + caixas[j].width - 1 && caixas[j].x < caixas[i].x + caixas[i].width - 1;
                expect(dentro, `${i} e ${j} se cruzam na horizontal`).toBe(false);
            }
        }
    });

    test('a altura do evento segue a duração: 1 h 30 min com linhas de 2 rem', async ({ page }) => {
        const caixa = await page.getByRole('button', { name: 'Consulta, 09:00 – 10:30' }).boundingBox();
        const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
        expect(Math.abs(caixa!.height - 3 * 2 * rem)).toBeLessThan(2);
    });

    test('evento na pausa continua visível, e o dia todo fica na linha própria', async ({ page }) => {
        await expect(page.getByRole('button', { name: /Almoço de trabalho/ })).toBeVisible();
        await expect(page.locator('.am-week-allday-cell .am-event')).toHaveCount(3);
    });

    test('carregando troca a grade por um aviso no fluxo e a grade volta', async ({ page }) => {
        await page.getByRole('button', { name: 'Carregar' }).click();
        const aviso = page.locator('.am-week-loading');
        await expect(aviso).toHaveText('Carregando…');
        await expect(aviso).toHaveAttribute('role', 'status');
        await expect(page.locator('.am-week-scroll')).toBeHidden();
        await page.getByRole('button', { name: 'Carregar' }).click();
        await expect(page.locator('.am-week-scroll')).toBeVisible();
        await expect(aviso).toBeHidden();
    });

    test('botão Dia mostra só uma coluna e Próximo anda um dia', async ({ page }) => {
        await page.getByRole('button', { name: 'Dia', exact: true }).click();
        await expect(page.locator('.am-week-day')).toHaveCount(1);
        await page.getByRole('button', { name: 'Próxima semana' }).click();
        await expect(page.locator('#intervalo')).toHaveText('2026-12-03 a 2026-12-03');
    });

    test('largura de celular: a página não ganha rolagem horizontal, a grade rola dentro de si', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 800 });
        const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(sobra).toBe(0);
        const rola = await page.evaluate(() => {
            const e = document.querySelector('.am-week-scroll') as HTMLElement;
            return e.scrollWidth > e.clientWidth;
        });
        expect(rola).toBe(true);
    });

    test('o cabeçalho dos dias fica no topo quando os horários rolam', async ({ page }) => {
        await page.locator('.am-week-scroll').evaluate(e => {
            e.style.maxBlockSize = '12rem';
            e.scrollTop = 200;
        });
        const topo = await page.locator('.am-week-scroll').boundingBox();
        const cabeca = await page.locator('.am-week-head').boundingBox();
        expect(Math.abs(cabeca!.y - topo!.y)).toBeLessThan(3);
    });
});

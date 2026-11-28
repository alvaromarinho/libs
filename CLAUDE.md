# libs

## Projeto

- Nome: libs
- Responsável: Alvaro Marinho
- Stack: angular 22, bootstrap 5
- Situação: produção

> Workspace das libs publicadas no npm. As `ng-bs-*` e `ng-*` (Angular + Bootstrap) estão congeladas: só correção de bug e segurança. O sucessor é o `@alvaromarinho/ui-*` em `projects/ui-core` (TS puro + `ui-core.css`) e `projects/ui-bootstrap` (pele só CSS).

## `@alvaromarinho/ui-*`

- Sem framework e sem dependência; uma entrada por peça (`@alvaromarinho/ui-core/toast`, `/dialog`, ...).
- Nativo primeiro: `<dialog>`, popover, `<details>`. Estrutura no `ui-core.css` com tokens `--am-*` e especificidade de uma classe (a do componente; estado e filhos em `:where()`), para vencer o reboot do Bootstrap e perder para o CSS do projeto; cor e raio na pele. Código, comentários e README do pacote em inglês.
- Testes: `npm test` (Vitest, jsdom) e `npm run e2e` (Playwright, Chromium e WebKit, página `projects/ui-core/e2e/pagina.html`) dentro de `projects/ui-core`.
- Nada publicado no npm sem OK; consumo por tarball do `npm pack`.

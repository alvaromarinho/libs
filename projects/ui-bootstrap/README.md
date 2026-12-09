# @alvaromarinho/ui-bootstrap

Bootstrap 5.3 skin for [`@alvaromarinho/ui-core`](https://www.npmjs.com/package/@alvaromarinho/ui-core). CSS only: it maps the `--am-*` tokens to Bootstrap variables (`--bs-body-bg`, `--bs-border-radius`, `--bs-box-shadow`, theme colors), so dialogs, menus and toasts follow the project's Bootstrap theme, including `data-bs-theme="dark"`.

```bash
npm install @alvaromarinho/ui-core @alvaromarinho/ui-bootstrap bootstrap
```

```css
@import 'bootstrap/dist/css/bootstrap.css';
@import '@alvaromarinho/ui-core/ui-core.css';
@import '@alvaromarinho/ui-bootstrap/ui-bootstrap.css';
```

Toasts use the same colors as `.text-bg-{style}`. With `data-bs-theme="dark"`, dialog, menu, toast and the combobox list sit on `--bs-tertiary-bg`, a step lighter than the page: in dark mode the shadow barely shows. Nothing structural lives here: layout and behavior come from `ui-core.css`.

Besides the tokens, it adjusts:

| Piece | What the skin does |
|---|---|
| Menu | `.dropdown-item`, `.dropdown-divider` and `.dropdown-header` work inside `.am-menu` |
| Dialog | The `.btn-close` of dialog, sheet and drawer shows its focus ring only for the keyboard (`:focus-visible`), not on every open by mouse or touch |
| Table | Card mode without the row borders of `.table` |
| Pagination | `<nav class="am-pagination">` around Bootstrap's `.pagination` |
| Combobox | The wrapper looks like `.form-control` |

Dark theme and the options of each piece are documented in `ui-core`.

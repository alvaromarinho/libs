# @alvaromarinho/ui-bootstrap

Bootstrap 5.3 skin for [`@alvaromarinho/ui-core`](../ui-core). CSS only: it maps the `--am-*` tokens to Bootstrap variables (`--bs-body-bg`, `--bs-border-radius`, `--bs-box-shadow`, theme colors), so dialogs, menus and toasts follow the project's Bootstrap theme, including `data-bs-theme="dark"`.

```css
@import 'bootstrap/dist/css/bootstrap.css';
@import '@alvaromarinho/ui-core/ui-core.css';
@import '@alvaromarinho/ui-bootstrap/ui-bootstrap.css';
```

Toasts use the same colors as `.text-bg-{style}`. With `data-bs-theme="dark"`, dialog, menu, toast and the combobox list sit on `--bs-tertiary-bg`, a step lighter than the page: in dark mode the shadow barely shows. Nothing structural lives here: layout and behavior come from `ui-core.css`.

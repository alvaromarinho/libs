# @alvaromarinho/ui-core

Framework-free helpers on top of native HTML (`<dialog>`, popover, `<details>`), plus a neutral stylesheet. No dependencies. Each piece has its own entry point, so a project only ships what it imports.

| Entry | What it gives |
|---|---|
| `@alvaromarinho/ui-core/toast` | `toast.send`, `dismiss`, `dismissAll`, `configureToast`, `toastDuration` |
| `@alvaromarinho/ui-core/dialog` | `lightDismiss`, `lockScroll` |
| `@alvaromarinho/ui-core/table` | `createTable` |
| `@alvaromarinho/ui-core/pagination` | `pages`, `pageCount`, `pageRange` |
| `@alvaromarinho/ui-core/calendar-grid` | `createCalendarGrid` and date-string helpers |
| `@alvaromarinho/ui-core/ui-core.css` | Structure for dialog, drawer, sheet, menu, toggletip, `<details>`, toast, table, pagination and calendar grid |

Skin: `@alvaromarinho/ui-bootstrap` maps the `--am-*` tokens to Bootstrap variables. Without a skin, the pieces use neutral system colors.

Support: browsers with Baseline Widely features; iOS 17.0 and later. Newer features (`@starting-style`, anchor positioning) are progressive: without them, the function stays the same.

## Toast

```ts
import { toast } from '@alvaromarinho/ui-core/toast';

toast.send('Salvo', 'Planta cadastrada.', 'success');
const closed = toast.send('Falhou', 'Tente de novo.', 'danger');
toast.dismiss(closed);
await closed; // resolves when the toast closes
```

- `send(title, message = null, style = 'primary', duration?)`. Styles: `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `light`, `dark`.
- Duration by style: `warning` 7 s, `danger` 10 s, the rest 4 s. `Infinity` keeps it open.
- Title and message are text (`textContent`), never markup.
- `danger` is `role="alert"`; the rest `role="status"`.
- Pauses while the pointer is over it or the focus is inside it.
- Up to 5 visible at once (`configureToast({ max })`); the rest wait in a queue.
- The region (`<section class="am-toast-region" aria-label="Notifications" popover="manual">`) is created on the first `send`. Labels (default `Notifications` and `Close`): `configureToast({ regionLabel: 'Notificações', closeLabel: 'Fechar' })`.
- An unknown style falls back to `primary`. Raising `max` shows queued toasts at once.
- Only exit transitions are awaited (up to 500 ms): an infinite animation on a toast does not hold the queue.
- **In front of modals:** while a modal `<dialog>` is open, the region moves into the top one (outside it, the page is inert and the toast could not be clicked) and moves back when it closes. The dialog needs nothing for this. Do not give a dialog a permanent `transform`, `filter` or `contain`: it would become the containing block of the fixed region.

## Dialog

Each screen owns its `<dialog>` and calls `showModal()`. The helpers add what the browser does not do everywhere.

```ts
import { lightDismiss, lockScroll } from '@alvaromarinho/ui-core/dialog';

const off = lightDismiss(dialog); // once, after the dialog exists
dialog.showModal();
const release = lockScroll(dialog); // on every open
// on destroy: off(); release();
```

- `lightDismiss(dialog)`: closes when a press starts and ends outside the box (the backdrop). Fallback for `closedby="any"`. Fires `cancel` first (`requestClose()` where available), so `preventDefault()` there keeps it open. Returns the function that removes the listeners.
- `lockScroll(dialog)`: locks the page scroll until the dialog closes, keeping the scrollbar width. Nested dialogs share the lock. Calling it again for the same dialog returns the same release function; a `close` that arrives after a reopen in the same task is ignored. A dialog removed from the page while open fires no `close`: call the returned function on destroy.

## Table

```ts
import { createTable } from '@alvaromarinho/ui-core/table';

const table = createTable(tableElement, {
    columns: [
        { label: 'Name', field: 'name', sortable: true },
        { label: 'Water', field: 'water', align: 'end', format: v => `${v} days` },
        { label: '', render: row => editButton(row), click: row => edit(row) },
    ],
    labels: { empty: 'No plants', loading: 'Loading…' },
    onSort: sort => load(sort), // the table never reorders rows
});
table.update({ loading: true });
table.update({ rows, loading: false, sort });
table.destroy();
```

```html
<div class="am-table-wrap am-table-cards">
    <table class="table"><caption>Plants</caption></table>
</div>
```

- Column: `label`, `field`, `format(value, row) → string`, `render(row) → Node | string | null`, `sortable` (needs `field`), `align` (`start`, `center`, `end`), `width` (on the `th`), `classes` (on the `th` and every `td`), `click(row, event)`.
- Content is text: a string from `format` or `render` never becomes markup. Build buttons, links and badges as elements in `render`. Empty values show `labels.missing` (`—`).
- `click` fires only when the click comes from a `button` or `a` inside the cell, so the keyboard works without extra code.
- Sorting: a sortable header is a `<button>` in the `th`; clicks cycle ascending, descending, none, set `aria-sort` on that `th` and call `onSort({ field, direction } | null)`. `update({ sort })` sets it from outside without rebuilding the header, so focus stays on the button.
- `update({ rows?, loading?, sort? })`: rows are replaced; while `loading`, the table gets `aria-busy="true"` and the current rows fade (their nodes stay, so focus and input state survive). With no rows, one cell spanning all columns shows `labels.empty` or `labels.loading`. New rows keep keyboard focus: the control with the same name in the same row and column gets it back, or the table itself when that row is gone.
- Only its own `thead` and `tbody` are created (after `caption` and `colgroup`); a `tfoot` or another `tbody` of the project stays. `destroy()` removes them.
- Card mode (opt-in): `.am-table-cards` on the `.am-table-wrap` turns each row into a card below 36rem of the **wrapper** width, with the column label before each value (from `data-label`, kept out of the accessible name). The wrapper is required: size containment does not apply to table boxes. The table, its header cells and cells stay in the accessibility tree (Chromium and WebKit). Sorting is not offered in card mode.

## Pagination

```ts
import { pageCount, pageRange, pages } from '@alvaromarinho/ui-core/pagination';

pages(10, 20);          // [1, '…', 8, 9, 10, 11, 12, '…', 20]
pageCount(25, 10);      // 3
pageRange(3, 10, 25);   // { start: 21, end: 25 }, for "Showing 21–25 of 25"
```

- `pages(current, total, span = 5)`: the first, the last and `span` pages around the current one; a gap that would hide a single page shows the page.
- The markup is the project's: `<nav class="am-pagination" aria-label="…">` with buttons or links, `aria-current="page"` on the current one, `disabled` on previous or next at the edges and `aria-label` on icon-only buttons. The stylesheet gives every control a 24 px target (44 px with a coarse pointer).

## Calendar grid

```ts
import { createCalendarGrid } from '@alvaromarinho/ui-core/calendar-grid';

const grid = createCalendarGrid(element, {
    value: '2026-11-10',
    min: '2026-01-01',
    locale: 'pt-BR',
    labels: { previous: 'Mês anterior', next: 'Próximo mês' },
    onSelect: date => save(date),       // '2026-11-12'
    onMonthChange: month => load(month), // '2026-12'
});
grid.update({ value: '2026-12-01', max: '2026-12-31' });
grid.focus();
grid.destroy();
```

- Dates are `YYYY-MM-DD` strings in and out; no `Date` in local time on the way, so there is no time zone shift. `today` defaults to the device's date.
- ARIA grid pattern: one day in the tab order; arrows move a day or a week, Home/End go to the start and end of the week, PageUp/PageDown change the month (with Shift, the year), Enter or Space selects. The left and right arrows swap in RTL.
- Today has `aria-current="date"`, the selected day `aria-selected="true"`, days of the months around it `data-am-outside`, and days outside `min`/`max` `aria-disabled="true"` (they keep the focus but do not select). The month buttons use `aria-disabled` at the bounds too, so the focus never drops.
- The first day of the week comes from the locale (`Intl.Locale` week info, else CLDR data for the region); `firstDay` (1 = Monday … 7 = Sunday) overrides it.
- `renderDay(date)` adds content after the day number (`Node`, or a string as text).
- Pure helpers for the same strings: `isDate`, `today`, `addDays`, `addMonths` (31/01 + 1 month = last day of February), `weekday`, `firstDayOfWeek`, `monthWeeks`, `moveDate`, `clampDate`.

## CSS

```css
@import '@alvaromarinho/ui-core/ui-core.css';
```

| Class | Use |
|---|---|
| `.am-dialog` (`-header`, `-title`, `-body`, `-footer`) | Centered modal |
| `.am-drawer` (`data-am-side="start\|end"`) | Side drawer, full height, safe areas |
| `.am-sheet` | Bottom sheet |
| `.am-menu`, `.am-tip` | Popover menu and toggletip anchored to the invoker (`popovertarget`); centered without anchor positioning |
| `details.am-details` | Rotating arrow on the `summary` |
| `.am-table-wrap` (`.am-table-cards`) | Container for `createTable`, horizontal scroll, optional card mode |
| `nav.am-pagination` | Targets and current page for pagination |
| `.am-calendar` | Month grid built by `createCalendarGrid`: 36 px days (44 px with a coarse pointer), today, selected, outside and disabled states |

Drawer next to a fixed column on wider screens: render the content twice (a `<nav>` column shown from the breakpoint and the `.am-drawer` for small screens; in Angular, one `ng-template` used in both). A closed `<dialog>` shown as a column keeps the `dialog` role in the accessibility tree, so the library does not offer that.

Selectors weigh one class (the component's); states and children sit in `:where()`. They beat the element rules of a CSS reset (Bootstrap's reboot) and lose to any project rule with a class loaded later. Tokens (all optional): `--am-bg`, `--am-fg`, `--am-border-color`, `--am-border-width`, `--am-radius`, `--am-radius-lg`, `--am-shadow`, `--am-shadow-lg`, `--am-space`, `--am-dialog-width`, `--am-drawer-width`, `--am-menu-gap`, `--am-toast-width`, `--am-toast-z`, `--am-toast-bg`, `--am-toast-fg`, `--am-toast-border`, `--am-toast-icon-color`, `--am-primary`, `--am-success`, `--am-danger`, `--am-warning`, `--am-info`, `--am-primary-fg`, `--am-muted`, `--am-hover`, `--am-focus`.

## Credits

Toast icons: paths from [Bootstrap Icons](https://icons.getbootstrap.com) 1.13, MIT license.

# @alvaromarinho/ui-core

Framework-free helpers on top of native HTML (`<dialog>`, popover, `<details>`), plus a neutral stylesheet. No dependencies. Each piece has its own entry point, so a project only ships what it imports.

| Entry | What it gives |
|---|---|
| `@alvaromarinho/ui-core/toast` | `toast.send`, `dismiss`, `dismissAll`, `configureToast`, `toastDuration` |
| `@alvaromarinho/ui-core/dialog` | `lightDismiss`, `lockScroll`, `followViewport`, `swipeToClose` |
| `@alvaromarinho/ui-core/table` | `createTable` |
| `@alvaromarinho/ui-core/pagination` | `pages`, `pageCount`, `pageRange` |
| `@alvaromarinho/ui-core/calendar-grid` | `createCalendarGrid` and date-string helpers |
| `@alvaromarinho/ui-core/calendar` | `createCalendar`: month grid with events |
| `@alvaromarinho/ui-core/week-grid` | `createWeekGrid`: week or day grid with events by hour |
| `@alvaromarinho/ui-core/date-picker` | `createDatePicker`, `parseValue`, `formatValue`, `isValue` |
| `@alvaromarinho/ui-core/input-mask` | `createMask`, `createNumberInput`, `formatMask`, `unmask`, `isMaskComplete`, `formatNumber` |
| `@alvaromarinho/ui-core/combobox` | `createCombobox`, `includesText` |
| `@alvaromarinho/ui-core/ui-core.css` | Structure for dialog, drawer, sheet, menu, toggletip, `<details>`, toast, table, pagination, calendar grid, calendar with events, date picker and combobox |
| `@alvaromarinho/ui-core/base.css` | Optional: a small reset and a neutral look for plain HTML (text, buttons, fields, field errors, table, toast tints), in the layer `ui-core-base`. Not for use next to Bootstrap |

Skin: `@alvaromarinho/ui-bootstrap` maps the `--am-*` tokens to Bootstrap variables. Without a skin, the pieces use neutral system colors.

Support: browsers with Baseline Widely features; iOS 17.0 and later. Newer features (`@starting-style`, anchor positioning) are progressive: without them, the function stays the same.

## Toast

```ts
import { toast } from '@alvaromarinho/ui-core/toast';

toast.send('Salvo', 'Cliente cadastrado.', 'success');
const closed = toast.send('Falhou', 'Tente de novo.', 'danger');
toast.dismiss(closed);
await closed; // resolves when the toast closes
```

- `send(title, message = null, style = 'primary', options?)`. `options` is the duration in ms or `{ duration?, action? }`. Styles: `primary`, `secondary`, `success`, `danger`, `warning`, `info`, `light`, `dark`.
- Duration by style: `warning` 7 s, `danger` 10 s, the rest 4 s. `Infinity` keeps it open (no progress bar).
- A progress bar at the bottom counts the time down and pauses with the timer (`.am-toast-progress`; color: `--am-toast-progress`, default the text color).
- `action: { label, onClick }` adds a button before the close one (`.am-toast-action`): it runs `onClick` once and closes the toast, even if it throws. With an action the default duration is at least 10 s. Keep another way to do the same thing on the page: the toast goes away.
- Title, message and action label are text (`textContent`), never markup.
- `danger` is `role="alert"`; the rest `role="status"`.
- Pauses while the pointer is over it, the focus is inside it or the tab is hidden.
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

- `lightDismiss(dialog)`: closes when a press starts and ends outside the box (the backdrop). Fallback for `closedby="any"`. Fires `cancel` first (`requestClose()` where available), so `preventDefault()` there keeps it open. The listeners sit on the window: in an installed iOS app a tap on the backdrop only reaches the dialog's own listeners when something above it listens too. Returns the function that removes the listeners.
- A dialog taller than the viewport keeps `.am-dialog-header` and `.am-dialog-footer` in place and scrolls only `.am-dialog-body`, also with a `<form method="dialog">` around the three parts. Without `.am-dialog-body` the whole dialog scrolls.
- Chrome's close watcher closes a dialog on a second Esc with no interaction in between, without firing `cancel`: a guard against unsaved changes must also offer an explicit discard button.
- `lockScroll(dialog)`: locks the page scroll until the dialog closes, keeping the scrollbar width. Nested dialogs share the lock. Calling it again for the same dialog returns the same release function; a `close` that arrives after a reopen in the same task is ignored. A dialog removed from the page while open fires no `close`: call the returned function on destroy.

- `followViewport()`: while the phone keyboard is up, writes `--am-visible-height`, `--am-viewport-top` and `--am-keyboard-inset` on the root, and dialogs, sheets and panels stay above it. `lockScroll` already calls it. Returns the release function.
- `swipeToClose(panel, handle, close)`: dragging the handle (touch or pen) moves the panel and calls `close` past 80px. A sheet is dragged down by its handle (`.am-dialog-header` works); a `.am-drawer` is dragged towards its side, so pass the drawer as `panel` and `handle`. The handle gets `data-am-swipe-handle` while active, and on touch a sheet's handle shows a grabber bar.
- `data-am-hide-on-swipe` on a close button inside an active handle hides it from sight on touch, also while focused (screen readers still reach it; a keyboard closes with Esc). Do not use it where a stray drag would lose typed data.

## Table

```ts
import { createTable } from '@alvaromarinho/ui-core/table';

const table = createTable(tableElement, {
    columns: [
        { label: 'Name', field: 'name', sortable: true },
        { label: 'Due', field: 'term', align: 'end', format: v => `${v} days` },
        { label: '', render: row => editButton(row), click: row => edit(row) },
    ],
    labels: { empty: 'No customers', loading: 'Loading…' },
    onSort: sort => load(sort), // the table never reorders rows
});
table.update({ loading: true });
table.update({ rows, loading: false, sort });
table.destroy();
```

```html
<div class="am-table-wrap am-table-cards">
    <table class="table"><caption>Customers</caption></table>
</div>
```

- Column: `label`, `field`, `format(value, row) → string`, `render(row) → Node | string | null`, `sortable` (needs `field`), `align` (`start`, `center`, `end`), `width` (on the `th`), `classes` (on the `th` and every `td`), `click(row, event)`.
- Content is text: a string from `format` or `render` never becomes markup. Build buttons, links and badges as elements in `render`. Empty values show `labels.missing` (`—`).
- `click` fires only when the click comes from a `button` or `a` inside the cell, so the keyboard works without extra code.
- Sorting: a sortable header is a `<button>` in the `th`; clicks cycle ascending, descending, none, set `aria-sort` on that `th` and call `onSort({ field, direction } | null)`. `update({ sort })` sets it from outside without rebuilding the header, so focus stays on the button.
- `update({ rows?, loading?, sort? })`: rows are replaced; while `loading`, the table gets `aria-busy="true"` and the current rows fade (their nodes stay, so focus and input state survive). With no rows, one cell spanning all columns shows `labels.empty` or `labels.loading` (the loading label, marked `data-am-loading`, fades in after 300 ms so a fast response does not flash it). `labels.empty` can be a function that returns a node, to say why the list is empty and offer the action (create the first, clear the filter). New rows keep keyboard focus: the control with the same name in the same row and column gets it back, or the table itself when that row is gone.
- Only its own `thead` and `tbody` are created (after `caption` and `colgroup`); a `tfoot` or another `tbody` of the project stays. `destroy()` removes them.
- Card mode (opt-in): `.am-table-cards` on the `.am-table-wrap` turns each row into a card below 36rem of the **wrapper** width, with the column label before each value (from `data-label`, kept out of the accessible name). The wrapper is required: size containment does not apply to table boxes. The table, its header cells and cells stay in the accessibility tree (Chromium and WebKit). Without `sortControl`, sorting is not offered in card mode.

- `sortControl: true` (default false): in card mode the header is hidden, so a "Sort by" button with a menu takes its place on narrow wrappers. Label: `labels.sortBy`.

## Pagination

```ts
import { pageCount, pageRange, pages } from '@alvaromarinho/ui-core/pagination';

pages(10, 20);          // [1, '…', 8, 9, 10, 11, 12, '…', 20]
pageCount(25, 10);      // 3
pageRange(3, 10, 25);   // { start: 21, end: 25 }, for "Showing 21–25 of 25"
```

- `pages(current, total, span = 5)`: the first, the last and `span` pages around the current one; a gap that would hide a single page shows the page.
- The markup is the project's: `<nav class="am-pagination" aria-label="…">` with buttons or links, `aria-current="page"` on the current one, `disabled` on previous or next at the edges and `aria-label` on icon-only buttons. The stylesheet gives every control a 24 px target (44 px with a coarse pointer).

Compact mode (CSS only): mark the number and ellipsis items with `am-pagination-page`, leave the arrows unmarked and add one `am-pagination-status` item ("3 of 12") before the next arrow. Below 36rem the numbers give way to it.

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
- ARIA grid pattern: one day in the tab order; arrows move a day or a week, Home/End go to the start and end of the week, PageUp/PageDown change the month (with Shift, the year), Enter or Space selects. The left and right arrows swap in RTL, read from the `dir` attribute (`:dir(rtl)`), not from `direction` set only in CSS.
- Today has `aria-current="date"`, the selected day `aria-selected="true"`, days of the months around it `data-am-outside`, and days outside `min`/`max` `aria-disabled="true"` (they keep the focus but do not select). The month buttons use `aria-disabled` at the bounds too, so the focus never drops.
- A new month slides in from its side (next from the inline end, previous from the start) with the Web Animations API; nothing moves with `prefers-reduced-motion: reduce`.
- The first day of the week comes from the locale (`Intl.Locale` week info, else CLDR data for the region); `firstDay` (1 = Monday … 7 = Sunday) overrides it.
- `renderDay(date)` adds content after the day number (`Node`, or a string as text). In the plain grid it sits on the bottom edge of the cell, out of the flow, so the number never moves: use small marks (a dot, a letter). In the calendar with events the cell grows for it; `describeDay(date)` adds text to the day's accessible name, which hides that content.
- Pure helpers for the same strings: `isDate`, `today`, `addDays`, `addMonths` (31/01 + 1 month = last day of February), `weekday`, `firstDayOfWeek`, `monthWeeks`, `moveDate`, `clampDate`, `resolveLocale`, `toUtcDate` (a `Date` at 00:00 UTC, for `Intl.DateTimeFormat` with `timeZone: 'UTC'`) and `isRtl(element)`.

The title is a button: it opens the months of the year, and the title there opens the years (labels `previousYear` and `nextYear`; arrows of the years: `previousYears` and `nextYears`). On touch, a horizontal swipe changes the month.

## Calendar with events

```html
<div id="agenda"></div>
```

```ts
import { createCalendar } from '@alvaromarinho/ui-core/calendar';

const calendar = createCalendar<Visit>(document.querySelector('#agenda'), {
    locale: 'pt-BR',
    labels: { previous: 'Mês anterior', next: 'Próximo mês', count: n => (n === 1 ? '1 evento' : `${n} eventos`), empty: 'Nenhum evento', allDay: 'Dia todo' },
    onMonthChange: ({ first, last }) => load(first, last),
    onEventClick: visit => openVisit(visit),   // the object given in events
});
load(calendar.range().first, calendar.range().last);

function load(first: string, last: string): void {
    api.visits(first, last).subscribe(events => calendar.update({ events }));
}
```

- Event: `{ start, end?, title, color?, description? }` plus any field of yours (`createCalendar<T>`). `start`/`end` are `YYYY-MM-DD` (all day) or `YYYY-MM-DDTHH:mm`, read as written, with no time zone; an event shows on every day from `start` to `end`.
- The cells only show the events: titles up to `maxPerDay` (default 3) and `+N`, or one dot per event when the container is narrower than 36rem. Nothing in a cell takes the focus, so the grid keeps one tab stop and its keyboard (see the month grid); the count goes in the day's accessible name (`labels.count`).
- The selected day (`value`, default today) is listed below the grid as buttons with time, title and description; `onEventClick` gets the event. No tooltip: the list works on touch and with a screen reader.
- `onMonthChange({ month, first, last })` gives the days on screen, with those of the months around it, to fetch the events; `range()` gives them for the first fetch. `update({ events, value, month, today })` redraws and keeps the focus.
- The color goes in `--am-event-color`; the side bar and the dot mix it with the text color (60%) to keep contrast in light and dark. Titles are text.

## Week or day grid

```html
<div id="agenda"></div>
```

```ts
import { createWeekGrid } from '@alvaromarinho/ui-core/week-grid';

const legend = document.createElement('div');   // optional: anything you want in the toolbar
const week = createWeekGrid<Visit>(document.querySelector('#agenda'), {
    locale: 'pt-BR',
    view: 'week',                               // 'day' for a single column
    startHour: '07:00', endHour: '13:00', slotMinutes: 30,
    breakHours: [{ start: '12:00', end: '13:00' }],
    header: legend,
    labels: { previous: 'Semana anterior', next: 'Próxima semana', today: 'Hoje', allDay: 'Dia todo', loading: 'Carregando…', time: 'Hora' },
    onRangeChange: ({ start, end }) => load(start, end),
    onEventClick: visit => openVisit(visit),    // the object given in events
    onSlotClick: ({ day, time }) => create(day, time),   // '2026-12-02', '09:30'
});
load(week.range().start, week.range().end);

function load(start: string, end: string): void {
    week.update({ loading: true });
    api.visits(start, end).subscribe(events => week.update({ events, loading: false }));
}
```

- Same event as the month grid (`{ start, end?, title, color?, description? }`): `YYYY-MM-DDTHH:mm` for a timed event, a date alone for an all-day one, read as written with no time zone. There is no `id` and no color required.
- Rows go from `startHour` to `endHour` (`24:00` is allowed) in `slotMinutes` steps (it divides 1440). An hour that is not on a slot, a start after the end, a `slotMinutes` that does not divide the day or a break that is not on a slot falls back to the default (a bad break is ignored, the others stay) and goes to `console.warn`, once.
- A timed event sits in the row it starts, with its height by duration; with no `end` (or an end not after the start) it takes one row. Events that overlap go side by side, in the same columns on every render whatever the order of `events`. An event cut by the visible hours is cut on screen. A multi-day event takes the rest of its first day, the last day up to its end time, and the days between go to the all-day row; a date alone as `end` takes that whole last day.
- `breakHours` ranges are grey (hatched), `aria-disabled`, and `onSlotClick` is not called there; they still take the focus. An event inside a break still shows.
- One tab stop for the grid: arrows move over the slots, Home/End go to the first and last day, PageUp/PageDown change the range, Enter or Space picks a free slot. Each event is a button of its own (an event's Enter is not a slot click). The names of the day columns and the all-day row stay on top while the rows scroll; the height comes from `--am-week-max-height` (default 36rem).
- `onRangeChange({ start, end })` runs on the buttons, PageUp/PageDown and when `update({ start })` or `update({ view })` change the days on screen; not on creation (use `range()`) and not when the range stays the same. A change of `view` keeps today if it was on screen, else the first day. `update({ start })` accepts any day of the range, so a host that keeps `start` in a signal needs no ref.
- `loading` puts a `role="status"` line in place of the grid (`aria-busy` on the container), in the flow of the page.
- The week starts on the locale's first day (`firstDay`, 1 = Monday … 7 = Sunday, overrides it). The Angular `ng-bs-calendar` always starts on Sunday: that is on purpose here. On a phone the caller picks `view: 'day'`; a week narrower than its seven columns need (about 46rem) scrolls sideways inside the grid, never the page.
- `header` is a node placed before the title (a legend, a view switch). The color goes in `--am-event-color`; the side bar and the dot mix it with the text color (60%) to keep contrast in light and dark. Titles are text.

On touch, an event shorter than 44px grows into the free time below it, never over the next event.

## Date picker

```html
<label for="start">Start</label>
<div class="input-group">
    <input id="start" class="form-control" autocomplete="off" inputmode="numeric" placeholder="dd/mm/aaaa">
    <button id="start-pick" type="button" class="btn btn-outline-secondary"><i class="bi bi-calendar" aria-hidden="true"></i></button>
</div>
```

```ts
import { createDatePicker } from '@alvaromarinho/ui-core/date-picker';

const picker = createDatePicker({
    input: document.querySelector('#start'),
    button: document.querySelector('#start-pick'),
    popoverAfter: document.querySelector('#start-pick').closest('.input-group'),
    value: '2026-11-03',
    max: '2026-12-31',
    locale: 'pt-BR',
    todayButton: true,   // shortcut under the grid: picks today (this month, this year, by mode)
    labels: { open: 'Escolher data', previous: 'Mês anterior', next: 'Próximo mês', invalid: 'Data inválida', today: 'Hoje' },
    onChange: (value, { invalid }) => save(value, invalid),   // '2026-11-04', or '' with invalid: true while the text is not a date
});
picker.update({ min: '2026-11-01' });
```

- `todayButton` (default `false`) adds a button under the grid that picks today (the current month or year in `month` and `year` modes), closes the popover and returns the focus to the button. It is `aria-disabled` while that value is outside `min` and `max`, and does nothing then. Its text is `labels.today` (`Today`, `This month`, `This year`).
- Modes: `date` (`YYYY-MM-DD`, month grid), `month` (`YYYY-MM`, twelve months) and `year` (`YYYY`, twelve years), years 0001 to 9999 (year 0 is 1 BC in `Intl`). Values are strings in and out; no time zone on the way. Dates are Gregorian and the field uses digits 0–9 in any locale (`th-TH`, `ar-EG`, `ja-JP-u-ca-japanese`); typing accepts the locale's own digits, Arabic-Indic, Persian and full-width digits too. A full date as `min`/`max` of a month or year picker is cut to the mode.
- The field shows the value in the locale's numeric format and accepts typing in the locale's order with any separator, or digits alone (8, 6 or 4), as the iPhone numeric keypad has no separator. The year needs 4 digits. Text that is not a value gives `onChange('', { invalid: true })`, `invalid()` true and a native validation message (`labels.invalid`); a framework that sets `novalidate` (Angular) reads `invalid` instead, to tell "invalid date" from "required". A valid date outside `min`/`max` is kept, for the form to validate. `update({ value })` while the field has the focus rewrites its text on `change` or `blur` (an `update` with the same value keeps the invalid state while the person types); `form.reset()` resets the value and the hidden input; invalid text stays on `change`, so the person sees what to fix.
- The popover opens from the button only (`popovertarget`), never on focus: on a phone the keyboard would cover it. It is created next to the button, or after `popoverAfter`, so it works inside a modal `<dialog>`. Inside Bootstrap's `.input-group`, pass the group as `popoverAfter`: as the group's last child the popover would take the button's corner radius and get the group's `-1px` margin. Anchored below the button with anchor positioning, at its full width (flipped to the side or above when there is no room, centered on the button when neither side fits); centered on the screen without anchor positioning. Esc and a click outside close it; picking a value closes it and returns the focus to the button (in the field, a phone would open the keyboard). `destroy()` closes it, returns the focus to the button and clears the validation message.
- Without `input`, the button shows the value (`novembro de 2026`), for a filter with no field: `createDatePicker({ mode: 'month', button, onChange })`.
- `name` adds an `<input type="hidden">` with the value, for a native form. In a framework, bind the value through `onChange` and `update({ value })`.
- `parseValue(text, mode, locale)` returns the value, `''` for empty text or `null`; `formatValue(value, mode, locale)` gives the text for the field.

- `format(value)`: text of the chosen value on the button and in its accessible name (a billing cycle, a short month). `update({})` calls it again.
- On touch it opens as a centered card, titled by the field's `<label>`, with a close button (`labels.close`). `panel: false` keeps the popover.

## Input mask

```html
<label for="cpf">CPF</label>
<input id="cpf" class="form-control" autocomplete="off">
<label for="price">Price</label>
<input id="price" class="form-control" autocomplete="off">
```

```ts
import { createMask, createNumberInput, formatMask, formatNumber } from '@alvaromarinho/ui-core/input-mask';

const cpf = createMask(document.querySelector('#cpf'), {
    pattern: '000.000.000-00',
    onChange: (value, { complete }) => save(value, complete),   // '12345678909', complete: true
});
const price = createNumberInput(document.querySelector('#price'), {
    currency: 'BRL',
    locale: 'pt-BR',
    onChange: value => save(value),                              // 1234.56, or null when empty
});
cpf.update({ value: '98765432100' });
formatMask('11987654321', '(00) 0000-0000||(00) 00000-0000');   // '(11) 98765-4321', for a table cell or a text
formatNumber(1234.5, { currency: 'BRL', locale: 'pt-BR' });       // 'R$ 1.234,50'
```

- Pattern tokens: `0` digit, `9` optional digit, `A` letter or digit; anything else is a literal. `||` separates alternatives, tried in order: the first that takes every character wins (phone with 8 or 9 digits). Only what the pattern takes counts: a letter in a numeric pattern is dropped and does not pick another alternative. A typed literal skips the optional digits before it, so `099.099.099.099` takes `10.0.0.1`. A literal with letters or digits (`+55 (00) 00000-0000`) stays out of the value.
- Common patterns: CPF `000.000.000-00`, phone `(00) 0000-0000||(00) 00000-0000` (with `autocomplete="tel-national"`: plain `tel` autofills `+55 11 …`, which the pattern reads as another number), CEP `00000-000`, plate `AAA-AAAA` with `uppercase: true` (old and Mercosul), IPv4 `099.099.099.099` with `keepMask: true`. A date is a job for the date picker, not a mask.
- The value has the characters in slots only; `keepMask: true` keeps the literals. `complete` tells when every required slot is filled, for the form to validate. Without `value`, the field's own text is the start. `onChange` runs when the value or `complete` changes, also on `update({ pattern })`, on a form reset and on `update({ value })` when `complete` changes or the value differs from what was passed (characters dropped, masked text); `update` with the current value does nothing, so echoing `onChange` back into `update` is safe.
- The caret stays next to the same character on edits in the middle and on paste (formatted or raw text). Backspace or Delete next to a literal removes the nearest character instead of the literal; Backspace after a separator typed at the end removes just the separator. Text composed with an IME is formatted when the composition ends. `inputmode` follows the pattern (`numeric`, or `text` with `A`) and comes back on `destroy()`.
- `createNumberInput` types from the right, as on a card machine (`1`, `12`, `123` give `0,01`, `0,12`, `1,23`), formatted with `Intl.NumberFormat`: `currency` (ISO code), `decimals` (default: the currency's, or 2), `prefix`/`suffix` for units, `locale`. Digits are 0–9 in any locale. The value is a number, `null` when empty; erasing down to zero empties the field. Digits of `prefix` and `suffix` (`m2`) are not part of the value. Paste replaces the value and reads the locale's decimal separator (`12,5` is 12.50 in `pt-BR`, `1.500` is 1500). `allowNegative: true` lets `-` toggle the sign and sets `inputmode="text"` (the iOS numeric and decimal keyboards have no minus). 15 digits at most, the precision of a JavaScript number: a 16th typed digit is refused. Without `value`, the field's text is the start (`1234.5` or `1.234,50`); a form reset goes back to it. `value` and `update({ value })` are rounded to `decimals`, made positive without `allowNegative` and become `null` past 15 digits; `onChange` tells when that changed what was passed, even before `createNumberInput` returns.
- In a framework, bind through `onChange` and `update`, not the field's text: the text holds the mask.

The masked field gets `data-am-field`: on touch the stylesheet keeps its text at 16px or more, so iOS does not zoom in.

## Combobox

```html
<label for="city">City</label>
<div class="am-combobox">
    <input id="city">
</div>
```

```ts
import { createCombobox, includesText } from '@alvaromarinho/ui-core/combobox';

const city = createCombobox(document.querySelector('#city'), {
    items: cities,
    label: city => city.name,
    value: city => city.id,
    group: city => city.state,
    search: (city, term) => includesText(city.name, term) || includesText(city.state, term),
    name: 'city',                                         // hidden input for a native form
    onChange: (items, values) => save(values[0] ?? null),
});
city.update({ values: ['bsb'] });

const users = createCombobox(document.querySelector('#users'), {
    multiple: true,
    minLength: 3,
    load: (term, signal) => fetch(`/api/users?q=${encodeURIComponent(term)}`, { signal }).then(response => response.json()),
    label: user => user.name,
    value: user => user.id,
    chip: user => user.initials,                          // shorter text in the chip
    render: user => optionWithPhoto(user),                // Node or string (a string is text)
});
```

- ARIA combobox with a listbox: the focus stays in the input and `aria-activedescendant` points to the active option. ↓/↑ open and move, Enter chooses (and does not submit the form while the list is open), Esc closes only the list (also inside a modal `<dialog>`), Tab closes. Keys during IME composition are left to the IME; the list filters when the composition ends.
- Markup: the project writes the `.am-combobox` around the `<input>` (no `name` on the input, or the label would be submitted); `createCombobox` throws without it. The library adds the chips, the clear button, the hidden inputs and the list, in a popover anchored to `.am-combobox` (centered without anchor positioning). The wrapper looks like a field (`ui-bootstrap`: like `.form-control`); do not put `.form-control` on it.
- `items` filters locally (`search`; default: the label contains the term, ignoring case and accents, with `includesText`). `load(term, signal)` runs after `delay` (300 ms) and `minLength` characters; a new term aborts the previous request and an old answer is ignored; errors show `labels.error` in the list's status line.
- `multiple`: chips with a remove button, Backspace in the empty input removes the last; choosing a chosen option removes it. `closeOnSelect` (default true), `arrow` (chevron that turns while the list is open; default true, off with `load`), `clearable` (default true; in single choice, erasing the text and leaving clears too).
- `create(term)` offers the typed term when no option has the same label (ignoring case and accents); a pending creation ignores a second Enter.
- `selected` (items) or `values` (strings) choose; values not in the list wait for `update({ items })` (the list may arrive later) and are already sent in the hidden inputs (not while the input is disabled). `update` with the same values is silent; `onChange(items, values)` runs on each choice, on a form reset (back to the first choice) and when `update` had to drop a value (more than one in single choice). `onOpenChange(open)` follows the list.
- The input gets `enterkeyhint="done"` unless it has one. An option without `render` shows its label in `<span class="am-combobox-label" data-am-label="…">`: a hidden bold copy reserves the width, so choosing it does not rewrap the line. With a coarse pointer the input text is 16 px or more (iOS zooms in below that).
- Labels default to English: `labels: { empty, loading, error, createError, minLength(n), create(term), clear, remove(label), close, search }`. A failed `create` shows `labels.createError` until the next search.
- Validation is the project's: `required` on the input works in single choice (the text is the chosen label), not with `multiple` (the input stays empty next to the chips); check `values().length`.
- In a framework, bind through `onChange` and `update`, not the input's text.

- On touch the list opens as a card titled by the field's `<label>`, centered, as tall as the list up to the visible screen. The field gets `inputmode="none"` and the list takes the focus, so the keyboard only rises when the search is tapped. `panel: false` keeps the popover. `labels.close` names the close button and `labels.search` the search field.
- `searchable: false`: for a short fixed list. The field takes no text (it is not `readonly`, so `required` still works), there is no search, and typing a letter jumps to the next item that starts with it.
- `renderSelected(item)`: content of the chosen item (a color dot, a second line), drawn over the field in single choice and inside the chip in `multiple`.

## CSS

```css
@import '@alvaromarinho/ui-core/ui-core.css';
```

| Class | Use |
|---|---|
| `.am-dialog` (`-header`, `-title`, `-body`, `-footer`) | Centered modal; with a long body only `-body` scrolls |
| `.am-drawer` (`data-am-side="start\|end"`) | Side drawer, full height, safe areas |
| `.am-sheet` (`data-am-side="top"`) | Bottom sheet; `data-am-side="top"` pins it to the top |
| `.am-menu`, `.am-tip` | Popover menu and toggletip anchored to the invoker (`popovertarget`); centered without anchor positioning. Fade in from `scale(.97)` where `@starting-style` exists |
| `details.am-details` | Rotating arrow on the `summary`; the height animates where `::details-content` and `interpolate-size` exist, elsewhere it opens at once |
| `.am-table-wrap` (`.am-table-cards`) | Container for `createTable`, horizontal scroll, optional card mode. |
| `nav.am-pagination` | Targets and current page for pagination |
| `.am-events` | Calendar with events of `createCalendar`: day cells with event marks (dots when narrow) and the day's list |
| `.am-datepicker` | Popover of `createDatePicker`, anchored to the button with fallback |
| `.am-combobox`, `.am-combobox-popup` | Field around the combobox input (chips, clear button) and its list in a popover anchored to it; centered without anchor positioning |
| `.am-calendar` | Month grid built by `createCalendarGrid`: 36 px days (44 px with a coarse pointer), today, selected, outside and disabled states |

Drawer next to a fixed column on wider screens: render the content twice (a `<nav>` column shown from the breakpoint and the `.am-drawer` for small screens; in Angular, one `ng-template` used in both). A closed `<dialog>` shown as a column keeps the `dialog` role in the accessibility tree, so the library does not offer that.

Card on touch (combobox list and date picker): `--am-panel-width` sets its width (default `22rem`, never wider than the screen). The combobox card fits its options between `--am-panel-min-width` (default `16rem`) and `--am-panel-width`; the date picker keeps `--am-panel-width`. Set it on `:root` or on an ancestor of the field.

Selectors weigh one class (the component's); states and children sit in `:where()`. They beat the element rules of a CSS reset (Bootstrap's reboot) and lose to any project rule with a class loaded later. Tokens (all optional): `--am-bg`, `--am-bg-raised` (dialog, menu, toast and list: a lighter surface in dark mode), `--am-fg`, `--am-border-color`, `--am-border-width`, `--am-radius`, `--am-radius-lg`, `--am-shadow`, `--am-shadow-lg`, `--am-space`, `--am-dialog-width`, `--am-drawer-width`, `--am-panel-width`, `--am-panel-min-width`, `--am-menu-gap`, `--am-toast-width`, `--am-toast-z`, `--am-toast-progress`, `--am-toast-bg`, `--am-toast-fg`, `--am-toast-border`, `--am-toast-icon-color`, `--am-primary`, `--am-success`, `--am-danger`, `--am-warning`, `--am-info`, `--am-primary-fg`, `--am-muted`, `--am-hover`, `--am-active` (pressed, on touch), `--am-focus`, `--am-field-padding`, `--am-field-border-color`, `--am-disabled-bg`.


## Credits

Toast icons: paths from [Bootstrap Icons](https://icons.getbootstrap.com) 1.13, MIT license.

### Entry animation

`.am-dialog`, `.am-drawer` and `.am-sheet` also enter by `@keyframes` (`--am-enter-duration`, default `0.35s`; `--am-enter-easing`, default `ease-out`, a plain curve: a steep one such as `cubic-bezier(.2, .8, .2, 1)` does most of the movement in the first 100 ms and reads as a blink), not only by `@starting-style`: Safari without it would open with no animation. A consumer that animates its own exit sets `data-closing` on the dialog and the entry steps aside. The dialogs, the drawer and the sheet use `overscroll-behavior: none` and the page does too while the scroll is locked, and the header and footer do not start a pan (`touch-action: none`), so dragging them does not rubber-band the page. Closing before the entry ends skips the exit animation (Chromium drops the transition while the keyframes still run).

# @alvaromarinho/ui-core

Framework-free helpers on top of native HTML (`<dialog>`, popover, `<details>`), plus a neutral stylesheet. No dependencies. Each piece has its own entry point, so a project only ships what it imports.

| Entry | What it gives |
|---|---|
| `@alvaromarinho/ui-core/toast` | `toast.send`, `dismiss`, `dismissAll`, `configureToast`, `toastDuration` |
| `@alvaromarinho/ui-core/dialog` | `lightDismiss`, `lockScroll` |
| `@alvaromarinho/ui-core/ui-core.css` | Structure for dialog, drawer, sheet, menu, toggletip, `<details>` and toast |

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

Drawer next to a fixed column on wider screens: render the content twice (a `<nav>` column shown from the breakpoint and the `.am-drawer` for small screens; in Angular, one `ng-template` used in both). A closed `<dialog>` shown as a column keeps the `dialog` role in the accessibility tree, so the library does not offer that.

Selectors weigh one class (the component's); states and children sit in `:where()`. They beat the element rules of a CSS reset (Bootstrap's reboot) and lose to any project rule with a class loaded later. Tokens (all optional): `--am-bg`, `--am-fg`, `--am-border-color`, `--am-border-width`, `--am-radius`, `--am-radius-lg`, `--am-shadow`, `--am-shadow-lg`, `--am-space`, `--am-dialog-width`, `--am-drawer-width`, `--am-menu-gap`, `--am-toast-width`, `--am-toast-z`, `--am-toast-bg`, `--am-toast-fg`, `--am-toast-border`, `--am-toast-icon-color`, `--am-primary`, `--am-success`, `--am-danger`, `--am-warning`, `--am-info`.

## Credits

Toast icons: paths from [Bootstrap Icons](https://icons.getbootstrap.com) 1.13, MIT license.

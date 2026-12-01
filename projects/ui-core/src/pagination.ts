export type PageItem = number | '…';

/**
 * Page numbers to show: the first, the last and a window around the current one, with `'…'` for the gaps.
 * A gap that would hide a single page shows that page instead. `span` counts the pages around
 * the current one, the current included (odd values center it).
 */
export function pages(current: number, total: number, span = 5): PageItem[] {
    const last = Math.max(1, Math.floor(finite(total, 1)));
    const size = Math.max(1, Math.floor(finite(span, 5)));
    const page = Math.min(Math.max(1, Math.floor(finite(current, 1))), last);

    let start = Math.max(1, page - Math.floor((size - 1) / 2));
    const end = Math.min(last, start + size - 1);
    start = Math.max(1, end - size + 1);

    const items: PageItem[] = [];
    if (start > 1) {
        items.push(1);
        if (start === 3) {
            items.push(2);
        } else if (start > 3) {
            items.push('…');
        }
    }
    for (let n = start; n <= end; n++) {
        items.push(n);
    }
    if (end < last) {
        if (end === last - 2) {
            items.push(last - 1);
        } else if (end < last - 2) {
            items.push('…');
        }
        items.push(last);
    }
    return items;
}

/** Number of pages for `totalItems` items, at least 1. */
export function pageCount(totalItems: number, perPage: number): number {
    return Math.max(1, Math.ceil(finite(totalItems, 0) / pageSize(perPage)));
}

/** Position of the first and last item shown on the page (1-based), for "Showing 11–20 of 25". Zero items give `{ start: 0, end: 0 }`. */
export function pageRange(current: number, perPage: number, totalItems: number): { start: number; end: number } {
    const total = Math.floor(finite(totalItems, 0));
    if (total <= 0) {
        return { start: 0, end: 0 };
    }
    const size = pageSize(perPage);
    const page = Math.min(Math.max(1, Math.floor(finite(current, 1))), pageCount(total, size));
    return { start: (page - 1) * size + 1, end: Math.min(page * size, total) };
}

function finite(value: number, fallback: number): number {
    return Number.isFinite(value) ? value : fallback;
}

function pageSize(perPage: number): number {
    return Math.max(1, Math.floor(finite(perPage, 1)));
}

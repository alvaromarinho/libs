import { describe, expect, it } from 'vitest';
import { pageCount, pageRange, pages } from './pagination';

describe('pages', () => {

    it('lists every page when they fit in the window', () => {
        expect(pages(1, 1)).toEqual([1]);
        expect(pages(2, 5)).toEqual([1, 2, 3, 4, 5]);
    });

    it('keeps the first and the last with gaps around the window', () => {
        expect(pages(10, 20)).toEqual([1, '…', 8, 9, 10, 11, 12, '…', 20]);
        expect(pages(10, 20, 3)).toEqual([1, '…', 9, 10, 11, '…', 20]);
    });

    it('shows the page instead of a gap that would hide only one', () => {
        expect(pages(5, 20)).toEqual([1, 2, 3, 4, 5, 6, 7, '…', 20]);
        expect(pages(16, 20)).toEqual([1, '…', 14, 15, 16, 17, 18, 19, 20]);
    });

    it('slides the window at the edges', () => {
        expect(pages(1, 20)).toEqual([1, 2, 3, 4, 5, '…', 20]);
        expect(pages(20, 20)).toEqual([1, '…', 16, 17, 18, 19, 20]);
    });

    it('clamps out-of-range input', () => {
        expect(pages(0, 3)).toEqual([1, 2, 3]);
        expect(pages(9, 3)).toEqual([1, 2, 3]);
        expect(pages(1, 0)).toEqual([1]);
        expect(pages(3, 10, 0)).toEqual([1, 2, 3, '…', 10]);
        expect(pages(5, 10, 1)).toEqual([1, '…', 5, '…', 10]);
        expect(pages(Number('abc'), 10)).toEqual([1, 2, 3, 4, 5, '…', 10]);
        expect(pages(2, NaN)).toEqual([1]);
    });
});

describe('pageCount and pageRange', () => {

    it('counts at least one page', () => {
        expect(pageCount(0, 10)).toBe(1);
        expect(pageCount(25, 10)).toBe(3);
        expect(pageCount(30, 10)).toBe(3);
        expect(pageCount(NaN, 10)).toBe(1);
        expect(pageCount(25, 0)).toBe(25);
    });

    it('gives the items shown on the page', () => {
        expect(pageRange(1, 10, 25)).toEqual({ start: 1, end: 10 });
        expect(pageRange(3, 10, 25)).toEqual({ start: 21, end: 25 });
        expect(pageRange(9, 10, 25)).toEqual({ start: 21, end: 25 });
        expect(pageRange(1, 10, 0)).toEqual({ start: 0, end: 0 });
        expect(pageRange(3, 0, 25)).toEqual({ start: 3, end: 3 });
        expect(pageRange(NaN, 10, 25)).toEqual({ start: 1, end: 10 });
    });
});

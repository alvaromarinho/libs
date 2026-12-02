import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDatePicker, formatValue, isValue, parseValue } from './date-picker';
import type { DatePickerHandle, DatePickerOptions } from './date-picker';

describe('values as strings', () => {

    it('checks the value of each mode', () => {
        expect(isValue('2026-11-30', 'date')).toBe(true);
        expect(isValue('2026-02-30', 'date')).toBe(false);
        expect(isValue('2026-11', 'month')).toBe(true);
        expect(isValue('2026-13', 'month')).toBe(false);
        expect(isValue('2026', 'year')).toBe(true);
        expect(isValue('26', 'year')).toBe(false);
    });

    it('formats in the locale order with numbers', () => {
        expect(formatValue('2026-11-03', 'date', 'pt-BR')).toBe('03/11/2026');
        expect(formatValue('2026-11-03', 'date', 'en-US')).toBe('11/03/2026');
        expect(formatValue('2026-11', 'month', 'pt-BR')).toBe('11/2026');
        expect(formatValue('2026', 'year', 'pt-BR')).toBe('2026');
        expect(formatValue('x', 'date', 'pt-BR')).toBe('');
    });

    it('parses any separator in the locale order', () => {
        expect(parseValue('3/11/2026', 'date', 'pt-BR')).toBe('2026-11-03');
        expect(parseValue('03-11-2026', 'date', 'pt-BR')).toBe('2026-11-03');
        expect(parseValue('11/3/2026', 'date', 'en-US')).toBe('2026-11-03');
        expect(parseValue('11.2026', 'month', 'pt-BR')).toBe('2026-11');
        expect(parseValue(' 2026 ', 'year', 'pt-BR')).toBe('2026');
    });

    it('parses digits alone, as typed on the iPhone numeric keypad', () => {
        expect(parseValue('03112026', 'date', 'pt-BR')).toBe('2026-11-03');
        expect(parseValue('112026', 'month', 'pt-BR')).toBe('2026-11');
        expect(parseValue('0311202', 'date', 'pt-BR')).toBeNull();
    });

    it('uses Gregorian dates and Latin digits whatever the locale calendar or numbers', () => {
        expect(formatValue('2026-11-03', 'date', 'th-TH')).toBe('03/11/2026');
        expect(formatValue('2026-11-03', 'date', 'ar-EG')).toMatch(/^[\d/\u200f\u061c]+$/);
        expect(formatValue('2026-11-03', 'date', 'ar-EG')).toContain('2026');
        expect(formatValue('2026-11-03', 'date', 'ja-JP-u-ca-japanese')).toBe('2026/11/03');
        expect(formatValue('2026-11', 'month', 'fa-IR')).toContain('2026');
        expect(formatValue('2026', 'year', 'pt-BR-u-nu-arab')).toBe('2026');
        expect(parseValue('03/11/2026', 'date', 'th-TH')).toBe('2026-11-03');
        expect(parseValue('2026/11/03', 'date', 'ja-JP-u-ca-japanese')).toBe('2026-11-03');
    });

    it('reads the locale own digits', () => {
        expect(parseValue('٠٣/١١/٢٠٢٦', 'date', 'ar-EG')).toBe('2026-11-03');
        expect(parseValue('۲۰۲۶', 'year', 'fa-IR')).toBe('2026');
    });

    it('reads Arabic-Indic and full-width digits in any locale', () => {
        expect(parseValue('٠٣/١١/٢٠٢٦', 'date', 'ar')).toBe('2026-11-03');
        expect(parseValue('٢٠٢٦', 'year', 'fa-IR')).toBe('2026');
        expect(parseValue('２０２６', 'year', 'ja-JP')).toBe('2026');
        expect(parseValue('۲۰۲۶', 'year', 'pt-BR')).toBe('2026');
    });

    it('keeps four digits in the year below 1000 and has no year 0', () => {
        expect(formatValue('0999-01-02', 'date', 'pt-BR')).toBe('02/01/0999');
        expect(parseValue('02/01/0999', 'date', 'pt-BR')).toBe('0999-01-02');
        expect(isValue('0000', 'year')).toBe(false);
    });

    it('returns empty for empty text and null for text that is not a value', () => {
        expect(parseValue('  ', 'date', 'pt-BR')).toBe('');
        expect(parseValue('31/02/2026', 'date', 'pt-BR')).toBeNull();
        expect(parseValue('03/11/26', 'date', 'pt-BR')).toBeNull();
        expect(parseValue('03/11/202', 'date', 'pt-BR')).toBeNull();
        expect(parseValue('03/11', 'date', 'pt-BR')).toBeNull();
        expect(parseValue('13/2026', 'month', 'pt-BR')).toBeNull();
    });
});

describe('createDatePicker', () => {
    let host: HTMLDivElement;
    let input: HTMLInputElement;
    let button: HTMLButtonElement;
    let picker: DatePickerHandle;

    const popover = (): HTMLElement => host.querySelector<HTMLElement>('.am-datepicker')!;
    const type = (text: string): void => {
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const create = (options: Partial<DatePickerOptions> = {}): DatePickerHandle => {
        picker = createDatePicker({ button, input, locale: 'pt-BR', today: '2026-11-30', ...options });
        return picker;
    };
    const key = (k: string): void => {
        (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    };

    beforeAll(() => {
        const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
        proto['showPopover'] = function (this: HTMLElement): void {
            this.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState: 'open' }));
            this.toggleAttribute('data-test-open', true);
            this.dispatchEvent(Object.assign(new Event('toggle'), { newState: 'open' }));
        };
        proto['hidePopover'] = function (this: HTMLElement): void {
            this.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState: 'closed' }));
            this.removeAttribute('data-test-open');
            this.dispatchEvent(Object.assign(new Event('toggle'), { newState: 'closed' }));
        };
    });

    beforeEach(() => {
        host = document.createElement('div');
        input = document.createElement('input');
        button = document.createElement('button');
        button.type = 'button';
        host.append(input, button);
        document.body.append(host);
    });

    afterEach(() => {
        picker?.destroy();
        host.remove();
    });

    it('shows the value in the local format and names the button with it', () => {
        create({ value: '2026-11-03' });
        expect(input.value).toBe('03/11/2026');
        expect(button.getAttribute('aria-label')).toBe('Choose date, 3 de novembro de 2026');
    });

    it('names the button with the Gregorian date in a locale with another calendar', () => {
        create({ value: '2026-11-03', locale: 'th-TH' });
        expect(button.getAttribute('aria-label')).toContain('2026');
        picker.open();
        expect(popover().querySelector('.am-calendar-title')!.textContent).toContain('2026');
        picker.destroy();
        picker = createDatePicker({ mode: 'month', button, input, locale: 'th-TH', today: '2026-11-30', value: '2026-11' });
        picker.open();
        expect(popover().querySelector('.am-calendar-title')!.textContent).toContain('2026');
    });

    it('creates the popover after popoverAfter, outside a group that styles its last child', () => {
        const group = document.createElement('div');
        host.append(group);
        group.append(input, button);
        create({ popoverAfter: group });
        expect(group.nextElementSibling === popover()).toBe(true);
        expect(group.lastElementChild === button).toBe(true);
    });

    it('creates the popover next to the button and links it', () => {
        create();
        expect(button.nextElementSibling === popover()).toBe(true);
        expect(button.getAttribute('popovertarget')).toBe(popover().id);
        expect(popover().getAttribute('role')).toBe('dialog');
    });

    it('typing a full date calls onChange with the ISO value', () => {
        const onChange = vi.fn();
        create({ onChange });
        type('3/11/2026');
        expect(onChange).toHaveBeenLastCalledWith('2026-11-03', { invalid: false });
        expect(picker.value()).toBe('2026-11-03');
        expect(input.validationMessage).toBe('');
    });

    it('a partial or impossible text gives an empty value and a validation message', () => {
        const onChange = vi.fn();
        create({ value: '2026-11-03', onChange });
        type('31/02/2026');
        expect(onChange).toHaveBeenLastCalledWith('', { invalid: true });
        expect(input.validationMessage).toBe('Enter a valid date');
        expect(picker.invalid()).toBe(true);
        type('3/11/2');
        expect(picker.value()).toBe('');
        type('');
        expect(input.validationMessage).toBe('');
        expect(onChange).toHaveBeenLastCalledWith('', { invalid: false });
        expect(picker.invalid()).toBe(false);
    });

    it('reports the invalid state even when the value stays empty', () => {
        const onChange = vi.fn();
        create({ onChange });
        type('3');
        expect(onChange).toHaveBeenLastCalledWith('', { invalid: true });
        expect(picker.invalid()).toBe(true);
        picker.update({ value: '' });
        expect(picker.invalid()).toBe(false);
        expect(input.validationMessage).toBe('');
    });

    it('an update with the focus in the field shows on blur, even with no edit', () => {
        create({ value: '2026-11-03' });
        input.focus();
        picker.update({ value: '2026-12-24' });
        input.blur();
        expect(input.value).toBe('24/12/2026');
    });

    it('the value echoed back while typing keeps the invalid state and the text', () => {
        create({ onChange: value => picker.update({ value }) });
        input.focus();
        type('31/02/2026');
        expect(picker.invalid()).toBe(true);
        expect(input.validationMessage).toBe('Enter a valid date');
        input.dispatchEvent(new Event('change'));
        expect(input.value).toBe('31/02/2026');
    });

    it('form reset clears the value and the hidden input', async () => {
        const form = document.createElement('form');
        host.append(form);
        form.append(input, button);
        const onChange = vi.fn();
        create({ name: 'start', onChange });
        type('03/11/2026');
        form.reset();
        await vi.waitFor(() => {
            expect(picker.value()).toBe('');
        });
        expect(form.querySelector<HTMLInputElement>('input[type="hidden"]')!.value).toBe('');
        expect(onChange).toHaveBeenLastCalledWith('', { invalid: false });
    });

    it('keeps invalid text on change, so the person sees what to fix', () => {
        create();
        type('31/02/2026');
        input.dispatchEvent(new Event('change'));
        expect(input.value).toBe('31/02/2026');
        expect(input.validationMessage).toBe('Enter a valid date');
    });

    it('a reset or patch while the field has the focus rewrites the text on change', () => {
        create({ value: '2026-11-03' });
        input.focus();
        type('04/11/2026');
        picker.update({ value: '' });
        input.dispatchEvent(new Event('change'));
        expect(input.value).toBe('');
        input.focus();
        type('31/02/2026');
        picker.update({ value: '2026-12-24' });
        expect(input.validationMessage).toBe('');
        input.dispatchEvent(new Event('change'));
        expect(input.value).toBe('24/12/2026');
    });

    it('keeps a typed date outside min and max, for the form to validate', () => {
        create({ min: '2026-11-10' });
        type('01/11/2026');
        expect(picker.value()).toBe('2026-11-01');
    });

    it('rewrites the text in the local format on change', () => {
        create();
        type('3112026');
        type('03112026');
        input.dispatchEvent(new Event('change'));
        expect(input.value).toBe('03/11/2026');
    });

    it('opens on the selected day and selecting closes, fills the field and returns the focus', () => {
        const onChange = vi.fn();
        create({ value: '2026-11-03', onChange });
        picker.open();
        expect(document.activeElement?.getAttribute('data-am-date')).toBe('2026-11-03');
        key('ArrowRight');
        key('Enter');
        expect(onChange).toHaveBeenLastCalledWith('2026-11-04', { invalid: false });
        expect(input.value).toBe('04/11/2026');
        expect(popover().hasAttribute('data-test-open')).toBe(false);
        expect(document.activeElement === button).toBe(true);
    });

    describe('todayButton', () => {
        const todayControl = (): HTMLButtonElement | null => popover().querySelector<HTMLButtonElement>('.am-datepicker-today');

        it('has no shortcut by default', () => {
            create();
            expect(todayControl()).toBeNull();
        });

        it('picks today, closes, fills the field and returns the focus', () => {
            const onChange = vi.fn();
            create({ todayButton: true, value: '2026-11-03', onChange });
            picker.open();
            expect(todayControl()?.textContent).toBe('Today');
            todayControl()!.click();
            expect(onChange).toHaveBeenLastCalledWith('2026-11-30', { invalid: false });
            expect(input.value).toBe('30/11/2026');
            expect(popover().hasAttribute('data-test-open')).toBe(false);
            expect(document.activeElement === button).toBe(true);
        });

        it('picks this month and this year by mode, with the label of the mode', () => {
            const onChange = vi.fn();
            create({ todayButton: true, mode: 'month', onChange });
            picker.open();
            expect(todayControl()?.textContent).toBe('This month');
            todayControl()!.click();
            expect(onChange).toHaveBeenLastCalledWith('2026-11', { invalid: false });
            picker.destroy();
            create({ todayButton: true, mode: 'year', labels: { today: 'Este ano' }, onChange });
            picker.open();
            expect(todayControl()?.textContent).toBe('Este ano');
            todayControl()!.click();
            expect(onChange).toHaveBeenLastCalledWith('2026', { invalid: false });
        });

        it('is disabled and does nothing while today is outside min and max', () => {
            const onChange = vi.fn();
            create({ todayButton: true, max: '2026-11-20', onChange });
            picker.open();
            expect(todayControl()?.getAttribute('aria-disabled')).toBe('true');
            todayControl()!.click();
            expect(onChange).not.toHaveBeenCalled();
            expect(popover().hasAttribute('data-test-open')).toBe(true);

            picker.update({ max: '2026-12-31' });
            picker.close();
            picker.open();
            expect(todayControl()?.getAttribute('aria-disabled')).toBe('false');
        });
    });

    it('selecting clears the invalid state left by typing', () => {
        const onChange = vi.fn();
        create({ onChange });
        type('31/02');
        picker.open();
        key('Enter');
        expect(onChange).toHaveBeenLastCalledWith('2026-11-30', { invalid: false });
        expect(input.validationMessage).toBe('');
    });

    it('close right after open, before the toggle event, closes the popover', async () => {
        const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
        const show = proto['showPopover'];
        proto['showPopover'] = function (this: HTMLElement): void {
            this.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState: 'open' }));
            this.toggleAttribute('data-test-open', true);
            queueMicrotask(() => this.dispatchEvent(Object.assign(new Event('toggle'), { newState: 'open' })));
        };
        try {
            create();
            picker.open();
            picker.close();
            await Promise.resolve();
            expect(popover().hasAttribute('data-test-open')).toBe(false);
        } finally {
            proto['showPopover'] = show;
        }
    });

    it('closing with the focus inside the popover returns it to the button', () => {
        create();
        picker.open();
        expect(popover().contains(document.activeElement)).toBe(true);
        picker.close();
        expect(document.activeElement === button).toBe(true);
    });

    it('an update while open reaches the grid', () => {
        create({ value: '2026-11-10' });
        picker.open();
        picker.update({ max: '2026-11-20' });
        expect(popover().querySelector('td[data-am-date="2026-11-21"]')!.getAttribute('aria-disabled')).toBe('true');
    });

    it('day grid starts at 0001-01-01', () => {
        create({ value: '0001-01-01' });
        picker.open();
        expect(popover().querySelector('.am-calendar-prev')!.getAttribute('aria-disabled')).toBe('true');
    });

    it('day grid stops at 9999-12-31', () => {
        create({ value: '9999-12-31' });
        picker.open();
        expect(popover().querySelector('.am-calendar-next')!.getAttribute('aria-disabled')).toBe('true');
    });

    it('passes min and max to the grid when opening', () => {
        create({ value: '2026-11-20' });
        picker.update({ min: '2026-11-15' });
        picker.open();
        expect(popover().querySelector('td[data-am-date="2026-11-14"]')!.getAttribute('aria-disabled')).toBe('true');
    });

    it('arrows follow a right-to-left direction in any case of the dir attribute', () => {
        host.setAttribute('dir', 'RTL');
        create({ value: '2026-11-10' });
        picker.open();
        key('ArrowLeft');
        expect(document.activeElement?.getAttribute('data-am-date')).toBe('2026-11-11');
        picker.close();
        picker.destroy();
        input.remove();
        picker = createDatePicker({ mode: 'month', button, locale: 'pt-BR', today: '2026-11-30', value: '2026-03' });
        picker.open();
        key('ArrowLeft');
        expect(document.activeElement?.getAttribute('data-am-value')).toBe('2026-04');
    });

    it('update from outside rewrites the field unless it has the focus', () => {
        create();
        picker.update({ value: '2026-12-25' });
        expect(input.value).toBe('25/12/2026');
        input.focus();
        input.value = '2';
        picker.update({ value: '2026-12-24' });
        expect(input.value).toBe('2');
        expect(picker.value()).toBe('2026-12-24');
    });

    it('writes a hidden input with the value when given a name', () => {
        create({ value: '2026-11-03', name: 'start' });
        const hidden = host.querySelector<HTMLInputElement>('input[type="hidden"][name="start"]')!;
        expect(hidden.value).toBe('2026-11-03');
        type('04/11/2026');
        expect(hidden.value).toBe('2026-11-04');
    });

    it('month mode without input: the button shows the month and the grid has twelve months', () => {
        input.remove();
        const onChange = vi.fn();
        picker = createDatePicker({ mode: 'month', button, locale: 'pt-BR', today: '2026-11-30', value: '2026-03', onChange });
        expect(button.textContent).toBe('março de 2026');
        picker.open();
        expect(popover().querySelectorAll('td')).toHaveLength(12);
        expect(popover().querySelector('.am-calendar-title')!.textContent).toBe('2026');
        expect(popover().querySelector('td[aria-current="date"]')!.getAttribute('data-am-value')).toBe('2026-11');
        expect(document.activeElement?.getAttribute('data-am-value')).toBe('2026-03');
        key('ArrowDown');
        expect(document.activeElement?.getAttribute('data-am-value')).toBe('2026-06');
        key('PageDown');
        expect(document.activeElement?.getAttribute('data-am-value')).toBe('2027-06');
        expect(popover().querySelector('.am-calendar-title')!.textContent).toBe('2027');
        key('Home');
        key('Enter');
        expect(onChange).toHaveBeenLastCalledWith('2027-04', { invalid: false });
        expect(button.textContent).toBe('abril de 2027');
        expect(document.activeElement === button).toBe(true);
    });

    it('month grid respects min and max', () => {
        input.remove();
        const onChange = vi.fn();
        picker = createDatePicker({ mode: 'month', button, locale: 'pt-BR', today: '2026-11-30', min: '2026-10', max: '2027-02', onChange });
        picker.open();
        expect(popover().querySelector('td[data-am-value="2026-09"]')!.getAttribute('aria-disabled')).toBe('true');
        expect(popover().querySelector('.am-calendar-prev')!.getAttribute('aria-disabled')).toBe('true');
        (popover().querySelector('td[data-am-value="2026-09"]') as HTMLElement).click();
        expect(onChange).not.toHaveBeenCalled();
        key('PageDown');
        expect(document.activeElement?.getAttribute('data-am-value')).toBe('2027-02');
    });

    it('cuts a full date given as min or max to the month', () => {
        input.remove();
        picker = createDatePicker({ mode: 'month', button, locale: 'pt-BR', today: '2026-11-30', min: '2026-10-15', max: '2027-02-01' });
        picker.open();
        expect(popover().querySelector('td[data-am-value="2026-09"]')!.getAttribute('aria-disabled')).toBe('true');
        expect(popover().querySelector('td[data-am-value="2026-10"]')!.hasAttribute('aria-disabled')).toBe(false);
        (popover().querySelector('.am-calendar-next') as HTMLElement).click();
        expect(popover().querySelector('td[data-am-value="2027-02"]')!.hasAttribute('aria-disabled')).toBe(false);
        expect(popover().querySelector('td[data-am-value="2027-03"]')!.getAttribute('aria-disabled')).toBe('true');
    });

    it('year grid stops at 9999', () => {
        const onChange = vi.fn();
        create({ mode: 'year', value: '9999', onChange });
        picker.open();
        key('ArrowRight');
        expect(document.activeElement?.getAttribute('data-am-value')).toBe('9999');
        expect(popover().querySelector('.am-calendar-next')!.getAttribute('aria-disabled')).toBe('true');
        expect(popover().querySelector('td[data-am-value="10000"]')).toBeNull();
        (popover().querySelectorAll('td')[11] as HTMLElement).click();
        expect(onChange).not.toHaveBeenCalled();
    });

    it('month grid stops at year 0001', () => {
        const onChange = vi.fn();
        create({ mode: 'month', value: '0001-01', onChange });
        picker.open();
        expect(popover().querySelector('.am-calendar-prev')!.getAttribute('aria-disabled')).toBe('true');
        (popover().querySelector('.am-calendar-prev') as HTMLElement).click();
        expect(popover().querySelector('td')!.getAttribute('data-am-value')).toBe('0001-01');
        key('ArrowLeft');
        key('ArrowUp');
        expect(document.activeElement?.getAttribute('data-am-value')).toBe('0001-01');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('year grid starts at 0001, with no year 0', () => {
        create({ mode: 'year', value: '0005' });
        picker.open();
        expect(popover().querySelector('td[data-am-value="0000"]')).toBeNull();
        key('PageUp');
        expect(document.activeElement?.getAttribute('data-am-value')).toBe('0001');
        expect(popover().querySelector('.am-calendar-prev')!.getAttribute('aria-disabled')).toBe('true');
    });

    it('year mode pages twelve years at a time', () => {
        create({ mode: 'year', value: '2026' });
        expect(input.value).toBe('2026');
        picker.open();
        expect(popover().querySelector('.am-calendar-title')!.textContent).toBe('2016 – 2027');
        key('PageUp');
        expect(document.activeElement?.getAttribute('data-am-value')).toBe('2014');
        (popover().querySelector('.am-calendar-next') as HTMLElement).click();
        expect(popover().querySelector('.am-calendar-title')!.textContent).toBe('2016 – 2027');
    });

    it('destroy removes the popover, the hidden input and the button link', () => {
        create({ name: 'start' });
        picker.destroy();
        expect(host.querySelector('.am-datepicker')).toBeNull();
        expect(host.querySelector('input[type="hidden"]')).toBeNull();
        expect(button.hasAttribute('popovertarget')).toBe(false);
        expect(button.hasAttribute('aria-label')).toBe(false);
    });

    it('destroy while open returns the focus to the button and clears the validation message', async () => {
        const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
        const hide = proto['hidePopover'];
        proto['hidePopover'] = function (this: HTMLElement): void {
            this.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState: 'closed' }));
            this.removeAttribute('data-test-open');
            queueMicrotask(() => this.dispatchEvent(Object.assign(new Event('toggle'), { newState: 'closed' })));
        };
        try {
            create();
            type('31/02');
            picker.open();
            picker.destroy();
            await Promise.resolve();
            expect(input.validationMessage).toBe('');
            expect(document.activeElement === button).toBe(true);
        } finally {
            proto['hidePopover'] = hide;
        }
    });
});

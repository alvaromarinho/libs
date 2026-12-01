import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMask, createNumberInput, formatMask, formatNumber, isMaskComplete, unmask } from './input-mask';

const CPF = '000.000.000-00';
const PHONE = '(00) 0000-0000||(00) 00000-0000';
const IP = '099.099.099.099';
const brl = (value: number): string => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

describe('formatMask', () => {

    it('formats raw and masked text the same way, dropping what the slot does not take', () => {
        expect(formatMask('12345678909', CPF)).toBe('123.456.789-09');
        expect(formatMask('123.456.789-09', CPF)).toBe('123.456.789-09');
        expect(formatMask('123x456', CPF)).toBe('123.456');
        expect(formatMask('123456789091234', CPF)).toBe('123.456.789-09');
        expect(formatMask(null, CPF)).toBe('');
    });

    it('does not end on a literal while typing', () => {
        expect(formatMask('123', CPF)).toBe('123');
        expect(formatMask('1', '(00) 00000-0000')).toBe('(1');
        expect(formatMask('12345', '00000-000')).toBe('12345');
    });

    it('picks the first alternative that takes every character', () => {
        expect(formatMask('1134567890', PHONE)).toBe('(11) 3456-7890');
        expect(formatMask('11987654321', PHONE)).toBe('(11) 98765-4321');
        expect(formatMask('(11) 98765-432', PHONE)).toBe('(11) 9876-5432');
    });

    it('a letter in a numeric pattern does not pick another alternative', () => {
        expect(formatMask('1134567890a', PHONE)).toBe('(11) 3456-7890');
    });

    it('a typed literal skips the optional digits before it', () => {
        expect(formatMask('1.', IP)).toBe('1.');
        expect(formatMask('192.168.0.1', IP)).toBe('192.168.0.1');
        expect(formatMask('10.0.0.254', IP)).toBe('10.0.0.254');
    });

    it('A takes letters and digits (old and Mercosul plates)', () => {
        expect(formatMask('abc1234', 'AAA-AAAA')).toBe('abc-1234');
        expect(formatMask('ABC1D23', 'AAA-AAAA')).toBe('ABC-1D23');
    });

});

describe('isMaskComplete and unmask', () => {

    it('complete only with every required slot filled; optional slots may stay empty', () => {
        expect(isMaskComplete('123.456.789-0', CPF)).toBe(false);
        expect(isMaskComplete('123.456.789-09', CPF)).toBe(true);
        expect(isMaskComplete('(11) 3456-7890', PHONE)).toBe(true);
        expect(isMaskComplete('1.2.3.4', IP)).toBe(true);
        expect(isMaskComplete('', CPF)).toBe(false);
    });

    it('unmask keeps letters and digits', () => {
        expect(unmask('(11) 98765-4321')).toBe('11987654321');
        expect(unmask('ABC-1D23')).toBe('ABC1D23');
    });

});

describe('formatNumber', () => {

    it('formats with Intl: currency, decimals, prefix and suffix', () => {
        expect(formatNumber(1234.5, { currency: 'BRL', locale: 'pt-BR' })).toBe(brl(1234.5));
        expect(formatNumber(1234.5, { locale: 'pt-BR' })).toBe('1.234,50');
        expect(formatNumber(3, { decimals: 1, suffix: ' kg', locale: 'pt-BR' })).toBe('3,0 kg');
        expect(formatNumber(5, { currency: 'JPY', locale: 'ja-JP' })).toBe(new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(5));
    });

    it('empty for null, undefined and non-finite numbers', () => {
        expect([formatNumber(null), formatNumber(undefined), formatNumber(Number.NaN)]).toEqual(['', '', '']);
    });

    it('digits 0-9 in any locale', () => {
        expect(formatNumber(12, { locale: 'ar-EG', decimals: 0 })).toBe('12');
    });

});

describe('field helpers', () => {
    let input: HTMLInputElement;

    function type(value: string, caret = value.length): void {
        input.value = value;
        input.setSelectionRange(caret, caret);
        input.dispatchEvent(new Event('input'));
    }

    function erase(inputType: 'deleteContentBackward' | 'deleteContentForward', caret: number): boolean {
        input.setSelectionRange(caret, caret);
        return input.dispatchEvent(new InputEvent('beforeinput', { inputType, cancelable: true }));
    }

    function compose(texts: string[]): void {
        for (const text of texts) {
            input.value = text;
            input.dispatchEvent(new InputEvent('input', { isComposing: true }));
        }
    }

    function inForm(defaultValue: string): HTMLFormElement {
        const form = document.createElement('form');
        form.append(input);
        document.body.append(form);
        input.defaultValue = defaultValue;
        return form;
    }

    beforeEach(() => {
        input = document.createElement('input');
        document.body.append(input);
        input.focus();
    });

    afterEach(() => {
        input.closest('form')?.remove();
        input.remove();
    });

    describe('createMask', () => {

        it('formats on input, sends the raw value and tells when it is complete', () => {
            const onChange = vi.fn();
            createMask(input, { pattern: CPF, onChange });
            type('1234567890');
            expect([input.value, onChange.mock.lastCall]).toEqual(['123.456.789-0', ['1234567890', { complete: false }]]);
            type('123.456.789-09');
            expect(onChange.mock.lastCall).toEqual(['12345678909', { complete: true }]);
            type('123.456.789-09x');
            expect([input.value, onChange.mock.calls.length]).toEqual(['123.456.789-09', 2]);
        });

        it('typing in the middle keeps the caret after the typed character', () => {
            createMask(input, { pattern: CPF, value: '12345678' });
            type('1203.456.78', 3);
            expect([input.value, input.selectionStart]).toEqual(['120.345.678', 3]);
        });

        it('typing a literal moves the caret past it', () => {
            createMask(input, { pattern: IP, keepMask: true });
            type('192.');
            expect([input.value, input.selectionStart]).toEqual(['192.', 4]);
        });

        it('a character the pattern drops does not move the caret', () => {
            createMask(input, { pattern: CPF, value: '123456' });
            type('123x.456', 4);
            expect([input.value, input.selectionStart]).toEqual(['123.456', 3]);
            type('１123.456', 1);
            expect([input.value, input.selectionStart]).toEqual(['123.456', 0]);
        });

        it('Backspace and Delete next to a literal remove the nearest digit', () => {
            createMask(input, { pattern: CPF, value: '123456' });
            expect(erase('deleteContentBackward', 4)).toBe(false);
            expect([input.value, input.selectionStart]).toEqual(['124.56', 2]);
            expect(erase('deleteContentForward', 3)).toBe(false);
            expect([input.value, input.selectionStart]).toEqual(['124.6', 3]);
            expect(erase('deleteContentBackward', 2)).toBe(true);
        });

        it('Backspace after a separator typed at the end is native', () => {
            createMask(input, { pattern: CPF });
            type('123.');
            expect(input.value).toBe('123.');
            expect(erase('deleteContentBackward', 4)).toBe(true);
        });

        it('paste of formatted or raw text', () => {
            createMask(input, { pattern: PHONE });
            type('(11) 98765-4321');
            expect(input.value).toBe('(11) 98765-4321');
            type('1134567890');
            expect(input.value).toBe('(11) 3456-7890');
        });

        it('digits of the literals are not part of the value', () => {
            const onChange = vi.fn();
            createMask(input, { pattern: '+55 (00) 00000-0000', onChange });
            type('11987654321');
            expect([input.value, onChange.mock.lastCall?.[0]]).toEqual(['+55 (11) 98765-4321', '11987654321']);
            type('+55 (11) 98765-4321');
            expect([input.value, onChange.mock.lastCall?.[0]]).toEqual(['+55 (11) 98765-4321', '11987654321']);
            type('5');
            expect(input.value).toBe('+55 (5');
        });

        it('keepMask sends the literals; uppercase applies before formatting', () => {
            const onChange = vi.fn();
            createMask(input, { pattern: 'AAA-AAAA', uppercase: true, keepMask: true, onChange });
            type('abc1d23');
            expect([input.value, onChange.mock.lastCall?.[0]]).toEqual(['ABC-1D23', 'ABC-1D23']);
        });

        it('uppercase keeps the caret when a letter grows (ß)', () => {
            createMask(input, { pattern: 'AAAAAA', uppercase: true });
            type('ßab', 1);
            expect([input.value, input.selectionStart]).toEqual(['SSAB', 2]);
        });

        it('inputmode by pattern, restored on destroy', () => {
            input.setAttribute('inputmode', 'tel');
            const mask = createMask(input, { pattern: CPF });
            expect(input.inputMode).toBe('numeric');
            mask.update({ pattern: 'AAA-AAAA' });
            expect(input.inputMode).toBe('text');
            mask.destroy();
            expect(input.getAttribute('inputmode')).toBe('tel');
            type('99');
            expect(input.value).toBe('99');
        });

        it('update calls onChange when the value or complete changes, not for the same value', () => {
            const onChange = vi.fn();
            const mask = createMask(input, { pattern: CPF, onChange });
            mask.update({ value: '1234567890' });
            expect([input.value, mask.value(), onChange.mock.calls.length]).toEqual(['123.456.789-0', '1234567890', 0]);
            mask.update({ value: '12345678909' });
            expect([mask.complete(), onChange.mock.lastCall]).toEqual([true, ['12345678909', { complete: true }]]);
            mask.update({ value: '123.456.789-09' });
            expect(onChange.mock.calls.length).toBe(1);
        });

        it('a new pattern that changes the value calls onChange', () => {
            const onChange = vi.fn();
            const mask = createMask(input, { pattern: 'AAA-AAAA', value: 'ABC1234', onChange });
            mask.update({ pattern: '000-0000' });
            expect([input.value, onChange.mock.lastCall]).toEqual(['123-4', ['1234', { complete: false }]]);
        });

        it('update compares with the value, not the text (IP without keepMask)', () => {
            const mask = createMask(input, { pattern: IP, onChange: value => mask.update({ value }) });
            type('10.0.');
            expect([input.value, mask.value()]).toEqual(['10.0.', '100']);
        });

        it('starts from the text of the field and follows the form reset', async () => {
            const form = inForm('123.456.789-09');
            const onChange = vi.fn();
            const mask = createMask(input, { pattern: CPF, onChange: value => {
                onChange(value, { complete: mask.complete() });
            } });
            expect([input.value, mask.value(), onChange.mock.calls.length]).toEqual(['123.456.789-09', '12345678909', 0]);
            type('123');
            form.reset();
            await vi.waitFor(() => {
                expect([input.value, mask.value(), onChange.mock.lastCall]).toEqual(['123.456.789-09', '12345678909', ['12345678909', { complete: true }]]);
            });
        });

        it('waits for the end of an IME composition', () => {
            createMask(input, { pattern: 'AAA-AAAA', uppercase: true });
            compose(['a', 'ab', 'abc']);
            expect(input.value).toBe('abc');
            input.dispatchEvent(new CompositionEvent('compositionend'));
            expect(input.value).toBe('ABC');
        });

        it('a beforeinput that cannot be canceled is left to the browser', () => {
            createMask(input, { pattern: CPF, value: '123456' });
            input.setSelectionRange(4, 4);
            input.dispatchEvent(new InputEvent('beforeinput', { inputType: 'deleteContentBackward', cancelable: false }));
            expect(input.value).toBe('123.456');
        });

    });

    describe('createNumberInput', () => {

        it('typing from the right, as cents', () => {
            const onChange = vi.fn();
            createNumberInput(input, { currency: 'BRL', locale: 'pt-BR', onChange });
            type('1');
            expect(input.value).toBe(brl(0.01));
            type(`${input.value}2`);
            type(`${input.value}3`);
            expect([input.value, onChange.mock.calls.map(call => call[0])]).toEqual([brl(1.23), [0.01, 0.12, 1.23]]);
        });

        it('Backspace over the separator removes a digit; only zeros left empties the field', () => {
            const onChange = vi.fn();
            const field = createNumberInput(input, { locale: 'pt-BR', value: 0.01, onChange });
            expect(input.value).toBe('0,01');
            expect(erase('deleteContentBackward', 2)).toBe(false);
            expect([input.value, input.selectionStart]).toEqual(['0,01', 1]);
            type('0,0', 3);
            expect([input.value, field.value(), onChange.mock.lastCall]).toEqual(['', null, [null]]);
        });

        it('an edit in the middle keeps the caret before the same digits on the right', () => {
            createNumberInput(input, { locale: 'pt-BR', value: 1234.56 });
            expect(input.value).toBe('1.234,56');
            type('1.2934,56', 4);
            expect([input.value, input.selectionStart]).toEqual(['12.934,56', 4]);
        });

        it('digits of prefix and suffix are not part of the value', () => {
            const field = createNumberInput(input, { locale: 'pt-BR', suffix: ' m2' });
            type('1');
            expect(input.value).toBe('0,01 m2');
            type('0,015 m2', 5);
            expect([field.value(), input.value, input.selectionStart]).toEqual([0.15, '0,15 m2', 4]);
            type('0,15 m29');
            expect(field.value()).toBe(1.59);
            expect(erase('deleteContentBackward', input.value.length)).toBe(false);
            expect(field.value()).toBe(0.15);
        });

        it('minus toggles the sign only with allowNegative, which asks for a keyboard with minus', () => {
            const plain = createNumberInput(input, { locale: 'pt-BR' });
            type('-123');
            expect([plain.value(), input.inputMode]).toEqual([1.23, 'decimal']);
            plain.destroy();
            const signed = createNumberInput(input, { locale: 'pt-BR', allowNegative: true });
            type('-123');
            expect([signed.value(), input.value, input.inputMode]).toEqual([-1.23, '-1,23', 'text']);
            type('-1,23-');
            expect(signed.value()).toBe(1.23);
        });

        it('decimals 0 types integers; inputmode by decimals; update with the same value is silent', () => {
            const onChange = vi.fn();
            const field = createNumberInput(input, { locale: 'pt-BR', decimals: 0, onChange });
            expect(input.inputMode).toBe('numeric');
            type('1500');
            expect([input.value, field.value()]).toEqual(['1.500', 1500]);
            field.update({ value: 2 });
            expect([input.value, onChange.mock.calls.length]).toEqual(['2', 1]);
        });

        it('update and the initial value are rounded and positive without allowNegative, and told', () => {
            const onChange = vi.fn();
            const field = createNumberInput(input, { locale: 'pt-BR', value: 1.234, onChange });
            expect([input.value, field.value(), onChange.mock.lastCall]).toEqual(['1,23', 1.23, [1.23]]);
            field.update({ value: -5 });
            expect([field.value(), onChange.mock.lastCall]).toEqual([5, [5]]);
            field.update({ value: 7 });
            expect(onChange.mock.calls.length).toBe(2);
        });

        it('refuses the digit past 15, the precision of a number; a larger value is null', () => {
            const onChange = vi.fn();
            const field = createNumberInput(input, { locale: 'pt-BR', decimals: 0, onChange });
            type('123456789012345');
            type('1234567890123456');
            expect([field.value(), input.value]).toEqual([123456789012345, '123.456.789.012.345']);
            field.update({ value: 1e17 });
            expect([field.value(), input.value, onChange.mock.lastCall]).toEqual([null, '', [null]]);
        });

        it('paste reads the decimal separator of the locale', () => {
            const field = createNumberInput(input, { locale: 'pt-BR' });
            const paste = (data: string): boolean => input.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertFromPaste', data, cancelable: true }));
            expect(paste('12,5')).toBe(false);
            expect([field.value(), input.value]).toEqual([12.5, '12,50']);
            paste('1.500');
            expect(field.value()).toBe(1500);
            paste('abc');
            expect(field.value()).toBe(1500);
        });

        it('starts from the text of the field and follows the form reset', async () => {
            const form = inForm('1234.5');
            const onChange = vi.fn();
            const field = createNumberInput(input, { locale: 'pt-BR', onChange });
            expect([input.value, field.value(), onChange.mock.calls.length]).toEqual(['1.234,50', 1234.5, 0]);
            type('1.234,509');
            form.reset();
            await vi.waitFor(() => {
                expect([input.value, field.value(), onChange.mock.lastCall]).toEqual(['1.234,50', 1234.5, [1234.5]]);
            });
        });

        it('waits for the end of an IME composition', () => {
            createNumberInput(input, { locale: 'pt-BR' });
            compose(['12']);
            expect(input.value).toBe('12');
            input.dispatchEvent(new CompositionEvent('compositionend'));
            expect(input.value).toBe('0,12');
        });

    });

});

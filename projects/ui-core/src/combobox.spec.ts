import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type ComboboxHandle, type ComboboxOptions, createCombobox, includesText } from './combobox';

interface City {
    id: string;
    name: string;
    state: string;
}

const CITIES: City[] = [
    { id: 'bsb', name: 'Brasília', state: 'DF' },
    { id: 'gyn', name: 'Goiânia', state: 'GO' },
    { id: 'sp', name: 'São Paulo', state: 'SP' },
    { id: 'cps', name: 'Campinas', state: 'SP' },
];

describe('includesText', () => {

    it('ignores case and accents', () => {
        expect([includesText('São Paulo', 'sao'), includesText('Goiânia', 'GOIANIA'), includesText(null, 'x')]).toEqual([true, true, false]);
    });

});

describe('createCombobox', () => {
    let form: HTMLFormElement;
    let field: HTMLDivElement;
    let input: HTMLInputElement;
    let combobox: ComboboxHandle<City>;

    function popup(): HTMLElement {
        return document.querySelector<HTMLElement>('.am-combobox-popup')!;
    }

    function options(): HTMLElement[] {
        return [...popup().querySelectorAll<HTMLElement>('[role="option"]')];
    }

    function texts(): string[] {
        return options().map(option => option.textContent ?? '');
    }

    function status(): string {
        return popup().querySelector('[role="status"]')!.textContent ?? '';
    }

    function isOpen(): boolean {
        return popup().hasAttribute('data-test-open');
    }

    function key(name: string, init: KeyboardEventInit = {}): KeyboardEvent {
        const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init });
        input.dispatchEvent(event);
        return event;
    }

    function type(text: string): void {
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function create(extra: Partial<ComboboxOptions<City>> = {}): ComboboxHandle<City> {
        combobox = createCombobox(input, { items: CITIES, label: city => city.name, value: city => city.id, ...extra });
        return combobox;
    }

    beforeAll(() => {
        const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
        proto['showPopover'] = function (this: HTMLElement): void {
            this.toggleAttribute('data-test-open', true);
        };
        proto['hidePopover'] = function (this: HTMLElement): void {
            this.removeAttribute('data-test-open');
        };
    });

    beforeEach(() => {
        form = document.createElement('form');
        field = document.createElement('div');
        field.className = 'am-combobox';
        input = document.createElement('input');
        input.id = 'city';
        const label = document.createElement('label');
        label.htmlFor = 'city';
        label.textContent = 'City';
        field.append(input);
        form.append(label, field);
        document.body.append(form);
        input.focus();
    });

    afterEach(() => {
        combobox.destroy();
        form.remove();
        vi.useRealTimers();
    });

    describe('list and keyboard', () => {

        it('the arrows follow the order on screen when the items do not come grouped', () => {
            const sorted = [CITIES[0], CITIES[3], CITIES[1], CITIES[2]];
            create({ items: sorted, group: city => city.state });
            key('ArrowDown');
            const visited: string[] = [];
            for (let i = 0; i < sorted.length; i++) {
                visited.push(document.getElementById(input.getAttribute('aria-activedescendant')!)!.textContent ?? '');
                key('ArrowDown');
            }
            expect(visited).toEqual(texts());
        });

        it('the label keeps a bold copy for the width; render replaces it', () => {
            create();
            key('ArrowDown');
            const label = options()[0].querySelector<HTMLElement>('.am-combobox-label')!;
            expect([label.textContent, label.dataset['amLabel']]).toEqual(['Brasília', 'Brasília']);
            combobox.destroy();
            create({ render: city => city.state });
            key('ArrowDown');
            expect(options()[0].querySelector('.am-combobox-label')).toBeNull();
        });

        it('enterkeyhint done unless the input has one; destroy gives the own one back', () => {
            create();
            expect(input.getAttribute('enterkeyhint')).toBe('done');
            combobox.destroy();
            expect(input.hasAttribute('enterkeyhint')).toBe(false);
            input.setAttribute('enterkeyhint', 'next');
            create();
            expect(input.getAttribute('enterkeyhint')).toBe('next');
        });

        it('arrow: on by default, off with load or arrow: false; destroy removes it', () => {
            create();
            const arrow = (): HTMLElement | null => field.querySelector('.am-combobox-arrow');
            expect(arrow()?.getAttribute('aria-hidden')).toBe('true');
            combobox.destroy();
            expect(arrow()).toBeNull();
            create({ load: async () => [] });
            expect(arrow()).toBeNull();
            combobox.destroy();
            create({ arrow: false });
            expect(arrow()).toBeNull();
            combobox.destroy();
            create({ load: async () => [], arrow: true });
            expect(arrow()).not.toBeNull();
        });

        it('without the .am-combobox wrapper it throws', () => {
            create();
            const loose = document.createElement('input');
            form.append(loose);
            let error: unknown = null;
            try {
                createCombobox(loose, { items: CITIES }).destroy();
            } catch (thrown) {
                error = thrown;
            }
            expect(String(error)).toMatch(/am-combobox/);
        });

        it('a disabled fieldset keeps the list closed', () => {
            const fieldset = document.createElement('fieldset');
            fieldset.disabled = true;
            form.append(fieldset);
            fieldset.append(field);
            create();
            combobox.open();
            expect(isOpen()).toBe(false);
        });

        it('combobox with listbox: expanded, controls and active option', () => {
            create();
            expect([input.getAttribute('role'), input.getAttribute('aria-expanded'), input.getAttribute('aria-controls')]).toEqual(['combobox', 'false', popup().querySelector('[role="listbox"]')!.id]);
            expect(popup().querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe('City');
            key('ArrowDown');
            expect([isOpen(), input.getAttribute('aria-expanded'), input.getAttribute('aria-activedescendant')]).toEqual([true, 'true', options()[0].id]);
            key('ArrowDown');
            key('ArrowDown');
            expect(input.getAttribute('aria-activedescendant')).toBe(options()[2].id);
            key('ArrowUp');
            expect(options()[1].hasAttribute('data-am-active')).toBe(true);
        });

        it('typing filters ignoring case and accents; empty shows the status', () => {
            create();
            type('sao');
            expect(texts()).toEqual(['São Paulo']);
            type('xyz');
            expect([texts(), status()]).toEqual([[], 'No results']);
        });

        it('search over two fields', () => {
            create({ search: (city, term) => includesText(city.name, term) || includesText(city.state, term) });
            type('sp');
            expect(texts()).toEqual(['São Paulo', 'Campinas']);
        });

        it('Enter chooses the active option without submitting; the field shows the label', () => {
            const onChange = vi.fn();
            create({ name: 'city', onChange });
            key('ArrowDown');
            key('ArrowDown');
            const enter = key('Enter');
            expect([enter.defaultPrevented, input.value, isOpen()]).toEqual([true, 'Goiânia', false]);
            expect(onChange.mock.lastCall).toEqual([[CITIES[1]], ['gyn']]);
            expect(new FormData(form).getAll('city')).toEqual(['gyn']);
            expect(key('Enter').defaultPrevented).toBe(false);
        });

        it('Enter or an arrow during IME composition is left to the IME', () => {
            const onChange = vi.fn();
            create({ onChange });
            key('ArrowDown');
            expect([key('Enter', { isComposing: true }).defaultPrevented, key('Enter', { keyCode: 229 }).defaultPrevented]).toEqual([false, false]);
            expect([onChange.mock.calls.length, isOpen()]).toEqual([0, true]);
        });

        it('waits for the end of an IME composition to filter', () => {
            create();
            input.value = 'sã';
            input.dispatchEvent(new InputEvent('input', { isComposing: true }));
            expect(isOpen()).toBe(false);
            input.dispatchEvent(new CompositionEvent('compositionend'));
            expect([isOpen(), texts()]).toEqual([true, ['São Paulo']]);
        });

        it('Escape closes only the list; with the list closed it is not taken', () => {
            create();
            key('ArrowDown');
            const escape = key('Escape');
            expect([escape.defaultPrevented, isOpen()]).toEqual([true, false]);
            expect(key('Escape').defaultPrevented).toBe(false);
        });

        it('pressing a button of the field keeps the focus in the input', () => {
            create({ multiple: true, values: ['bsb'] });
            const down = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
            field.querySelector('.am-combobox-chip button')!.dispatchEvent(down);
            expect(down.defaultPrevented).toBe(true);
        });

        it('a click keeps the focus in the input and chooses', () => {
            create();
            input.click();
            const option = options()[2];
            const down = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
            option.dispatchEvent(down);
            option.click();
            expect([down.defaultPrevented, input.value, document.activeElement]).toEqual([true, 'São Paulo', input]);
        });

        it('groups keep the order of their first item and are labelled', () => {
            create({ group: city => city.state });
            key('ArrowDown');
            const groups = [...popup().querySelectorAll('[role="group"]')];
            expect(groups.map(group => document.getElementById(group.getAttribute('aria-labelledby')!)!.textContent)).toEqual(['DF', 'GO', 'SP']);
            expect([...groups[2].querySelectorAll('[role="option"]')].map(option => option.textContent)).toEqual(['São Paulo', 'Campinas']);
        });

        it('render builds the option; string becomes text', () => {
            create({ render: city => `<b>${city.name}</b>` });
            key('ArrowDown');
            expect([options()[0].textContent, options()[0].querySelector('b')]).toEqual(['<b>Brasília</b>', null]);
        });

    });

    describe('single choice', () => {

        it('erasing the text clears the choice when clearable; otherwise the label comes back', () => {
            const onChange = vi.fn();
            create({ values: ['bsb'], onChange });
            type('');
            key('Escape');
            expect([combobox.values(), onChange.mock.lastCall]).toEqual([[], [[], []]]);
            combobox.destroy();
            const fixed = create({ values: ['bsb'], clearable: false });
            type('');
            key('Escape');
            expect([fixed.values(), input.value]).toEqual([['bsb'], 'Brasília']);
        });

        it('choosing after erasing the text keeps the new choice', () => {
            create({ values: ['bsb'] });
            type('');
            key('ArrowDown');
            key('Enter');
            expect([combobox.values(), input.value]).toEqual([['gyn'], 'Goiânia']);
        });

        it('a selection set by update after erasing the text survives the close', () => {
            create({ values: ['bsb'] });
            type('');
            combobox.update({ values: ['gyn'] });
            key('Escape');
            expect([combobox.values(), input.value]).toEqual([['gyn'], 'Goiânia']);
        });

        it('typed text that was not chosen goes back to the chosen label', () => {
            create({ values: ['gyn'] });
            type('cam');
            key('Escape');
            expect([input.value, combobox.values()]).toEqual(['Goiânia', ['gyn']]);
        });

        it('clear button: hidden while empty, clears and tells', () => {
            const onChange = vi.fn();
            create({ values: ['sp'], onChange });
            const clear = field.querySelector<HTMLButtonElement>('.am-combobox-clear')!;
            expect([clear.hidden, clear.getAttribute('aria-label')]).toEqual([false, 'Clear']);
            clear.click();
            expect([clear.hidden, input.value, onChange.mock.lastCall]).toEqual([true, '', [[], []]]);
        });

    });

    describe('multiple choice', () => {

        it('chips with a remove button; the list stays open with closeOnSelect false; choosing again removes', () => {
            const onChange = vi.fn();
            create({ multiple: true, closeOnSelect: false, chip: city => city.state, onChange });
            expect(popup().querySelector('[role="listbox"]')!.getAttribute('aria-multiselectable')).toBe('true');
            key('ArrowDown');
            key('Enter');
            key('ArrowDown');
            key('Enter');
            expect([isOpen(), onChange.mock.lastCall?.[1], [...field.querySelectorAll('.am-combobox-chip')].map(chip => chip.firstChild!.textContent)]).toEqual([true, ['bsb', 'gyn'], ['DF', 'GO']]);
            expect(options().map(option => option.getAttribute('aria-selected'))).toEqual(['true', 'true', 'false', 'false']);
            options()[0].click();
            expect(combobox.values()).toEqual(['gyn']);
            field.querySelector<HTMLButtonElement>('.am-combobox-chip button')!.click();
            expect([combobox.values(), document.activeElement]).toEqual([[], input]);
        });

        it('Backspace in the empty input removes the last chip', () => {
            create({ multiple: true, values: ['bsb', 'sp'] });
            expect(key('Backspace').defaultPrevented).toBe(true);
            expect(combobox.values()).toEqual(['bsb']);
            type('x');
            expect(key('Backspace').defaultPrevented).toBe(false);
        });

        it('one hidden input per value', () => {
            create({ multiple: true, name: 'cities', values: ['bsb', 'sp'] });
            expect(new FormData(form).getAll('cities')).toEqual(['bsb', 'sp']);
        });

    });

    describe('load', () => {

        it('waits for the delay and minLength; aborts the previous request; an old answer is ignored', async () => {
            vi.useFakeTimers();
            const calls: { term: string; signal: AbortSignal; answer: (cities: City[]) => void }[] = [];
            create({
                items: undefined,
                minLength: 2,
                load: (term, signal) => new Promise(answer => {
                    calls.push({ term, signal, answer });
                }),
            });
            type('s');
            expect([status(), calls.length]).toEqual(['Type 2 or more characters', 0]);
            type('sa');
            expect(status()).toBe('Loading…');
            await vi.advanceTimersByTimeAsync(299);
            expect(calls.length).toBe(0);
            await vi.advanceTimersByTimeAsync(1);
            type('sao');
            await vi.advanceTimersByTimeAsync(300);
            expect([calls.map(call => call.term), calls[0].signal.aborted, input.getAttribute('aria-expanded')]).toEqual([['sa', 'sao'], true, 'true']);
            calls[1].answer([CITIES[2]]);
            await vi.advanceTimersByTimeAsync(0);
            calls[0].answer([CITIES[3]]);
            await vi.advanceTimersByTimeAsync(0);
            expect([texts(), status()]).toEqual([['São Paulo'], '']);
        });

        it('an error becomes the status; destroy aborts', async () => {
            vi.useFakeTimers();
            let signal: AbortSignal | undefined;
            create({ items: undefined, load: () => Promise.reject(new Error('offline')) });
            type('x');
            await vi.advanceTimersByTimeAsync(300);
            expect(status()).toBe('Could not load the options');
            combobox.destroy();
            create({ items: undefined, load: (_term, aborted) => {
                signal = aborted;
                return new Promise(() => undefined);
            } });
            type('y');
            await vi.advanceTimersByTimeAsync(300);
            combobox.destroy();
            expect(signal?.aborted).toBe(true);
        });

    });

    describe('create', () => {

        it('offers the term unless a label matches it (accents and case); one item for repeated Enter', async () => {
            let finish: (city: City) => void = () => undefined;
            const make = vi.fn((term: string) => new Promise<City>(done => {
                finish = () => done({ id: term, name: term, state: '' });
            }));
            const onChange = vi.fn();
            create({ create: make, onChange });
            type('SAO PAULO');
            expect(texts()).toEqual(['São Paulo']);
            type('Palmas');
            expect(texts()).toEqual(['Add "Palmas"']);
            key('ArrowDown');
            key('Enter');
            key('Enter');
            await vi.waitFor(() => {
                expect(make).toHaveBeenCalled();
            });
            key('Enter');
            finish({ id: 'Palmas', name: 'Palmas', state: '' });
            await vi.waitFor(() => {
                expect(onChange).toHaveBeenCalled();
            });
            expect([make.mock.calls.length, onChange.mock.lastCall?.[1], input.value]).toEqual([1, ['Palmas'], 'Palmas']);
        });

    });

    describe('create, pending and failing', () => {

        it('a choice made while the item is being created wins; the new item still joins the list', async () => {
            let finish: (city: City) => void = () => undefined;
            const make = vi.fn(() => new Promise<City>(done => {
                finish = done;
            }));
            create({ create: make });
            type('Palmas');
            key('ArrowDown');
            key('Enter');
            await vi.waitFor(() => {
                expect(make).toHaveBeenCalled();
            });
            type('goi');
            key('Enter');
            finish({ id: 'pal', name: 'Palmas', state: 'TO' });
            await vi.waitFor(() => {
                type('palmas');
                expect(texts()).toEqual(['Palmas']);
            });
            expect(combobox.values()).toEqual(['gyn']);
        });

        it('a failing create shows the error until the next search', async () => {
            create({ create: () => Promise.reject(new Error('offline')) });
            type('Palmas');
            key('ArrowDown');
            key('Enter');
            await vi.waitFor(() => {
                expect(status()).toBe('Could not add the item');
            });
            type('Palma');
            expect([status(), texts()]).toEqual(['', ['Add "Palma"']]);
        });

    });

    describe('create against reset and load', () => {

        it('a form reset while the item is being created wins over it', async () => {
            let finish: (city: City) => void = () => undefined;
            const make = vi.fn(() => new Promise<City>(done => {
                finish = done;
            }));
            create({ values: ['bsb'], create: make });
            type('Palmas');
            key('ArrowDown');
            key('Enter');
            await vi.waitFor(() => {
                expect(make).toHaveBeenCalled();
            });
            form.reset();
            await vi.waitFor(() => {
                expect(input.value).toBe('Brasília');
            });
            finish({ id: 'pal', name: 'Palmas', state: 'TO' });
            await vi.waitFor(() => {
                type('palmas');
                expect(texts()).toEqual(['Palmas']);
            });
            expect(combobox.values()).toEqual(['bsb']);
        });

        it('a failing create keeps the loaded options', async () => {
            const load = (term: string): Promise<City[]> => {
                return Promise.resolve(CITIES.filter(city => includesText(city.name, term)));
            };
            create({ items: undefined, load, delay: 0, create: () => Promise.reject(new Error('offline')) });
            type('sa');
            await vi.waitFor(() => {
                expect(texts()).toEqual(['São Paulo', 'Add "sa"']);
            });
            key('ArrowDown');
            key('Enter');
            await vi.waitFor(() => {
                expect(status()).toBe('Could not add the item');
            });
            expect(texts()).toEqual(['São Paulo', 'Add "sa"']);
        });

    });

    describe('update and reset', () => {

        it('same values are silent; a value dropped by single choice is told', () => {
            const onChange = vi.fn();
            create({ onChange });
            combobox.update({ values: ['sp'] });
            expect([input.value, onChange.mock.calls.length]).toEqual(['São Paulo', 0]);
            combobox.update({ values: ['sp', 'bsb'] });
            expect(onChange.mock.lastCall?.[1]).toEqual(['sp']);
        });

        it('values not in the list wait for the items, silently', () => {
            const onChange = vi.fn();
            create({ items: [], values: ['cps'], name: 'city', onChange });
            expect([combobox.values(), input.value, new FormData(form).get('city')]).toEqual([['cps'], '', 'cps']);
            combobox.update({ items: CITIES });
            expect([combobox.selected(), input.value, onChange.mock.calls.length]).toEqual([[CITIES[3]], 'Campinas', 0]);
        });

        it('form reset goes back to the first choice and tells', async () => {
            const onChange = vi.fn();
            create({ values: ['bsb'], onChange });
            key('ArrowDown');
            key('ArrowDown');
            key('Enter');
            form.reset();
            await vi.waitFor(() => {
                expect([input.value, onChange.mock.lastCall?.[1]]).toEqual(['Brasília', ['bsb']]);
            });
        });

        it('disabled closes and does not open', () => {
            create({ values: ['bsb'] });
            key('ArrowDown');
            combobox.update({ disabled: true });
            key('ArrowDown');
            expect([isOpen(), field.querySelector<HTMLButtonElement>('.am-combobox-clear')!.disabled]).toEqual([false, true]);
        });

        it('a form reset after erasing the text keeps the first choice', async () => {
            create({ values: ['bsb'] });
            type('');
            form.reset();
            await vi.waitFor(() => {
                expect(input.value).toBe('Brasília');
            });
            expect(combobox.values()).toEqual(['bsb']);
        });

        it('update right after a form reset wins over it', () => {
            vi.useFakeTimers();
            create({ values: ['bsb'] });
            form.reset();
            combobox.update({ values: ['sp'] });
            vi.runAllTimers();
            expect([combobox.values(), input.value]).toEqual([['sp'], 'São Paulo']);
        });

        it('a disabled field does not submit its hidden inputs', () => {
            create({ values: ['bsb'], name: 'city' });
            combobox.update({ disabled: true });
            expect(new FormData(form).has('city')).toBe(false);
            combobox.update({ disabled: false });
            expect(new FormData(form).get('city')).toBe('bsb');
        });

        it('destroy restores the input and removes what it created', () => {
            input.setAttribute('autocomplete', 'address-level2');
            create({ multiple: true, name: 'cities' });
            combobox.destroy();
            expect([input.getAttribute('role'), input.getAttribute('autocomplete'), document.querySelector('.am-combobox-popup'), field.children.length]).toEqual([null, 'address-level2', null, 1]);
        });

    });


    it('select-like field keeps native validation and takes no text', () => {
        input.required = true;
        combobox = create({ searchable: false });
        expect(input.readOnly).toBe(false);
        expect(input.willValidate).toBe(true);
        expect(input.checkValidity()).toBe(false);
        input.dispatchEvent(Object.assign(new MouseEvent('pointerdown', { bubbles: true }), { pointerType: 'mouse' }));
        expect(input.getAttribute('inputmode')).toBe('none');
        const typing = new Event('beforeinput', { cancelable: true });
        input.dispatchEvent(typing);
        expect(typing.defaultPrevented).toBe(true);
    });
});

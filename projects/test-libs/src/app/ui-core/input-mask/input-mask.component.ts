import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { createMask, createNumberInput, formatMask, formatNumber, isMaskComplete } from '@alvaromarinho/ui-core/input-mask';
import type { MaskHandle, MaskOptions, NumberInputHandle, NumberInputOptions } from '@alvaromarinho/ui-core/input-mask';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { DemoCardComponent } from '../shared/demo-card.component';
import { PageIndexComponent } from '../shared/page-index.component';
import type { PageSection } from '../shared/page-index.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { SNIPPETS } from './input-mask.snippets';

interface MaskField {
    id: string;
    label: string;
    autocomplete: string;
    options: Omit<MaskOptions, 'onChange'>;
}

interface NumberField {
    id: string;
    label: string;
    options: Omit<NumberInputOptions, 'onChange'>;
}

interface MaskState {
    value: string;
    complete: boolean;
}

type Worst = 'junk' | 'long' | 'letters' | 'empty' | 'big' | 'negative' | 'tiny' | 'reset';

const CPF = '000.000.000-00';
const CNPJ = '00.000.000/0000-00';

@Component({
    selector: 'ui-input-mask-example',
    imports: [DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './input-mask.component.html'
})
export class InputMaskExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'mk-padroes', label: 'Padrões' },
        { id: 'mk-valor', label: 'Valor e unidade' },
        { id: 'mk-erro', label: 'Erro de campo' },
        { id: 'mk-codigo', label: 'Controle por código' },
        { id: 'mk-fora', label: 'Fora do campo' },
        { id: 'mk-pior', label: 'Pior caso' },
        { id: 'mk-teclado', label: 'Teclado' },
        { id: 'mk-opcoes', label: 'Opções e funções' },
    ];
    readonly fields: MaskField[] = [
        { id: 'cpf', label: 'CPF', autocomplete: 'off', options: { pattern: CPF } },
        { id: 'phone', label: 'Telefone (fixo ou celular)', autocomplete: 'tel-national', options: { pattern: '(00) 0000-0000||(00) 00000-0000' } },
        { id: 'cep', label: 'CEP', autocomplete: 'postal-code', options: { pattern: '00000-000' } },
        { id: 'plate', label: 'Placa (antiga ou Mercosul)', autocomplete: 'off', options: { pattern: 'AAA-AAAA', uppercase: true } },
        { id: 'serial', label: 'Série, valor com a máscara (keepMask)', autocomplete: 'off', options: { pattern: 'AA-0000-9', keepMask: true, uppercase: true } },
    ];
    readonly numbers: NumberField[] = [
        { id: 'price', label: 'Preço', options: { currency: 'BRL', locale: 'pt-BR', value: 1234.5 } },
        { id: 'area', label: 'Área do imóvel', options: { locale: 'pt-BR', suffix: ' m²' } },
        { id: 'weight', label: 'Peso (3 decimais)', options: { locale: 'pt-BR', decimals: 3, suffix: ' kg' } },
        { id: 'balance', label: 'Saldo (aceita negativo)', options: { currency: 'BRL', locale: 'pt-BR', allowNegative: true, value: -45.9 } },
    ];
    readonly errorFields: MaskField[] = [
        { id: 'cpf', label: 'CPF', autocomplete: 'off', options: { pattern: CPF } },
        { id: 'cep', label: 'CEP', autocomplete: 'postal-code', options: { pattern: '00000-000' } },
    ];
    readonly samples = [
        { code: `formatMask('11987654321', '(00) 0000-0000||(00) 00000-0000')`, result: formatMask('11987654321', '(00) 0000-0000||(00) 00000-0000') },
        { code: `formatMask('1234567', '00000-000')`, result: formatMask('1234567', '00000-000') },
        { code: `isMaskComplete('1234567', '00000-000')`, result: String(isMaskComplete('1234567', '00000-000')) },
        { code: `formatNumber(1234.5, { currency: 'BRL', locale: 'pt-BR' })`, result: formatNumber(1234.5, { currency: 'BRL', locale: 'pt-BR' }) },
        { code: `formatNumber(-0.5, { decimals: 1, suffix: ' °C', locale: 'pt-BR' })`, result: formatNumber(-0.5, { decimals: 1, suffix: ' °C', locale: 'pt-BR' }) },
        { code: `formatNumber(null)`, result: `'${formatNumber(null)}'` },
    ];

    values = signal<Record<string, MaskState>>({});
    numberValues = signal<Record<string, number | null>>({});

    errors = signal<Record<string, string>>({});
    sent = signal('');

    ctlLog = signal<string[]>([]);
    ctlPattern = signal(CPF);

    worstMask = signal<MaskState>({ value: '', complete: false });
    worstNumber = signal<number | null>(null);

    // ---------- ciclo de vida ----------

    private host = inject<ElementRef<HTMLElement>>(ElementRef);
    private handles: (MaskHandle | NumberInputHandle)[] = [];
    private errorState: Record<string, MaskState> = {};
    private ctlMask: MaskHandle | null = null;
    private worstMaskHandle: MaskHandle | null = null;
    private worstNumberHandle: NumberInputHandle | null = null;

    constructor() {
        afterNextRender(() => {
            this.fields.forEach(field => {
                this.handles.push(createMask(this.el(`mask-${field.id}`), {
                    ...field.options,
                    onChange: (value, { complete }) => {
                        this.values.update(values => ({ ...values, [field.id]: { value, complete } }));
                    },
                }));
            });
            this.numbers.forEach(field => {
                this.handles.push(createNumberInput(this.el(`mask-${field.id}`), {
                    ...field.options,
                    onChange: value => {
                        this.numberValues.update(values => ({ ...values, [field.id]: value }));
                    },
                }));
            });
            this.errorFields.forEach(field => {
                this.handles.push(createMask(this.el(`err-${field.id}`), {
                    ...field.options,
                    onChange: (value, { complete }) => {
                        this.errorState[field.id] = { value, complete };
                        if (complete && this.errors()[field.id]) {
                            this.setError(field.id, '');
                        }
                    },
                }));
            });
            this.ctlMask = createMask(this.el('ctl-field'), {
                pattern: CPF,
                onChange: (value, { complete }) => {
                    this.log(`onChange('${value}', { complete: ${complete} })`);
                },
            });
            this.worstMaskHandle = createMask(this.el('worst-mask'), {
                pattern: CPF,
                onChange: (value, { complete }) => {
                    this.worstMask.set({ value, complete });
                },
            });
            this.worstNumberHandle = createNumberInput(this.el('worst-number'), {
                currency: 'BRL',
                locale: 'pt-BR',
                onChange: value => {
                    this.worstNumber.set(value);
                },
            });
            this.handles.push(this.ctlMask, this.worstMaskHandle, this.worstNumberHandle);
        });
        inject(DestroyRef).onDestroy(() => {
            this.handles.forEach(handle => {
                handle.destroy();
            });
        });
    }

    // ---------- ações ----------

    validate(field: MaskField): boolean {
        const state = this.errorState[field.id];
        let message = '';
        if (!state || state.value === '') {
            message = `Informe o ${field.label}.`;
        } else if (!state.complete) {
            message = `${field.label} incompleto: confira os dígitos.`;
        }
        this.setError(field.id, message);
        return message === '';
    }

    submitErrors(event: Event): void {
        event.preventDefault();
        const invalid = this.errorFields.filter(field => !this.validate(field));
        if (invalid.length > 0) {
            this.sent.set('');
            this.el(`err-${invalid[0].id}`).focus();
        } else {
            this.sent.set('Enviado.');
        }
    }

    control(action: 'fill' | 'partial' | 'clear' | 'pattern' | 'read'): void {
        const mask = this.ctlMask;
        if (!mask) {
            return;
        }
        if (action === 'fill') {
            mask.update({ value: '12345678909' });
        } else if (action === 'partial') {
            mask.update({ value: '123456' });
        } else if (action === 'clear') {
            mask.update({ value: null });
        } else if (action === 'pattern') {
            const next = this.ctlPattern() === CPF ? CNPJ : CPF;
            this.ctlPattern.set(next);
            mask.update({ pattern: next });
            this.log(`update({ pattern: '${next}' })`);
        } else {
            this.log(`value() → '${mask.value()}', complete() → ${mask.complete()}`);
        }
    }

    worst(kind: Worst): void {
        const mask = this.worstMaskHandle;
        const number = this.worstNumberHandle;
        if (!mask || !number) {
            return;
        }
        const cases: Record<Worst, () => void> = {
            junk: () => mask.update({ value: 'cpf: 123.456.789-09 (ok?) !!' }),
            long: () => mask.update({ value: '123456789012345678' }),
            letters: () => mask.update({ value: 'abcdefghijk' }),
            empty: () => mask.update({ value: '' }),
            big: () => number.update({ value: 12345678901234567 }),
            negative: () => number.update({ value: -5 }),
            tiny: () => number.update({ value: 0.004 }),
            reset: () => {
                mask.update({ value: null });
                number.update({ value: null });
            },
        };
        cases[kind]();
    }

    // ---------- privados ----------

    private el(id: string): HTMLInputElement {
        return this.host.nativeElement.querySelector<HTMLInputElement>(`#${id}`) as HTMLInputElement;
    }

    private setError(id: string, message: string): void {
        this.errors.update(errors => ({ ...errors, [id]: message }));
    }

    private log(line: string): void {
        this.ctlLog.update(lines => [line, ...lines].slice(0, 5));
    }

}

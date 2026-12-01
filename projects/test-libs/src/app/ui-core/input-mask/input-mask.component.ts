import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { createMask, createNumberInput, formatMask, formatNumber } from '@alvaromarinho/ui-core/input-mask';
import type { MaskHandle, MaskOptions, NumberInputHandle } from '@alvaromarinho/ui-core/input-mask';
import { NgCollapseComponent } from 'ng-collapse';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { highlightCode } from '../shared/prism';

interface MaskField {
    id: string;
    label: string;
    autocomplete: string;
    options: Omit<MaskOptions, 'onChange'>;
}

@Component({
    selector: 'ui-input-mask-example',
    imports: [NgCollapseComponent, PageHeaderComponent, PageIntroComponent],
    templateUrl: './input-mask.component.html'
})
export class InputMaskExampleComponent {

    toggleCode = signal(false);
    readonly fields: MaskField[] = [
        { id: 'cpf', label: 'CPF', autocomplete: 'off', options: { pattern: '000.000.000-00' } },
        { id: 'phone', label: 'Telefone', autocomplete: 'tel-national', options: { pattern: '(00) 0000-0000||(00) 00000-0000' } },
        { id: 'cep', label: 'CEP', autocomplete: 'postal-code', options: { pattern: '00000-000' } },
        { id: 'plate', label: 'Placa (antiga ou Mercosul)', autocomplete: 'off', options: { pattern: 'AAA-AAAA', uppercase: true } },
    ];
    values = signal<Record<string, { value: string; complete: boolean; }>>({});
    price = signal<number | null>(1234.5);
    area = signal<number | null>(null);
    readonly samples = [
        { code: `formatMask('11987654321', '(00) 0000-0000||(00) 00000-0000')`, result: formatMask('11987654321', '(00) 0000-0000||(00) 00000-0000') },
        { code: `formatNumber(1234.5, { currency: 'BRL', locale: 'pt-BR' })`, result: formatNumber(1234.5, { currency: 'BRL', locale: 'pt-BR' }) },
    ];

    private host = inject<ElementRef<HTMLElement>>(ElementRef);
    private priceInput = viewChild.required<ElementRef<HTMLInputElement>>('priceInput');
    private areaInput = viewChild.required<ElementRef<HTMLInputElement>>('areaInput');
    private handles: (MaskHandle | NumberInputHandle)[] = [];

    constructor() {
        afterNextRender(() => {
            this.fields.forEach(field => {
                const input = this.host.nativeElement.querySelector<HTMLInputElement>(`#mask-${field.id}`);
                if (input) {
                    this.handles.push(createMask(input, {
                        ...field.options,
                        onChange: (value, { complete }) => {
                            this.values.update(values => ({ ...values, [field.id]: { value, complete } }));
                        },
                    }));
                }
            });
            this.handles.push(createNumberInput(this.priceInput().nativeElement, {
                currency: 'BRL',
                locale: 'pt-BR',
                value: this.price(),
                onChange: value => {
                    this.price.set(value);
                },
            }));
            this.handles.push(createNumberInput(this.areaInput().nativeElement, {
                locale: 'pt-BR',
                suffix: ' m²',
                onChange: value => {
                    this.area.set(value);
                },
            }));
            highlightCode();
        });
        inject(DestroyRef).onDestroy(() => {
            this.handles.forEach(handle => {
                handle.destroy();
            });
        });
    }

}

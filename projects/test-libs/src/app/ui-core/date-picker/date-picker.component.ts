import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { addDays, today } from '@alvaromarinho/ui-core/calendar-grid';
import { createDatePicker, formatValue, parseValue } from '@alvaromarinho/ui-core/date-picker';
import type { DatePickerHandle, DatePickerMode } from '@alvaromarinho/ui-core/date-picker';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { DemoCardComponent } from '../shared/demo-card.component';
import { PageIndexComponent } from '../shared/page-index.component';
import type { PageSection } from '../shared/page-index.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { SNIPPETS } from './date-picker.snippets';

interface LocaleOption {
    locale: string;
    label: string;
    firstDay?: 1 | 6 | 7;
}

interface Sample {
    text: string;
    label: string;
}

const LABELS = { previous: 'Anterior', next: 'Próximo', invalid: 'Data inválida', empty: 'Escolher', today: 'Hoje', close: 'Fechar' };
const LOCALES: LocaleOption[] = [
    { locale: 'pt-BR', label: 'Português (Brasil)' },
    { locale: 'en-US', label: 'English (US)' },
    { locale: 'ja-JP', label: '日本語' },
    { locale: 'th-TH', label: 'ไทย' },
    { locale: 'ar-EG', label: 'العربية (RTL)', firstDay: 6 },
];
const SAMPLES: Sample[] = [
    { text: '25/12/2026', label: '25/12/2026' },
    { text: '25122026', label: 'Só dígitos: 25122026' },
    { text: '29/02/2028', label: '29/02/2028 (bissexto)' },
    { text: '29/02/2027', label: '29/02/2027 (não existe)' },
    { text: '31/04/2026', label: '31/04/2026 (não existe)' },
    { text: '1/3/26', label: '1/3/26 (ano curto)' },
    { text: '٢٥/١٢/٢٠٢٦', label: 'Dígitos arábico-índicos' },
];

@Component({
    selector: 'ui-date-picker-example',
    imports: [DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './date-picker.component.html'
})
export class DatePickerExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'dp-modos', label: 'Data, mês e ano' },
        { id: 'dp-idioma', label: 'Idioma' },
        { id: 'dp-digitacao', label: 'Digitação' },
        { id: 'dp-formulario', label: 'Formulário' },
        { id: 'dp-sem-campo', label: 'Sem campo' },
        { id: 'dp-codigo', label: 'Controle por código' },
        { id: 'dp-modal', label: 'Dentro de um modal' },
        { id: 'dp-pior', label: 'Pior caso' },
        { id: 'dp-teclado', label: 'Teclado' },
        { id: 'dp-opcoes', label: 'Opções' },
    ];
    readonly locales = LOCALES;
    readonly samples = SAMPLES;

    date = signal('');
    dateInvalid = signal(false);
    month = signal('');
    year = signal('');

    localeIndex = signal(0);
    localeValue = signal('');

    typed = signal('');
    typedValue = signal('');
    typedInvalid = signal(false);
    typedParsed = signal('');

    formResult = signal('');

    filterMonth = signal('');
    filterDate = signal('');

    ctlValue = signal('');
    ctlInvalid = signal(false);
    ctlLog = signal<string[]>([]);

    modalValue = signal('');

    worstValue = signal('');
    worstInvalid = signal(false);

    private host = inject<ElementRef<HTMLElement>>(ElementRef);
    private pickers: DatePickerHandle[] = [];
    private localePicker: DatePickerHandle | null = null;
    private typedPicker: DatePickerHandle | null = null;
    private ctlPicker: DatePickerHandle | null = null;
    private worstPicker: DatePickerHandle | null = null;

    // ---------- ciclo de vida ----------

    constructor() {
        afterNextRender(() => {
            const day = today();
            const pair = (id: string): { input: HTMLInputElement; button: HTMLButtonElement; group: Element | null } => {
                const input = this.el<HTMLInputElement>(`#${id}`);
                const button = this.el<HTMLButtonElement>(`#${id}-btn`);
                return { input, button, group: button.closest('.input-group') };
            };

            const a = pair('dp-date');
            this.pickers.push(createDatePicker({
                input: a.input, button: a.button, popoverAfter: a.group,
                value: day, min: addDays(day, -15), max: addDays(day, 90), todayButton: true,
                locale: 'pt-BR', labels: { ...LABELS, open: 'Escolher data' },
                onChange: (value, { invalid }) => {
                    this.date.set(value);
                    this.dateInvalid.set(invalid);
                },
            }));
            const m = pair('dp-month');
            this.pickers.push(createDatePicker({
                mode: 'month', input: m.input, button: m.button, popoverAfter: m.group,
                value: day.slice(0, 7), todayButton: true, locale: 'pt-BR', labels: { ...LABELS, open: 'Escolher mês', invalid: 'Mês inválido', today: 'Este mês' },
                onChange: value => {
                    this.month.set(value);
                },
            }));
            const y = pair('dp-year');
            this.pickers.push(createDatePicker({
                mode: 'year', input: y.input, button: y.button, popoverAfter: y.group,
                todayButton: true, locale: 'pt-BR', labels: { ...LABELS, open: 'Escolher ano', invalid: 'Ano inválido', today: 'Este ano' },
                onChange: value => {
                    this.year.set(value);
                },
            }));

            this.buildLocale();

            const t = pair('dp-typed');
            this.typedPicker = createDatePicker({
                input: t.input, button: t.button, popoverAfter: t.group,
                locale: 'pt-BR', labels: { ...LABELS, open: 'Escolher data' },
                onChange: (value, { invalid }) => {
                    this.typedValue.set(value);
                    this.typedInvalid.set(invalid);
                },
            });
            t.input.addEventListener('input', () => {
                this.typed.set(t.input.value);
                this.typedParsed.set(parseValue(t.input.value, 'date', 'pt-BR') ?? 'null');
            });

            const f = pair('dp-form-date');
            this.pickers.push(createDatePicker({
                input: f.input, button: f.button, popoverAfter: f.group, name: 'entrega',
                locale: 'pt-BR', labels: { ...LABELS, open: 'Escolher data de entrega' },
            }));

            this.filterMonth.set(day.slice(0, 7));
            this.filterDate.set(day);
            this.pickers.push(
                createDatePicker({
                    mode: 'month', button: this.el<HTMLButtonElement>('#dp-filter-month'), value: day.slice(0, 7),
                    locale: 'pt-BR', labels: { ...LABELS, open: 'Mês do relatório' },
                    onChange: value => {
                        this.filterMonth.set(value);
                    },
                }),
                createDatePicker({
                    button: this.el<HTMLButtonElement>('#dp-filter-date'),
                    locale: 'pt-BR', labels: { ...LABELS, open: 'Dia do relatório', empty: 'Escolher o dia' },
                    onChange: value => {
                        this.filterDate.set(value);
                    },
                }),
            );

            const c = pair('dp-ctl');
            this.ctlPicker = createDatePicker({
                input: c.input, button: c.button, popoverAfter: c.group,
                value: day, locale: 'pt-BR', labels: { ...LABELS, open: 'Escolher data' },
                onChange: (value, { invalid }) => {
                    this.ctlValue.set(value);
                    this.ctlInvalid.set(invalid);
                    this.ctlLog.update(lines => [`onChange '${value}'${invalid ? ' (inválido)' : ''}`, ...lines].slice(0, 5));
                },
            });
            this.ctlValue.set(day);

            const d = pair('dp-modal-date');
            this.pickers.push(createDatePicker({
                input: d.input, button: d.button, popoverAfter: d.group,
                locale: 'pt-BR', labels: { ...LABELS, open: 'Escolher data' },
                onChange: value => {
                    this.modalValue.set(value);
                },
            }));

            const w = pair('dp-worst');
            this.worstPicker = createDatePicker({
                input: w.input, button: w.button, popoverAfter: w.group,
                value: day, locale: 'pt-BR', labels: { ...LABELS, open: 'Escolher data' },
                onChange: (value, { invalid }) => {
                    this.worstValue.set(value);
                    this.worstInvalid.set(invalid);
                },
            });
            this.worstValue.set(day);
        });
        inject(DestroyRef).onDestroy(() => {
            this.pickers.forEach(picker => {
                picker.destroy();
            });
            this.localePicker?.destroy();
            this.typedPicker?.destroy();
            this.ctlPicker?.destroy();
            this.worstPicker?.destroy();
        });
    }

    // ---------- ações ----------

    setLocale(select: HTMLSelectElement): void {
        this.localeIndex.set(Number(select.value));
        this.buildLocale();
    }

    typeSample(sample: Sample): void {
        const input = this.el<HTMLInputElement>('#dp-typed');
        input.value = sample.text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.focus();
    }

    submitForm(event: Event): void {
        event.preventDefault();
        const form = event.target as HTMLFormElement;
        const input = this.el<HTMLInputElement>('#dp-form-date');
        const entrega = new FormData(form).get('entrega');
        if (input.value === '') {
            this.formResult.set('Informe a data de entrega.');
            input.focus();
        } else if (this.pickers[3].invalid()) {
            this.formResult.set('Data inválida: corrija o texto.');
            input.focus();
        } else {
            this.formResult.set(`Enviado entrega=${entrega}`);
        }
    }

    resetForm(): void {
        this.formResult.set('');
    }

    ctl(action: string): void {
        const picker = this.ctlPicker;
        if (!picker) {
            return;
        }
        const day = today();
        switch (action) {
            case 'value':
                picker.update({ value: addDays(day, 30) });
                break;
            case 'limits':
                picker.update({ min: addDays(day, -7), max: addDays(day, 7) });
                break;
            case 'nolimits':
                picker.update({ min: null, max: null });
                break;
            case 'open':
                picker.open();
                break;
            case 'close':
                picker.close();
                break;
            case 'read':
                this.ctlLog.update(lines => [`value() '${picker.value()}' · invalid() ${picker.invalid()}`, ...lines].slice(0, 5));
                break;
        }
    }

    worst(action: string): void {
        const picker = this.worstPicker;
        if (!picker) {
            return;
        }
        const day = today();
        switch (action) {
            case 'first':
                picker.update({ value: '0001-01-01' });
                break;
            case 'last':
                picker.update({ value: '9999-12-31' });
                break;
            case 'inverted':
                picker.update({ min: addDays(day, 10), max: addDays(day, -10) });
                break;
            case 'outside':
                picker.update({ min: addDays(day, -5), max: addDays(day, 5), value: '2020-01-01' });
                break;
            case 'reset':
                picker.update({ min: null, max: null, value: day });
                break;
        }
    }

    format(value: string, mode: DatePickerMode): string {
        return value ? formatValue(value, mode, 'pt-BR') : '—';
    }

    openModal(dialog: HTMLDialogElement): void {
        dialog.showModal();
    }

    // ---------- montagem ----------

    private buildLocale(): void {
        this.localePicker?.destroy();
        const option = LOCALES[this.localeIndex()];
        const input = this.el<HTMLInputElement>('#dp-loc');
        const button = this.el<HTMLButtonElement>('#dp-loc-btn');
        input.value = '';
        this.localePicker = createDatePicker({
            input, button, popoverAfter: button.closest('.input-group'),
            value: today(), locale: option.locale, ...(option.firstDay ? { firstDay: option.firstDay } : {}),
            labels: { ...LABELS, open: 'Escolher data' },
            onChange: value => {
                this.localeValue.set(value);
            },
        });
        this.localeValue.set(today());
    }

    private el<T extends Element>(selector: string): T {
        return this.host.nativeElement.querySelector(selector) as T;
    }

}

import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { addDays, today } from '@alvaromarinho/ui-core/calendar-grid';
import { createDatePicker } from '@alvaromarinho/ui-core/date-picker';
import type { DatePickerHandle } from '@alvaromarinho/ui-core/date-picker';
import { NgCollapseComponent } from 'ng-collapse';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { highlightCode } from '../shared/prism';

const LABELS = { previous: 'Anterior', next: 'Próximo', invalid: 'Data inválida', empty: 'Escolher' };

@Component({
    selector: 'ui-date-picker-example',
    imports: [NgCollapseComponent, PageHeaderComponent, PageIntroComponent],
    templateUrl: './date-picker.component.html'
})
export class DatePickerExampleComponent {

    toggleCode = signal(false);
    date = signal('');
    dateInvalid = signal(false);
    month = signal('');
    year = signal('');
    filter = signal('');

    private dateInput = viewChild.required<ElementRef<HTMLInputElement>>('dateInput');
    private dateButton = viewChild.required<ElementRef<HTMLButtonElement>>('dateButton');
    private monthInput = viewChild.required<ElementRef<HTMLInputElement>>('monthInput');
    private monthButton = viewChild.required<ElementRef<HTMLButtonElement>>('monthButton');
    private yearInput = viewChild.required<ElementRef<HTMLInputElement>>('yearInput');
    private yearButton = viewChild.required<ElementRef<HTMLButtonElement>>('yearButton');
    private filterButton = viewChild.required<ElementRef<HTMLButtonElement>>('filterButton');
    private pickers: DatePickerHandle[] = [];

    constructor() {
        afterNextRender(() => {
            const day = today();
            this.date.set(day);
            this.month.set(day.slice(0, 7));
            this.filter.set(day.slice(0, 7));
            this.pickers = [
                createDatePicker({
                    input: this.dateInput().nativeElement,
                    button: this.dateButton().nativeElement,
                    popoverAfter: this.dateButton().nativeElement.closest('.input-group'),
                    value: day,
                    min: addDays(day, -15),
                    max: addDays(day, 90),
                    locale: 'pt-BR',
                    labels: { ...LABELS, open: 'Escolher data' },
                    onChange: (value, { invalid }) => {
                        this.date.set(value);
                        this.dateInvalid.set(invalid);
                    },
                }),
                createDatePicker({
                    mode: 'month',
                    input: this.monthInput().nativeElement,
                    button: this.monthButton().nativeElement,
                    popoverAfter: this.monthButton().nativeElement.closest('.input-group'),
                    value: day.slice(0, 7),
                    locale: 'pt-BR',
                    labels: { ...LABELS, open: 'Escolher mês', invalid: 'Mês inválido' },
                    onChange: value => {
                        this.month.set(value);
                    },
                }),
                createDatePicker({
                    mode: 'year',
                    input: this.yearInput().nativeElement,
                    button: this.yearButton().nativeElement,
                    popoverAfter: this.yearButton().nativeElement.closest('.input-group'),
                    locale: 'pt-BR',
                    labels: { ...LABELS, open: 'Escolher ano', invalid: 'Ano inválido' },
                    onChange: value => {
                        this.year.set(value);
                    },
                }),
                createDatePicker({
                    mode: 'month',
                    button: this.filterButton().nativeElement,
                    value: day.slice(0, 7),
                    locale: 'pt-BR',
                    labels: { ...LABELS, open: 'Mês do relatório' },
                    onChange: value => {
                        this.filter.set(value);
                    },
                }),
            ];
            highlightCode();
        });
        inject(DestroyRef).onDestroy(() => {
            this.pickers.forEach(picker => {
                picker.destroy();
            });
        });
    }

}

import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject, input, output, signal, viewChild } from '@angular/core';

let nextId = 0;

@Component({
    selector: 'ng-month-year-picker',
    standalone: true,
    templateUrl: './ng-month-year-picker.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    styleUrl: './ng-month-year-picker.component.css',
    host: {
        '(document:click)': 'closeOnOutsideClick($event)',
        '(keydown.escape)': 'closeOnEscape($event)',
    },
})
export class NgMonthYearPickerComponent {

    /** Texto exibido no botão. Se vazio, é derivado de `value` + `monthNames`. */
    readonly label = input<string>();
    readonly todayLabel = input('Hoje');
    readonly monthNames = input(['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']);
    readonly disabled = input(false);
    /** `YYYY-MM`. */
    readonly value = input('');
    readonly valueChange = output<string>();

    protected readonly showPicker = signal(false);
    protected readonly pickerYear = signal(new Date().getFullYear());
    protected readonly yearId = `ng-month-year-picker-year-${nextId++}`;

    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
    private readonly selectedYear = computed(() => parseInt(this.value()?.split('-')[0]) || 0);
    private readonly selectedMonth = computed(() => {
        const month = parseInt(this.value()?.split('-')[1]) || 0;
        return month >= 1 && month <= 12 ? month : 0;
    });

    protected readonly displayLabel = computed(() => {
        const label = this.label();
        if (label) return label;
        const year = this.selectedYear();
        const month = this.selectedMonth();
        if (!year || !month) return '';
        return `${this.monthNames()[month - 1]} ${year}`;
    });

    // O clique dentro do próprio componente não fecha; o de fora fecha, inclusive quando outro seletor abre.
    protected closeOnOutsideClick(event: Event): void {
        if (!this.element.nativeElement.contains(event.target as Node)) {
            this.showPicker.set(false);
        }
    }

    // O stopPropagation impede que o Esc feche também o modal onde o seletor está.
    protected closeOnEscape(event: Event): void {
        if (!this.showPicker()) return;
        event.preventDefault();
        event.stopPropagation();
        this.close();
    }

    protected toggle(): void {
        if (this.disabled()) return;
        // pickerYear só aparece com o picker aberto: sincroniza ao abrir, sem reagir a value enquanto aberto.
        if (!this.showPicker()) this.pickerYear.set(this.selectedYear() || new Date().getFullYear());
        this.showPicker.update(show => !show);
        if (this.showPicker()) afterNextRender(() => this.focusMonth(), { injector: this.injector });
    }

    protected changeYear(delta: number): void {
        this.pickerYear.update(year => year + delta);
    }

    protected select(monthIndex: number): void {
        const value = `${this.pickerYear()}-${String(monthIndex + 1).padStart(2, '0')}`;
        this.close();
        this.valueChange.emit(value);
    }

    protected selectToday(): void {
        const today = new Date();
        this.pickerYear.set(today.getFullYear());
        this.select(today.getMonth());
    }

    protected isSelected(monthIndex: number): boolean {
        return this.selectedYear() === this.pickerYear() && this.selectedMonth() === monthIndex + 1;
    }

    private close(): void {
        this.showPicker.set(false);
        this.trigger().nativeElement.focus();
    }

    private focusMonth(): void {
        const today = new Date();
        let index = 0;
        if (this.selectedMonth() && this.selectedYear() === this.pickerYear()) index = this.selectedMonth() - 1;
        else if (this.pickerYear() === today.getFullYear()) index = today.getMonth();
        this.element.nativeElement.querySelectorAll<HTMLButtonElement>('.month-btn')[index]?.focus();
    }

}

import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { addDays, addMonths, createCalendarGrid, today } from '@alvaromarinho/ui-core/calendar-grid';
import type { CalendarGridHandle } from '@alvaromarinho/ui-core/calendar-grid';
import { createCalendar } from '@alvaromarinho/ui-core/calendar';
import type { CalendarEvent, CalendarHandle } from '@alvaromarinho/ui-core/calendar';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { DemoCardComponent } from '../shared/demo-card.component';
import { PageIndexComponent } from '../shared/page-index.component';
import type { PageSection } from '../shared/page-index.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { SNIPPETS } from './calendar.snippets';

interface Visit extends CalendarEvent {
    id: number;
}

interface LocaleOption {
    locale: string;
    label: string;
    rtl: boolean;
}

const LABELS = { previous: 'Mês anterior', next: 'Próximo mês' };
const AGENDA_LABELS = {
    ...LABELS,
    count: (count: number) => (count === 1 ? '1 evento' : `${count} eventos`),
    empty: 'Nenhum evento neste dia',
    allDay: 'Dia todo',
};
const LOCALES: LocaleOption[] = [
    { locale: 'pt-BR', label: 'Português (Brasil)', rtl: false },
    { locale: 'en-US', label: 'English (US)', rtl: false },
    { locale: 'de-DE', label: 'Deutsch', rtl: false },
    { locale: 'ja-JP', label: '日本語', rtl: false },
    { locale: 'ar-EG', label: 'العربية (RTL)', rtl: true },
];

@Component({
    selector: 'ui-calendar-example',
    imports: [DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './calendar.component.html'
})
export class CalendarExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'cl-grade', label: 'Grade do mês' },
        { id: 'cl-eventos', label: 'Com eventos' },
        { id: 'cl-idioma', label: 'Idioma e semana' },
        { id: 'cl-render', label: 'Conteúdo do dia' },
        { id: 'cl-controle', label: 'Controle por código' },
        { id: 'cl-pior', label: 'Pior caso' },
        { id: 'cl-estreito', label: 'Contêiner estreito' },
        { id: 'cl-teclado', label: 'Teclado' },
        { id: 'cl-opcoes', label: 'Opções' },
    ];
    readonly locales = LOCALES;

    selected = signal('');
    clicked = signal('nenhum');
    range = signal('');
    maxPerDay = signal(3);
    localeIndex = signal(0);
    firstDay = signal(0);
    isRtl = computed(() => LOCALES[this.localeIndex()].rtl);
    renderPicked = signal('');
    controlValue = signal('');
    controlRange = signal('');
    controlLog = signal<string[]>([]);
    worstClicked = signal('nenhum');

    private gridRef = viewChild.required<ElementRef<HTMLElement>>('grid');
    private agendaRef = viewChild.required<ElementRef<HTMLElement>>('agenda');
    private localeRef = viewChild.required<ElementRef<HTMLElement>>('localeGrid');
    private renderRef = viewChild.required<ElementRef<HTMLElement>>('renderGrid');
    private controlRef = viewChild.required<ElementRef<HTMLElement>>('control');
    private worstRef = viewChild.required<ElementRef<HTMLElement>>('worst');
    private narrowRef = viewChild.required<ElementRef<HTMLElement>>('narrow');
    private grid: CalendarGridHandle | null = null;
    private agenda: CalendarHandle<Visit> | null = null;
    private localeGrid: CalendarGridHandle | null = null;
    private renderGrid: CalendarGridHandle | null = null;
    private control: CalendarHandle<Visit> | null = null;
    private worst: CalendarHandle<Visit> | null = null;
    private narrow: CalendarHandle<Visit> | null = null;
    private holidays = new Map<string, string>();

    // ---------- ciclo de vida ----------

    constructor() {
        afterNextRender(() => {
            const day = today();
            this.holidays = new Map([[addDays(day, 3), 'Feriado municipal'], [addDays(day, 9), 'Prazo da proposta'], [addDays(day, -2), 'Reunião geral']]);

            this.grid = createCalendarGrid(this.gridRef().nativeElement, {
                value: day,
                min: addDays(day, -30),
                max: addDays(day, 60),
                locale: 'pt-BR',
                labels: LABELS,
                onSelect: date => {
                    this.selected.set(date);
                    this.grid?.update({ value: date });
                },
            });
            this.selected.set(day);

            this.agenda = createCalendar<Visit>(this.agendaRef().nativeElement, {
                events: this.events(day),
                locale: 'pt-BR',
                labels: AGENDA_LABELS,
                maxPerDay: this.maxPerDay(),
                onEventClick: visit => {
                    this.clicked.set(visit.title);
                },
                onMonthChange: ({ first, last }) => {
                    this.range.set(`${first} a ${last}`);
                },
            });
            const { first, last } = this.agenda.range();
            this.range.set(`${first} a ${last}`);

            this.buildLocale();

            this.renderGrid = createCalendarGrid(this.renderRef().nativeElement, {
                value: day,
                locale: 'pt-BR',
                labels: LABELS,
                renderDay: date => this.dayMark(date),
                describeDay: date => this.holidays.get(date) ?? null,
                onSelect: date => {
                    this.renderPicked.set(this.holidays.get(date) ?? 'dia comum');
                    this.renderGrid?.update({ value: date });
                },
            });

            this.control = createCalendar<Visit>(this.controlRef().nativeElement, {
                value: addDays(day, 1),
                events: this.events(day),
                locale: 'pt-BR',
                labels: AGENDA_LABELS,
                onSelect: date => {
                    this.log(`select ${date}`);
                    this.syncControl();
                },
                onMonthChange: ({ month }) => {
                    this.log(`month ${month}`);
                    this.syncControl();
                },
            });
            this.syncControl();

            this.worst = createCalendar<Visit>(this.worstRef().nativeElement, {
                value: addDays(day, 2),
                events: this.worstEvents(day),
                locale: 'pt-BR',
                labels: AGENDA_LABELS,
                onEventClick: visit => {
                    this.worstClicked.set(visit.title);
                },
            });

            this.narrow = createCalendar<Visit>(this.narrowRef().nativeElement, {
                value: addDays(day, 3),
                events: this.events(day),
                locale: 'pt-BR',
                labels: AGENDA_LABELS,
            });
        });
        inject(DestroyRef).onDestroy(() => {
            this.grid?.destroy();
            this.agenda?.destroy();
            this.localeGrid?.destroy();
            this.renderGrid?.destroy();
            this.control?.destroy();
            this.worst?.destroy();
            this.narrow?.destroy();
        });
    }

    // ---------- ações ----------

    setMaxPerDay(input: HTMLInputElement): void {
        const value = Math.min(10, Math.max(1, Math.floor(Number(input.value)) || 1));
        input.value = String(value);
        this.maxPerDay.set(value);
        this.agenda?.destroy();
        this.agenda = createCalendar<Visit>(this.agendaRef().nativeElement, {
            events: this.events(today()),
            locale: 'pt-BR',
            labels: AGENDA_LABELS,
            maxPerDay: value,
            onEventClick: visit => {
                this.clicked.set(visit.title);
            },
            onMonthChange: ({ first, last }) => {
                this.range.set(`${first} a ${last}`);
            },
        });
    }

    setLocale(select: HTMLSelectElement): void {
        this.localeIndex.set(Number(select.value));
        this.buildLocale();
    }

    setFirstDay(select: HTMLSelectElement): void {
        this.firstDay.set(Number(select.value));
        this.buildLocale();
    }

    goToday(): void {
        this.control?.update({ value: today(), month: today().slice(0, 7) });
        this.syncControl();
    }

    goMonth(delta: number): void {
        if (this.control) {
            this.control.update({ month: addMonths(`${this.control.range().month}-01`, delta).slice(0, 7) });
            this.syncControl();
        }
    }

    goLeapDay(): void {
        this.control?.update({ value: '2028-02-29', month: '2028-02' });
        this.syncControl();
    }

    clearEvents(): void {
        this.control?.update({ events: [] });
    }

    restoreEvents(): void {
        this.control?.update({ events: this.events(today()) });
    }

    goEmptyMonth(): void {
        this.worst?.update({ month: addMonths(`${today().slice(0, 7)}-01`, 6).slice(0, 7) });
    }

    goWorstMonth(): void {
        this.worst?.update({ month: today().slice(0, 7), value: today() });
    }

    // ---------- montagem ----------

    private buildLocale(): void {
        this.localeGrid?.destroy();
        const option = LOCALES[this.localeIndex()];
        const first = this.firstDay();
        this.localeGrid = createCalendarGrid(this.localeRef().nativeElement, {
            value: today(),
            locale: option.locale,
            ...(first > 0 ? { firstDay: first as 1 | 2 | 3 | 4 | 5 | 6 | 7 } : {}),
            labels: LABELS,
            onSelect: date => {
                this.localeGrid?.update({ value: date });
            },
        });
    }

    private syncControl(): void {
        if (this.control) {
            this.controlValue.set(this.control.value());
            const { first, last, month } = this.control.range();
            this.controlRange.set(`${month} (${first} a ${last})`);
        }
    }

    private log(line: string): void {
        this.controlLog.update(lines => [line, ...lines].slice(0, 5));
    }

    private dayMark(date: string): Node | null {
        if (!this.holidays.has(date)) {
            return null;
        }
        const mark = document.createElement('span');
        mark.className = 'demo-cal-dot';
        return mark;
    }

    private events(day: string): Visit[] {
        return [
            { id: 1, start: `${day}T09:00`, end: `${day}T10:30`, title: 'Reunião de equipe', description: 'Sala 2', color: '#198754' },
            { id: 2, start: `${day}T14:00`, title: 'Entrega do pedido' },
            { id: 3, start: addDays(day, 2), title: 'Feriado', color: '#dc3545' },
            { id: 4, start: addDays(day, 5), end: addDays(day, 7), title: 'Treinamento' },
            { id: 5, start: `${addDays(day, 10)}T08:00`, title: 'Revisão do contrato' },
            { id: 6, start: `${addDays(day, 10)}T10:00`, title: 'Ligação com cliente' },
            { id: 7, start: `${addDays(day, 10)}T15:00`, title: 'Visita técnica' },
            { id: 8, start: `${addDays(day, 10)}T17:00`, title: 'Fechamento do mês' },
            { id: 9, start: addDays(day, -4), title: 'Auditoria', color: '#6f42c1' },
        ];
    }

    private worstEvents(day: string): Visit[] {
        const many: Visit[] = Array.from({ length: 12 }, (_, index) => ({
            id: 100 + index,
            start: `${day}T${String(7 + index).padStart(2, '0')}:00`,
            title: `Compromisso ${index + 1}`,
        }));
        return [
            ...many,
            { id: 200, start: addDays(day, 3), end: addDays(day, 40), title: 'Projeto longo que atravessa a virada do mês', color: '#0d6efd' },
            { id: 201, start: `${addDays(day, 4)}T09:00`, title: 'Reunião com um título muito comprido que precisa quebrar a linha sem estourar a célula nem a lista', description: 'Descrição também longa, para conferir a quebra de linha dentro do botão do evento.' },
            { id: 202, start: addDays(day, 4), title: 'Evento de dia inteiro' },
        ];
    }

}

import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { addDays, today } from '@alvaromarinho/ui-core/calendar-grid';
import { createWeekGrid } from '@alvaromarinho/ui-core/week-grid';
import type { BreakHour, WeekGridHandle, WeekGridOptions, WeekGridView } from '@alvaromarinho/ui-core/week-grid';
import type { CalendarEvent } from '@alvaromarinho/ui-core/calendar';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { DemoCardComponent } from '../shared/demo-card.component';
import { PageIndexComponent } from '../shared/page-index.component';
import type { PageSection } from '../shared/page-index.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { SNIPPETS } from './week-grid.snippets';

type WorstKind = 'empty' | 'loading' | 'slot' | 'start' | 'end' | 'breaks' | 'crowd' | 'reset';

const LABELS = { previous: 'Anterior', next: 'Próximo', today: 'Hoje', allDay: 'Dia todo', loading: 'Carregando…', time: 'Hora' };
const WORST_NOTES: Partial<Record<WorstKind, string>> = {
    loading: 'A grade dá lugar ao aviso de carregamento, no fluxo da página.',
    slot: 'slotMinutes 17 não divide 1440: o componente usa 30 minutos e avisa no console. A grade fica igual à normal.',
    start: 'startHour "8:00" não bate com um horário (falta o zero): o componente usa 00:00 e avisa no console: a grade passa a começar à meia-noite.',
    end: 'endHour "25:00" não existe: o componente usa 24:00 e avisa no console: a grade vai até a meia-noite.',
    breaks: 'Das três faixas, só 10:00–11:00 vale (aparece hachurada). 12:10 não está num horário e 15:00–14:00 começa depois do fim: as duas são ignoradas, com aviso no console.',
    crowd: 'Dez eventos no mesmo horário ficam lado a lado, cada um com um décimo da largura.',
};

@Component({
    selector: 'ui-week-grid-example',
    imports: [DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './week-grid.component.html'
})
export class WeekGridExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'sg-semana', label: 'Semana e dia' },
        { id: 'sg-horario', label: 'Faixa, passo e pausa' },
        { id: 'sg-eventos', label: 'Eventos' },
        { id: 'sg-codigo', label: 'Controle por código' },
        { id: 'sg-pior', label: 'Pior caso' },
        { id: 'sg-teclado', label: 'Teclado' },
        { id: 'sg-api', label: 'Opções e funções' },
    ];
    readonly slotOptions = [15, 30, 60];
    readonly worstKinds: { kind: WorstKind; label: string }[] = [
        { kind: 'empty', label: 'Sem eventos' },
        { kind: 'loading', label: 'Carregando' },
        { kind: 'slot', label: 'Passo de 17 min' },
        { kind: 'start', label: 'Início "8:00"' },
        { kind: 'end', label: 'Fim "25:00"' },
        { kind: 'breaks', label: 'Pausa inválida' },
        { kind: 'crowd', label: 'Dez eventos juntos' },
        { kind: 'reset', label: 'Voltar ao normal' },
    ];

    view = signal<WeekGridView>('week');
    businessHours = signal(true);
    lunch = signal(true);
    slotMinutes = signal(30);
    codeView = signal<WeekGridView>('week');
    codeRange = signal('');
    log = signal<string[]>([]);
    worstLabel = signal('Normal');
    worstNote = signal('');

    private readonly now = today();
    private readonly lunchBreak: BreakHour[] = [{ start: '12:00', end: '13:00' }];
    private codeStart = this.now;
    private readonly agenda: CalendarEvent[] = [
        this.event(0, '09:00', '10:30', 'Reunião', '#0d6efd'),
        this.event(0, '14:00', '15:00', 'Revisão', '#fd7e14'),
        this.event(1, '08:30', '09:30', 'Dentista', '#d63384'),
        this.event(2, '10:00', '12:00', 'Treino', '#20c997'),
        this.event(-1, '15:00', '17:00', 'Entrega', '#6f42c1'),
        this.span(-1, '11:00', 1, '09:00', 'Congresso (3 dias)', '#198754'),
    ];
    private readonly overlaps: CalendarEvent[] = [
        this.event(0, '09:00', '12:00', 'A', '#0d6efd'),
        this.event(0, '10:00', '11:00', 'B', '#198754'),
        this.event(0, '10:30', '12:30', 'C', '#fd7e14'),
        this.event(0, '11:00', '11:30', 'D', '#d63384'),
        this.event(0, '14:00', '15:00', 'E', '#6f42c1'),
        this.event(0, '14:00', '15:00', 'F', '#20c997'),
        this.span(-1, '11:00', 1, '09:00', 'Congresso (3 dias)', '#198754'),
        { start: `${addDays(this.now, 1)}T19:00`, end: `${addDays(this.now, 3)}T10:00`, title: 'Viagem (começa às 19:00, fora da faixa)', color: '#6f42c1' },
        { start: addDays(this.now, -1), end: addDays(this.now, 0), title: 'Feriado municipal', color: '#dc3545' },
        { start: `${addDays(this.now, 2)}T06:00`, end: `${addDays(this.now, 2)}T09:00`, title: 'Plantão que começa antes das 07:00', color: '#0dcaf0' },
        { start: `${addDays(this.now, 2)}T12:30`, end: `${addDays(this.now, 2)}T13:30`, title: 'Fim depois das 13:00', color: '#ffc107' },
        { start: `${addDays(this.now, -2)}T12:00`, end: `${addDays(this.now, -2)}T12:30`, title: 'Evento dentro da pausa', color: '#198754' },
        { start: `${addDays(this.now, -1)}T10:00`, title: '<b>Título</b> com HTML', color: '#0dcaf0', description: 'Aparece como texto' },
    ];
    private readonly workday: CalendarEvent[] = [
        this.event(0, '09:00', '10:30', 'Reunião', '#0d6efd'),
        this.event(0, '13:00', '14:00', 'Atendimento', '#198754'),
        this.event(0, '15:00', '16:00', 'Revisão', '#fd7e14'),
    ];
    private handles: WeekGridHandle<CalendarEvent>[] = [];
    private weekRef = viewChild.required<ElementRef<HTMLElement>>('week');
    private hoursRef = viewChild.required<ElementRef<HTMLElement>>('hours');
    private eventsRef = viewChild.required<ElementRef<HTMLElement>>('eventsGrid');
    private codeRef = viewChild.required<ElementRef<HTMLElement>>('code');
    private worstRef = viewChild.required<ElementRef<HTMLElement>>('worst');
    private legendRef = viewChild.required<ElementRef<HTMLElement>>('legend');
    private weekHandle?: WeekGridHandle<CalendarEvent>;
    private hoursHandle?: WeekGridHandle<CalendarEvent>;
    private codeHandle?: WeekGridHandle<CalendarEvent>;
    private worstHandle?: WeekGridHandle<CalendarEvent>;

    // ---------- ciclo de vida ----------

    constructor() {
        afterNextRender(() => {
            const legend = this.legendRef().nativeElement;
            this.weekHandle = this.make(this.weekRef(), { events: this.agenda, startHour: '07:00', endHour: '19:00', header: legend, onSlotClick: slot => this.record(`horário livre ${slot.day} ${slot.time}`), onEventClick: event => this.record(`evento ${event.title}`) });
            this.hoursHandle = this.make(this.hoursRef(), { events: this.workday, view: 'day', startHour: '07:00', endHour: '17:00', breakHours: this.lunchBreak });
            this.make(this.eventsRef(), { events: this.overlaps, startHour: '07:00', endHour: '13:00', breakHours: this.lunchBreak, onEventClick: event => this.record(`evento ${event.title}`) });
            this.codeHandle = this.make(this.codeRef(), {
                events: this.agenda,
                showButtons: false,
                onRangeChange: range => this.codeRange.set(`${range.start} a ${range.end}`),
            });
            this.codeRange.set(this.rangeText(this.codeHandle));
            this.worstHandle = this.make(this.worstRef(), { events: [], startHour: '07:00', endHour: '19:00' });
        });
        inject(DestroyRef).onDestroy(() => {
            for (const handle of this.handles) {
                handle.destroy();
            }
        });
    }

    // ---------- ações ----------

    setView(view: WeekGridView): void {
        this.view.set(view);
        this.weekHandle?.update({ view });
    }

    toggleHours(): void {
        this.businessHours.update(on => !on);
        this.applyHours();
    }

    toggleLunch(): void {
        this.lunch.update(on => !on);
        this.applyHours();
    }

    setSlot(event: Event): void {
        this.slotMinutes.set(Number((event.target as HTMLSelectElement).value));
        this.applyHours();
    }

    setCodeView(view: WeekGridView): void {
        this.codeView.set(view);
        this.codeHandle?.update({ view });
    }

    codeJump(days: number): void {
        this.codeStart = addDays(this.codeStart, days);
        this.codeHandle?.update({ start: this.codeStart });
    }

    codeToday(): void {
        this.codeStart = this.now;
        this.codeHandle?.update({ start: this.now });
    }

    setWorst(kind: WorstKind): void {
        this.worstLabel.set(this.worstKinds.find(item => item.kind === kind)!.label);
        this.worstNote.set(WORST_NOTES[kind] ?? '');
        const base = { events: [] as CalendarEvent[], loading: false, slotMinutes: 30, startHour: '07:00', endHour: '19:00', breakHours: [] as BreakHour[] };
        const crowd = Array.from({ length: 10 }, (_, index) => this.event(0, '10:00', '11:00', `E${index + 1}`, '#0d6efd'));
        const changes: Record<WorstKind, Partial<typeof base>> = {
            empty: {},
            loading: { loading: true, events: this.agenda },
            slot: { slotMinutes: 17, events: this.agenda },
            start: { startHour: '8:00', events: this.agenda },
            end: { endHour: '25:00', events: this.agenda },
            breaks: { breakHours: [{ start: '12:10', end: '13:00' }, { start: '15:00', end: '14:00' }, { start: '10:00', end: '11:00' }], events: this.agenda },
            crowd: { events: crowd },
            reset: { events: this.agenda },
        };
        this.worstHandle?.update({ ...base, ...changes[kind] });
    }

    // ---------- interno ----------

    private make(ref: ElementRef<HTMLElement>, options: WeekGridOptions<CalendarEvent>): WeekGridHandle<CalendarEvent> {
        const handle = createWeekGrid<CalendarEvent>(ref.nativeElement, { locale: 'pt-BR', labels: LABELS, ...options });
        this.handles.push(handle);
        return handle;
    }

    private applyHours(): void {
        this.hoursHandle?.update({
            startHour: this.businessHours() ? '07:00' : '00:00',
            endHour: this.businessHours() ? '17:00' : '24:00',
            slotMinutes: this.slotMinutes(),
            breakHours: this.lunch() ? this.lunchBreak : [],
        });
    }

    private record(line: string): void {
        this.log.update(lines => [line, ...lines].slice(0, 5));
    }

    private rangeText(handle: WeekGridHandle<CalendarEvent>): string {
        const range = handle.range();
        return `${range.start} a ${range.end}`;
    }

    private span(fromOffset: number, from: string, toOffset: number, to: string, title: string, color: string): CalendarEvent {
        return { start: `${addDays(this.now, fromOffset)}T${from}`, end: `${addDays(this.now, toOffset)}T${to}`, title, color };
    }

    private event(offset: number, from: string, to: string, title: string, color: string): CalendarEvent {
        const day = addDays(this.now, offset);
        return { start: `${day}T${from}`, end: `${day}T${to}`, title, color };
    }

}

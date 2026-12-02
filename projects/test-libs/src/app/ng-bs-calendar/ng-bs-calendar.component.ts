import { Component, signal, viewChild } from '@angular/core';
import dayjs from 'dayjs';
import { BreakHour, CalendarData, CalendarView, NgBsCalendarComponent } from 'ng-bs-calendar';
import { PageHeaderComponent } from '../shared/page-header/page-header.component';
import { DemoCardComponent } from '../ui-core/shared/demo-card.component';
import { PageIndexComponent } from '../ui-core/shared/page-index.component';
import type { PageSection } from '../ui-core/shared/page-index.component';
import { PageIntroComponent } from '../ui-core/shared/page-intro.component';
import { SNIPPETS } from './ng-bs-calendar.snippets';

type WorstKind = 'empty' | 'null' | 'loading' | 'slot' | 'start' | 'end' | 'breaks' | 'crowd' | 'longspan' | 'reset';

interface Worst {
    data: CalendarData[] | null;
    loading: boolean;
    slotMinutes: number;
    startHour: string;
    endHour: string;
    breakHours: BreakHour[];
}

const at = (offset: number, time: string): string => `${dayjs().add(offset, 'day').format('YYYY-MM-DD')}T${time}:00`;

const event = (id: number, title: string, color: string, offset: number, start: string, end: string, endOffset = offset): CalendarData => ({
    id, title, color, start: at(offset, start), end: at(endOffset, end),
});

// Entrada inválida cai no padrão, e a grade não muda: a nota diz o que o componente fez.
const WORST_NOTES: Partial<Record<WorstKind, string>> = {
    loading: 'A grade dá lugar ao indicador de carregamento.',
    slot: 'slotMinutes 17 não divide 1440: o componente usa 30 minutos e avisa no console. A grade fica igual à normal.',
    start: 'startHour "8:00" não bate com um slot (falta o zero): o componente usa 00:00 e avisa no console. A grade fica igual à normal.',
    end: 'endHour "25:00" não existe: o componente usa 24:00 e avisa no console. A grade fica igual à normal.',
    breaks: 'Das três faixas, só 10:00–11:00 vale (aparece hachurada). 12:10 não bate com um slot e 15:00–14:00 tem início depois do fim: as duas são ignoradas, com aviso no console.',
};

const BASE: Worst = { data: [], loading: false, slotMinutes: 30, startHour: '00:00', endHour: '24:00', breakHours: [] };

@Component({
    selector: 'bs-calendar-example',
    imports: [DemoCardComponent, NgBsCalendarComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './ng-bs-calendar.component.html'
})
export class BsCalendarExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'cal-visao', label: 'Semana e dia' },
        { id: 'cal-horario', label: 'Faixa de horário e slot' },
        { id: 'cal-eventos', label: 'Eventos' },
        { id: 'cal-codigo', label: 'Navegação por código' },
        { id: 'cal-pior', label: 'Pior caso' },
        { id: 'cal-teclado', label: 'Teclado' },
        { id: 'cal-api', label: 'Entradas e saídas' },
    ];

    readonly slotOptions = [10, 15, 20, 30, 60];
    readonly lunchBreak: BreakHour[] = [{ start: '12:00', end: '13:00' }];
    readonly noBreak: BreakHour[] = [];
    readonly worstKinds: { kind: WorstKind; label: string }[] = [
        { kind: 'empty', label: 'Sem eventos' },
        { kind: 'null', label: 'Dados nulos' },
        { kind: 'loading', label: 'Carregando' },
        { kind: 'slot', label: 'Slot de 17 min' },
        { kind: 'start', label: 'Início "8:00"' },
        { kind: 'end', label: 'Fim "25:00"' },
        { kind: 'breaks', label: 'Pausa inválida' },
        { kind: 'crowd', label: 'Dez eventos juntos' },
        { kind: 'longspan', label: 'Evento de cinco dias' },
        { kind: 'reset', label: 'Voltar ao normal' },
    ];

    readonly now = dayjs().format('YYYY-MM-DD');
    readonly tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD');
    readonly yesterday = dayjs().subtract(1, 'day').format('YYYY-MM-DD');

    // Sem evento dentro da pausa de 12:00 às 13:00, para a faixa aparecer inteira.
    readonly workday: CalendarData[] = [
        event(1, 'Reunião', '#0d6efd', 0, '09:00', '10:30'),
        event(2, 'Atendimento', '#198754', 0, '13:00', '14:00'),
        event(3, 'Revisão', '#fd7e14', 0, '15:00', '16:00'),
    ];

    readonly agenda: CalendarData[] = [
        { ...event(1, 'Reunião', '#0d6efd', 0, '09:00', '10:30'), description: 'Sala 2' },
        event(2, 'Almoço', '#198754', 0, '12:00', '13:00'),
        event(3, 'Revisão', '#fd7e14', 0, '15:00', '16:00'),
        event(4, 'Dentista', '#d63384', -1, '08:30', '09:30'),
        event(5, 'Treino', '#20c997', -1, '18:00', '19:00'),
        event(6, 'Entrega', '#6f42c1', 1, '14:00', '17:00'),
    ];

    readonly overlaps: CalendarData[] = [
        event(1, 'A', '#0d6efd', 0, '09:00', '12:00'),
        event(2, 'B', '#198754', 0, '10:00', '11:00'),
        event(3, 'C', '#fd7e14', 0, '10:30', '12:30'),
        event(4, 'D', '#d63384', 0, '11:00', '11:30'),
        event(5, 'Viagem', '#6f42c1', -1, '19:00', '21:00', 1),
        event(6, 'Seminário', '#20c997', 1, '09:00', '18:00'),
        event(7, 'Curto', '#dc3545', 1, '10:00', '10:30'),
        event(8, 'Zero minuto', '#6c757d', 0, '16:00', '16:00'),
        { ...event(9, 'Título longo que não cabe na coluna de um dia', '#ffc107', 0, '14:00', '15:30'), description: 'Descrição com <b>HTML</b> aparece como texto' },
        event(10, '<b>Título</b> com HTML', '#0dcaf0', -1, '13:00', '14:30'),
    ];

    lastEvent = signal('');

    view = signal<CalendarView>('week');
    log = signal<string[]>([]);

    businessHours = signal(false);
    slotMinutes = signal(30);
    lunch = signal(false);

    codeView = signal<CalendarView>('week');
    codeStart = signal(this.now);
    readonly codeCalendar = viewChild<NgBsCalendarComponent>('codeCalendar');

    worst = signal<Worst>(BASE);
    worstLabel = signal('Normal');
    worstNote = signal('');

    // ---------- ações ----------

    setView(view: CalendarView): void {
        this.view.set(view);
    }

    record(name: string, payload: unknown): void {
        this.log.update(lines => [`${name} ${JSON.stringify(payload)}`, ...lines].slice(0, 5));
    }

    setSlot(event: Event): void {
        this.slotMinutes.set(Number((event.target as HTMLSelectElement).value));
    }

    codePrev(): void {
        this.codeCalendar()?.prevWeek();
    }

    codeToday(): void {
        this.codeCalendar()?.todayWeek();
    }

    codeNext(): void {
        this.codeCalendar()?.nextWeek();
    }

    codeOn(view: CalendarView): void {
        this.codeView.set(view);
    }

    codeJump(offsetDays: number): void {
        this.codeStart.update(start => dayjs(start).add(offsetDays, 'day').format('YYYY-MM-DD'));
    }

    codeReceive(range: { start: string; end: string }): void {
        this.lastEvent.set(`${range.start} a ${range.end}`);
    }

    setWorst(kind: WorstKind): void {
        const label = this.worstKinds.find(item => item.kind === kind)!.label;
        this.worstLabel.set(label);
        this.worstNote.set(WORST_NOTES[kind] ?? '');
        const crowd = Array.from({ length: 10 }, (_, index) => event(index + 1, `E${index + 1}`, '#0d6efd', 0, '10:00', '11:00'));
        const changes: Record<WorstKind, Partial<Worst>> = {
            empty: { data: [] },
            null: { data: null },
            loading: { loading: true, data: this.agenda },
            slot: { slotMinutes: 17, data: this.agenda },
            start: { startHour: '8:00', data: this.agenda },
            end: { endHour: '25:00', data: this.agenda },
            breaks: { breakHours: [{ start: '12:10', end: '13:00' }, { start: '15:00', end: '14:00' }, { start: '10:00', end: '11:00' }], data: this.agenda },
            crowd: { data: crowd },
            longspan: { data: [event(1, 'Congresso', '#6f42c1', -2, '09:00', '18:00', 2)] },
            reset: { data: this.agenda },
        };
        this.worst.set({ ...BASE, ...changes[kind] });
    }

}

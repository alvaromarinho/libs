import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { addDays, createCalendarGrid, today } from '@alvaromarinho/ui-core/calendar-grid';
import type { CalendarGridHandle } from '@alvaromarinho/ui-core/calendar-grid';
import { createCalendar } from '@alvaromarinho/ui-core/calendar';
import type { CalendarEvent, CalendarHandle } from '@alvaromarinho/ui-core/calendar';
import { NgCollapseComponent } from 'ng-collapse';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { highlightCode } from '../shared/prism';

interface Visit extends CalendarEvent {
    id: number;
}

const LABELS = { previous: 'Mês anterior', next: 'Próximo mês' };

@Component({
    selector: 'ui-calendar-example',
    imports: [NgCollapseComponent, PageHeaderComponent, PageIntroComponent],
    templateUrl: './calendar.component.html'
})
export class CalendarExampleComponent {

    toggleCode = signal(false);
    selected = signal('');
    clicked = signal('nenhum');
    range = signal('');

    private gridRef = viewChild.required<ElementRef<HTMLElement>>('grid');
    private agendaRef = viewChild.required<ElementRef<HTMLElement>>('agenda');
    private grid: CalendarGridHandle | null = null;
    private agenda: CalendarHandle<Visit> | null = null;

    constructor() {
        afterNextRender(() => {
            const day = today();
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
                labels: {
                    ...LABELS,
                    count: count => (count === 1 ? '1 evento' : `${count} eventos`),
                    empty: 'Nenhum evento neste dia',
                    allDay: 'Dia todo',
                },
                onEventClick: visit => {
                    this.clicked.set(visit.title);
                },
                onMonthChange: ({ first, last }) => {
                    this.range.set(`${first} a ${last}`);
                },
            });
            const { first, last } = this.agenda.range();
            this.range.set(`${first} a ${last}`);
            highlightCode();
        });
        inject(DestroyRef).onDestroy(() => {
            this.grid?.destroy();
            this.agenda?.destroy();
        });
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

}

import { Component, signal } from '@angular/core';
import dayjs from 'dayjs';
import { NgMonthYearPickerComponent } from 'ng-month-year-picker';
import { PageHeaderComponent } from '../shared/page-header/page-header.component';
import { DemoCardComponent } from '../ui-core/shared/demo-card.component';
import { PageIndexComponent } from '../ui-core/shared/page-index.component';
import type { PageSection } from '../ui-core/shared/page-index.component';
import { PageIntroComponent } from '../ui-core/shared/page-intro.component';
import { SNIPPETS } from './ng-month-year-picker.snippets';

@Component({
    selector: 'month-year-picker-example',
    imports: [DemoCardComponent, NgMonthYearPickerComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './ng-month-year-picker.component.html'
})
export class MonthYearPickerExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections: PageSection[] = [
        { id: 'mym-basico', label: 'Valor e evento' },
        { id: 'mym-textos', label: 'Textos' },
        { id: 'mym-estados', label: 'Desabilitado e vazio' },
        { id: 'mym-varios', label: 'Vários seletores' },
        { id: 'mym-tema', label: 'Tema' },
        { id: 'mym-pior', label: 'Pior caso' },
        { id: 'mym-teclado', label: 'Teclado' },
        { id: 'mym-api', label: 'Entradas e saídas' },
    ];

    readonly englishMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    readonly fullMonths = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    readonly worstValues: { value: string; label: string }[] = [
        { value: '', label: 'Vazio' },
        { value: 'abc', label: 'Texto "abc"' },
        { value: '2024-13', label: 'Mês 13' },
        { value: '2024-00', label: 'Mês 00' },
        { value: '2024-1', label: 'Mês sem zero' },
        { value: '0001-01', label: 'Ano 0001' },
        { value: '99999-01', label: 'Ano 99999' },
    ];

    month = signal(dayjs().format('YYYY-MM'));
    events = signal<string[]>([]);

    textMonth = signal('2025-03');
    labelMonth = signal('2025-03');
    disabled = signal(true);

    first = signal('2025-01');
    second = signal('2025-06');

    themeMonth = signal('2025-03');

    worst = signal('2024-13');

    // ---------- ações ----------

    receive(value: string): void {
        this.month.set(value);
        this.events.update(lines => [`valueChange("${value}")`, ...lines].slice(0, 5));
    }

}

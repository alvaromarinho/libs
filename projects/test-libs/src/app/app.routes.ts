import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { BsCalendarExampleComponent } from './ng-bs-calendar/ng-bs-calendar.component';
import { BsModalExampleComponent } from './ng-bs-modal-service/ng-bs-modal-service.component';
import { BsToastExampleComponent } from './ng-bs-toast-service/ng-bs-toast-service.component';
import { BsPaginationExampleComponent } from './ng-bs-pagination/ng-bs-pagination.component';
import { CollapseExampleComponent } from './ng-collapse/ng-collapse.component';
import { DdFileExampleComponent } from './ng-dd-file/ng-dd-file.component';
import { MonthYearPickerExampleComponent } from './ng-month-year-picker/ng-month-year-picker.component';
import { GenerateTableExamplesComponent } from './ng-generate-table/ng-generate-table.component';

export const routes: Routes = [
    { path: '', component: HomeComponent, title: 'Libs de front-end - Alvaro Marinho' },

    // ---------- libs Angular (ng-*) ----------
    { path: 'ng-bs-calendar', component: BsCalendarExampleComponent, title: 'ng-bs-calendar' },
    { path: 'ng-bs-modal-service', component: BsModalExampleComponent, title: 'ng-bs-modal-service' },
    { path: 'ng-bs-toast-service', component: BsToastExampleComponent, title: 'ng-bs-toast-service' },
    { path: 'ng-bs-pagination', component: BsPaginationExampleComponent, title: 'ng-bs-pagination' },
    { path: 'ng-collapse', component: CollapseExampleComponent, title: 'ng-collapse' },
    { path: 'ng-dd-file', component: DdFileExampleComponent, title: 'ng-dd-file' },
    { path: 'ng-month-year-picker', component: MonthYearPickerExampleComponent, title: 'ng-month-year-picker' },
    { path: 'ng-generate-table', component: GenerateTableExamplesComponent, title: 'ng-generate-table' },

    // ---------- libs nativas (ui-core + ui-bootstrap) ----------
    { path: 'ui-core/dialog', loadComponent: () => import('./ui-core/dialog/dialog.component').then(m => m.DialogExampleComponent), title: 'ui-core: dialog' },
    { path: 'ui-core/toast', loadComponent: () => import('./ui-core/toast/toast.component').then(m => m.ToastExampleComponent), title: 'ui-core: toast' },
    { path: 'ui-core/table', loadComponent: () => import('./ui-core/table/table.component').then(m => m.TableExampleComponent), title: 'ui-core: tabela' },
    { path: 'ui-core/calendar', loadComponent: () => import('./ui-core/calendar/calendar.component').then(m => m.CalendarExampleComponent), title: 'ui-core: calendário' },
    { path: 'ui-core/week-grid', loadComponent: () => import('./ui-core/week-grid/week-grid.component').then(m => m.WeekGridExampleComponent), title: 'ui-core: semana e dia' },
    { path: 'ui-core/date-picker', loadComponent: () => import('./ui-core/date-picker/date-picker.component').then(m => m.DatePickerExampleComponent), title: 'ui-core: seletor de data' },
    { path: 'ui-core/input-mask', loadComponent: () => import('./ui-core/input-mask/input-mask.component').then(m => m.InputMaskExampleComponent), title: 'ui-core: máscara' },
    { path: 'ui-core/combobox', loadComponent: () => import('./ui-core/combobox/combobox.component').then(m => m.ComboboxExampleComponent), title: 'ui-core: combobox' },

    { path: '**', redirectTo: '' },
];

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
    { path: '', component: HomeComponent },

    // ---------- libs Angular (ng-*) ----------
    { path: 'ng-bs-calendar', component: BsCalendarExampleComponent },
    { path: 'ng-bs-modal-service', component: BsModalExampleComponent },
    { path: 'ng-bs-toast-service', component: BsToastExampleComponent },
    { path: 'ng-bs-pagination', component: BsPaginationExampleComponent },
    { path: 'ng-collapse', component: CollapseExampleComponent },
    { path: 'ng-dd-file', component: DdFileExampleComponent },
    { path: 'ng-month-year-picker', component: MonthYearPickerExampleComponent },
    { path: 'ng-generate-table', component: GenerateTableExamplesComponent },

    // ---------- libs nativas (ui-core + ui-bootstrap) ----------
    { path: 'ui-core/dialog', loadComponent: () => import('./ui-core/dialog/dialog.component').then(m => m.DialogExampleComponent) },
    { path: 'ui-core/toast', loadComponent: () => import('./ui-core/toast/toast.component').then(m => m.ToastExampleComponent) },
    { path: 'ui-core/table', loadComponent: () => import('./ui-core/table/table.component').then(m => m.TableExampleComponent) },
    { path: 'ui-core/pagination', loadComponent: () => import('./ui-core/pagination/pagination.component').then(m => m.PaginationExampleComponent) },
    { path: 'ui-core/calendar', loadComponent: () => import('./ui-core/calendar/calendar.component').then(m => m.CalendarExampleComponent) },
    { path: 'ui-core/week-grid', loadComponent: () => import('./ui-core/week-grid/week-grid.component').then(m => m.WeekGridExampleComponent) },
    { path: 'ui-core/date-picker', loadComponent: () => import('./ui-core/date-picker/date-picker.component').then(m => m.DatePickerExampleComponent) },
    { path: 'ui-core/input-mask', loadComponent: () => import('./ui-core/input-mask/input-mask.component').then(m => m.InputMaskExampleComponent) },
    { path: 'ui-core/combobox', loadComponent: () => import('./ui-core/combobox/combobox.component').then(m => m.ComboboxExampleComponent) },

    { path: '**', redirectTo: '' },
];

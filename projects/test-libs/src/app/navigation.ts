export type SectionId = 'angular' | 'native';

export interface NavItem {
    path: string;
    label: string;
    icon: string;
}

export interface NavSection {
    id: SectionId;
    label: string;
    packages: string[];
    description: string;
    items: NavItem[];
}

export const SECTIONS: NavSection[] = [
    {
        id: 'angular',
        label: 'Libs Angular',
        packages: ['ng-*'],
        description: 'Componentes Angular sobre o Bootstrap 5. Congelados: só correção de bug e segurança.',
        items: [
            { path: '/ng-bs-calendar', label: 'ng-bs-calendar', icon: 'bi-calendar3' },
            { path: '/ng-bs-modal-service', label: 'ng-bs-modal-service', icon: 'bi-window-stack' },
            { path: '/ng-bs-toast-service', label: 'ng-bs-toast-service', icon: 'bi-bell' },
            { path: '/ng-bs-pagination', label: 'ng-bs-pagination', icon: 'bi-arrow-left-right' },
            { path: '/ng-collapse', label: 'ng-collapse', icon: 'bi-arrows-collapse' },
            { path: '/ng-dd-file', label: 'ng-dd-file', icon: 'bi-cloud-upload' },
            { path: '/ng-month-year-picker', label: 'ng-month-year-picker', icon: 'bi-calendar-month' },
            { path: '/ng-generate-table', label: 'ng-generate-table', icon: 'bi-table' },
        ],
    },
    {
        id: 'native',
        label: 'Libs nativas',
        packages: ['ui-core', 'ui-bootstrap'],
        description: 'TypeScript sem framework sobre HTML nativo. O ui-core dá a estrutura e funciona sozinho; o base.css e o ui-bootstrap (opcionais) cuidam do visual.',
        items: [
            { path: '/ui-core/dialog', label: 'Dialog, gaveta e menu', icon: 'bi-window-stack' },
            { path: '/ui-core/toast', label: 'Toast', icon: 'bi-bell' },
            { path: '/ui-core/table', label: 'Tabela e paginação', icon: 'bi-table' },
            { path: '/ui-core/calendar', label: 'Calendário', icon: 'bi-calendar3' },
            { path: '/ui-core/week-grid', label: 'Semana e dia', icon: 'bi-calendar-week' },
            { path: '/ui-core/date-picker', label: 'Seletor de data', icon: 'bi-calendar-event' },
            { path: '/ui-core/input-mask', label: 'Máscara de campo', icon: 'bi-input-cursor-text' },
            { path: '/ui-core/combobox', label: 'Combobox', icon: 'bi-ui-checks' },
        ],
    },
];

export function sectionOf(url: string): SectionId | null {
    const path = url.split(/[?#]/)[0];
    if (path.startsWith('/ui-core/')) {
        return 'native';
    }
    if (path.startsWith('/ng-')) {
        return 'angular';
    }
    return null;
}

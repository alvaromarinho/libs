export interface Version {
    path: string;
    lib: string;
    label: string;
    native: boolean;
}

export type Group = 'Sobreposições' | 'Dados' | 'Datas' | 'Entrada' | 'Layout';

export interface CatalogItem {
    id: string;
    label: string;
    group: Group;
    description: string;
    wide?: boolean;
    versions: Version[];
}

// Mínimo do peerDependencies das libs ng-* (>=18.0.0 <23.0.0).
const ANGULAR = 'Angular 18+';

const core = (page: string): Version => ({ path: `/ui-core/${page}`, lib: 'ui-core', label: 'Nativa', native: true });
const ng = (lib: string): Version => ({ path: `/${lib}`, lib, label: ANGULAR, native: false });

export interface Legacy {
    lib: string;
    min: number;
    until16: string | null;
    on17: string;
    note?: string;
}

// Versões 1.x conferidas com o linker do Angular em cada major; o peerDependencies delas (>=14) promete mais do que entregam.
export const LEGACY: Legacy[] = [
    { lib: 'ng-bs-calendar', min: 14, until16: '1.0.0', on17: '1.4.1', note: 'A 1.0.0 usa luxon; a 1.4.1, dayjs.' },
    { lib: 'ng-bs-modal-service', min: 14, until16: '1.0.0', on17: '1.1.1' },
    { lib: 'ng-bs-pagination', min: 17, until16: null, on17: '1.0.0' },
    { lib: 'ng-bs-toast-service', min: 14, until16: '1.0.2', on17: '1.1.1' },
    { lib: 'ng-collapse', min: 14, until16: '1.1.2', on17: '1.1.2' },
    { lib: 'ng-dd-file', min: 14, until16: '1.0.0', on17: '1.1.1' },
    { lib: 'ng-generate-table', min: 14, until16: '1.0.3', on17: '1.2.2' },
    { lib: 'ng-month-year-picker', min: 17, until16: null, on17: '1.1.0' },
];

export const GROUPS: Group[] = ['Sobreposições', 'Dados', 'Datas', 'Entrada', 'Layout'];

export const CATALOG: CatalogItem[] = [
    { id: 'dialog', label: 'Dialog e modal', group: 'Sobreposições', description: 'Modal, gaveta, folha, menu e dica.', versions: [core('dialog'), ng('ng-bs-modal-service')] },
    { id: 'toast', label: 'Toast', group: 'Sobreposições', description: 'Avisos com fila, duração e pausa.', versions: [core('toast'), ng('ng-bs-toast-service')] },
    { id: 'table', label: 'Tabela', group: 'Dados', description: 'Ordenação, estados e modo cartão.', wide: true, versions: [core('table'), ng('ng-generate-table')] },
    { id: 'pagination', label: 'Paginação', group: 'Dados', description: 'Páginas com janela, tamanhos e texto próprio.', versions: [core('pagination'), ng('ng-bs-pagination')] },
    { id: 'week', label: 'Semana e dia', group: 'Datas', description: 'Agenda por horário, com eventos.', wide: true, versions: [core('week-grid'), ng('ng-bs-calendar')] },
    { id: 'date', label: 'Data, mês e ano', group: 'Datas', description: 'Seletor de data com digitação.', versions: [core('date-picker'), ng('ng-month-year-picker')] },
    { id: 'calendar', label: 'Calendário', group: 'Datas', description: 'Grade do mês, com eventos.', wide: true, versions: [core('calendar')] },
    { id: 'mask', label: 'Máscara de campo', group: 'Entrada', description: 'CPF, telefone, moeda e unidade.', versions: [core('input-mask')] },
    { id: 'combo', label: 'Combobox', group: 'Entrada', description: 'Escolha única ou múltipla com busca.', versions: [core('combobox')] },
    { id: 'file', label: 'Arrastar arquivo', group: 'Entrada', description: 'Upload por arrasto, com limites.', versions: [ng('ng-dd-file')] },
    { id: 'collapse', label: 'Collapse', group: 'Layout', description: 'Abre e fecha conteúdo com transição.', versions: [ng('ng-collapse')] },
];

export interface Location {
    item: CatalogItem;
    version: Version;
}

export function locate(url: string): Location | null {
    const path = url.split(/[?#]/)[0];
    for (const item of CATALOG) {
        const version = item.versions.find(entry => entry.path === path);
        if (version) {
            return { item, version };
        }
    }
    return null;
}

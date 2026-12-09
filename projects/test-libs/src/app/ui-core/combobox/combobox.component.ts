import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { createCombobox, includesText } from '@alvaromarinho/ui-core/combobox';
import type { ComboboxHandle, ComboboxLabels, ComboboxOptions } from '@alvaromarinho/ui-core/combobox';
import { DemoCardComponent } from '../shared/demo-card.component';
import { PageIndexComponent } from '../shared/page-index.component';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { SNIPPETS } from './combobox.snippets';

interface City {
    id: string;
    name: string;
    state: string;
}

interface Client {
    code: string;
    name: string;
    description: string;
}

interface Account {
    name: string;
    color: string;
}

const CITIES: City[] = [
    { id: 'bsb', name: 'Brasília', state: 'DF' },
    { id: 'gyn', name: 'Goiânia', state: 'GO' },
    { id: 'apa', name: 'Anápolis', state: 'GO' },
    { id: 'sp', name: 'São Paulo', state: 'SP' },
    { id: 'cps', name: 'Campinas', state: 'SP' },
    { id: 'rj', name: 'Rio de Janeiro', state: 'RJ' },
    { id: 'nit', name: 'Niterói', state: 'RJ' },
];
const OTHER_CITIES: City[] = [
    { id: 'cur', name: 'Curitiba', state: 'PR' },
    { id: 'lon', name: 'Londrina', state: 'PR' },
    { id: 'poa', name: 'Porto Alegre', state: 'RS' },
];
const CLIENTS: Client[] = [
    { code: 'acme', name: 'Acme Indústria', description: 'Fábrica de peças' },
    { code: 'bema', name: 'Bema Serviços', description: 'Manutenção predial' },
    { code: 'cora', name: 'Cora Logística', description: 'Transporte e armazenagem' },
    { code: 'duna', name: 'Duna Consultoria', description: 'Assessoria financeira' },
];
const REPEATS = ['Não repete', 'Semanal', 'Quinzenal', 'Mensal', 'Anual'];
const ACCOUNTS: Account[] = [
    { name: 'Carteira', color: 'text-success' },
    { name: 'Banco', color: 'text-primary' },
    { name: 'Cartão de crédito', color: 'text-danger' },
];
const USERS = ['Ana Souza', 'Mariana Lima', 'Bruno Alves', 'Juliana Rocha', 'Marcos Prado', 'Ana Beatriz Melo'];
const TAGS = ['Urgente', 'Interno', 'Revisar', 'Arquivado'];
const MANY = Array.from({ length: 300 }, (_, index) => `Município ${String(index + 1).padStart(3, '0')}`);
const WORST = [
    'Município de São João do Rio do Peixe de Nossa Senhora da Conceição do Monte Alegre',
    'Jô',
    'Ângela Ômega',
    'D\'Ávila',
    '<script>alert(1)</script>',
    '**negrito** &amp; texto',
];
const TWELVE_TAGS = ['Urgente', 'Interno', 'Revisar', 'Arquivado', 'Financeiro', 'Jurídico', 'Comercial', 'Suporte', 'Contrato', 'Cobrança', 'Renovação', 'Auditoria'];

const LABELS: Partial<ComboboxLabels> = {
    close: 'Fechar',
    search: 'Pesquisar',
    empty: 'Nenhum item encontrado',
    loading: 'Buscando…',
    error: 'Não foi possível carregar',
    createError: 'Não foi possível adicionar',
    minLength: count => `Digite ${count} ou mais letras`,
    create: term => `Adicionar "${term}"`,
    clear: 'Limpar',
    remove: label => `Remover ${label}`,
};
const ENGLISH_LABELS: Partial<ComboboxLabels> = {
    empty: 'No results',
    loading: 'Searching…',
    error: 'Could not load',
    minLength: count => `Type ${count} or more characters`,
    clear: 'Clear',
    remove: label => `Remove ${label}`,
};

@Component({
    selector: 'ui-combobox-example',
    imports: [DemoCardComponent, PageHeaderComponent, PageIndexComponent, PageIntroComponent],
    templateUrl: './combobox.component.html'
})
export class ComboboxExampleComponent {

    // ---------- estado ----------

    snippets = SNIPPETS;
    sections = [
        { id: 'cb-unica', label: 'Escolha única' },
        { id: 'cb-multipla', label: 'Múltipla' },
        { id: 'cb-remota', label: 'Busca remota' },
        { id: 'cb-criar', label: 'Criar item' },
        { id: 'cb-estados', label: 'Estados' },
        { id: 'cb-toque', label: 'Toque e lista curta' },
        { id: 'cb-formulario', label: 'Formulário' },
        { id: 'cb-codigo', label: 'Controle por código' },
        { id: 'cb-pior', label: 'Pior caso' },
        { id: 'cb-teclado', label: 'Teclado' },
        { id: 'cb-opcoes', label: 'Opções' },
    ];

    city = signal<string[]>(['bsb']);
    clients = signal<string[]>([]);
    clientsClosing = signal<string[]>([]);
    user = signal<string[]>([]);
    english = signal<string[]>([]);
    tags = signal<string[]>(['Urgente']);
    asyncTags = signal<string[]>([]);
    required = signal<string[]>([]);
    requiredTouched = signal(false);
    disabled = signal(true);
    controlled = signal<string[]>([]);
    controlledOpen = signal(false);
    log = signal<string[]>([]);
    formResult = signal<string | null>(null);

    slow = signal(false);
    failing = signal(false);
    failingCreate = signal(false);
    calls = signal(0);
    cancelled = signal(0);

    private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private handles: Pick<ComboboxHandle<unknown>, 'destroy'>[] = [];
    private disabledHandle?: ComboboxHandle<City>;
    private controlledHandle?: ComboboxHandle<City>;
    private cityItems = signal(CITIES);

    // ---------- ciclo de vida ----------

    constructor() {
        afterNextRender(() => {
            this.makeSingle();
            this.makeMultiple();
            this.makeRemote();
            this.makeCreate();
            this.makeStates();
            this.makeTouch();
            this.makeForm();
            this.makeControlled();
            this.makeWorstCase();
        });
        inject(DestroyRef).onDestroy(() => {
            this.handles.forEach(handle => {
                handle.destroy();
            });
        });
    }

    // ---------- ações da página ----------

    setDisabled(value: boolean): void {
        this.disabled.set(value);
        this.disabledHandle?.update({ disabled: value });
    }

    chooseGoiania(): void {
        this.controlledHandle?.update({ values: ['gyn'] });
    }

    swapItems(): void {
        const next = this.cityItems() === CITIES ? OTHER_CITIES : CITIES;
        this.cityItems.set(next);
        this.controlledHandle?.update({ items: next });
        this.record(`update({ items }): ${next.length} itens`);
    }

    openList(): void {
        this.controlledHandle?.open();
    }

    closeList(): void {
        this.controlledHandle?.close();
    }

    readSelection(): void {
        const handle = this.controlledHandle;
        this.record(`selected(): ${handle?.selected().map(city => city.name).join(', ') || '—'}; values(): ${handle?.values().join(', ') || '—'}`);
    }

    send(event: Event): void {
        event.preventDefault();
        const form = event.target as HTMLFormElement;
        const entries = [...new FormData(form)].map(([name, value]) => `${name}=${String(value)}`);
        this.formResult.set(entries.length > 0 ? entries.join('&') : '(nada escolhido)');
    }

    resetForm(): void {
        this.formResult.set(null);
    }

    // ---------- criação dos campos ----------

    private makeSingle(): void {
        const cityOptions: ComboboxOptions<City> = {
            items: CITIES,
            label: city => city.name,
            value: city => city.id,
            labels: LABELS,
        };
        this.make<City>('city', {
            ...cityOptions,
            group: city => city.state,
            search: (city, term) => includesText(city.name, term) || includesText(city.state, term),
            values: this.city(),
            onChange: (_, values) => {
                this.city.set(values);
            },
        });
        this.make<City>('no-clear', { ...cityOptions, clearable: false, values: ['bsb'] });
        this.make<City>('no-arrow', { ...cityOptions, arrow: false });
    }

    private makeMultiple(): void {
        const clientOptions: ComboboxOptions<Client> = {
            items: CLIENTS,
            multiple: true,
            label: client => client.name,
            value: client => client.code,
            chip: client => client.code.toUpperCase(),
            search: (client, term) => includesText(client.name, term) || includesText(client.code, term),
            render: client => this.clientOption(client),
            labels: LABELS,
        };
        this.make<Client>('clients', {
            ...clientOptions,
            closeOnSelect: false,
            onChange: (_, values) => {
                this.clients.set(values);
            },
        });
        this.make<Client>('clients-closing', {
            ...clientOptions,
            onChange: (_, values) => {
                this.clientsClosing.set(values);
            },
        });
    }

    private makeRemote(): void {
        this.make<string>('user', {
            minLength: 3,
            delay: 300,
            load: (term, signal) => this.search(term, signal),
            labels: LABELS,
            onChange: (_, values) => {
                this.user.set(values);
            },
        });
        this.make<string>('english', {
            minLength: 2,
            load: (term, signal) => this.search(term, signal),
            labels: ENGLISH_LABELS,
            onChange: (_, values) => {
                this.english.set(values);
            },
        });
    }

    private makeCreate(): void {
        this.make<string>('tags', {
            items: TAGS,
            multiple: true,
            values: this.tags(),
            create: term => term,
            labels: LABELS,
            onChange: (_, values) => {
                this.tags.set(values);
            },
        });
        this.make<string>('async-tags', {
            items: TAGS,
            multiple: true,
            create: term => new Promise<string>((resolve, reject) => {
                setTimeout(() => {
                    if (this.failingCreate()) {
                        reject(new Error('falha simulada'));
                    } else {
                        resolve(term);
                    }
                }, 600);
            }),
            labels: LABELS,
            onChange: (_, values) => {
                this.asyncTags.set(values);
            },
        });
    }

    private makeStates(): void {
        const cityOptions: ComboboxOptions<City> = {
            items: CITIES,
            label: city => city.name,
            value: city => city.id,
            labels: LABELS,
        };
        this.disabledHandle = this.make<City>('disabled', { ...cityOptions, values: ['gyn'] });
        this.disabledHandle?.update({ disabled: this.disabled() });
        this.make<City>('required', {
            ...cityOptions,
            onChange: (_, values) => {
                this.required.set(values);
            },
            onOpenChange: open => {
                if (!open) {
                    this.requiredTouched.set(true);
                }
            },
        });
        this.make<City>('empty', { ...cityOptions, items: [] });
    }

    private makeTouch(): void {
        this.make<string>('fixed', { items: REPEATS, searchable: false, clearable: false, values: [REPEATS[0]!], labels: LABELS });
        this.make<Account>('color', {
            items: ACCOUNTS,
            label: account => account.name,
            value: account => account.name,
            searchable: false,
            values: [ACCOUNTS[0]!.name],
            render: account => this.accountOption(account),
            renderSelected: account => this.accountOption(account),
            labels: LABELS,
        });
        this.make<string>('popover', { items: TAGS, panel: false, labels: LABELS });
    }

    private accountOption(account: Account): Node {
        const option = document.createElement('span');
        const dot = document.createElement('i');
        dot.className = `bi bi-circle-fill me-2 ${account.color}`;
        dot.setAttribute('aria-hidden', 'true');
        option.append(dot, account.name);
        return option;
    }

    private makeForm(): void {
        this.make<City>('form-city', {
            items: CITIES,
            label: city => city.name,
            value: city => city.id,
            name: 'cidade',
            values: ['bsb'],
            labels: LABELS,
        });
        this.make<string>('form-tags', {
            items: TAGS,
            multiple: true,
            name: 'etiqueta',
            values: ['Interno'],
            labels: LABELS,
        });
    }

    private makeControlled(): void {
        this.controlledHandle = this.make<City>('controlled', {
            items: CITIES,
            label: city => city.name,
            value: city => city.id,
            labels: LABELS,
            onChange: (items, values) => {
                this.controlled.set(values);
                this.record(`onChange: ${items.map(city => city.name).join(', ') || '(vazio)'}`);
            },
            onOpenChange: open => {
                this.controlledOpen.set(open);
                this.record(`onOpenChange: ${String(open)}`);
            },
        });
    }

    private makeWorstCase(): void {
        this.make<string>('many', { items: MANY, labels: LABELS });
        this.make<string>('worst', { items: WORST, labels: LABELS });
        this.make<string>('single', { items: ['Único resultado'], labels: LABELS });
        this.make<string>('twelve', { items: TWELVE_TAGS, multiple: true, values: TWELVE_TAGS, labels: LABELS });
    }

    // ---------- apoio ----------

    private make<T>(key: string, options: ComboboxOptions<T>): ComboboxHandle<T> | undefined {
        const input = this.host.querySelector<HTMLInputElement>(`#cb-${key}`);
        if (input === null) {
            return undefined;
        }
        const handle = createCombobox<T>(input, options);
        this.handles.push(handle);
        return handle;
    }

    private search(term: string, signal: AbortSignal): Promise<string[]> {
        this.calls.update(count => count + 1);
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                if (this.failing()) {
                    reject(new Error('falha simulada'));
                } else {
                    resolve(USERS.filter(name => includesText(name, term)));
                }
            }, this.slow() ? 1500 : 250);
            signal.addEventListener('abort', () => {
                clearTimeout(timer);
                this.cancelled.update(count => count + 1);
                reject(signal.reason);
            }, { once: true });
        });
    }

    private record(text: string): void {
        this.log.update(lines => [text, ...lines].slice(0, 6));
    }

    private clientOption(client: Client): HTMLElement {
        const block = document.createElement('span');
        const name = document.createElement('span');
        name.className = 'd-block';
        name.textContent = `${client.name} (${client.code.toUpperCase()})`;
        const description = document.createElement('small');
        description.className = 'text-body-secondary';
        description.textContent = client.description;
        block.append(name, description);
        return block;
    }

}

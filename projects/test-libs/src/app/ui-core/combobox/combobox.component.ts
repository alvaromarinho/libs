import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { createCombobox, includesText } from '@alvaromarinho/ui-core/combobox';
import type { ComboboxHandle, ComboboxLabels } from '@alvaromarinho/ui-core/combobox';
import { NgCollapseComponent } from 'ng-collapse';
import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { PageIntroComponent } from '../shared/page-intro.component';
import { highlightCode } from '../shared/prism';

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

const CITIES: City[] = [
    { id: 'bsb', name: 'Brasília', state: 'DF' },
    { id: 'gyn', name: 'Goiânia', state: 'GO' },
    { id: 'apa', name: 'Anápolis', state: 'GO' },
    { id: 'sp', name: 'São Paulo', state: 'SP' },
    { id: 'cps', name: 'Campinas', state: 'SP' },
    { id: 'rj', name: 'Rio de Janeiro', state: 'RJ' },
    { id: 'nit', name: 'Niterói', state: 'RJ' },
];
const CLIENTS: Client[] = [
    { code: 'acme', name: 'Acme Indústria', description: 'Fábrica de peças' },
    { code: 'bema', name: 'Bema Serviços', description: 'Manutenção predial' },
    { code: 'cora', name: 'Cora Logística', description: 'Transporte e armazenagem' },
    { code: 'duna', name: 'Duna Consultoria', description: 'Assessoria financeira' },
];
const USERS = ['Ana Souza', 'Mariana Lima', 'Bruno Alves', 'Juliana Rocha', 'Marcos Prado', 'Ana Beatriz Melo'];
const LABELS: Partial<ComboboxLabels> = {
    empty: 'Nenhum item encontrado',
    loading: 'Buscando…',
    error: 'Não foi possível carregar',
    createError: 'Não foi possível adicionar',
    minLength: count => `Digite ${count} ou mais letras`,
    create: term => `Adicionar "${term}"`,
    clear: 'Limpar',
    remove: label => `Remover ${label}`,
};

@Component({
    selector: 'ui-combobox-example',
    imports: [NgCollapseComponent, PageHeaderComponent, PageIntroComponent],
    templateUrl: './combobox.component.html'
})
export class ComboboxExampleComponent {

    toggleCode = signal(false);
    city = signal<string[]>(['bsb']);
    clients = signal<string[]>([]);
    user = signal<string[]>([]);
    tags = signal<string[]>(['Urgente']);

    private cityInput = viewChild.required<ElementRef<HTMLInputElement>>('cityInput');
    private clientsInput = viewChild.required<ElementRef<HTMLInputElement>>('clientsInput');
    private userInput = viewChild.required<ElementRef<HTMLInputElement>>('userInput');
    private tagsInput = viewChild.required<ElementRef<HTMLInputElement>>('tagsInput');
    private handles: Pick<ComboboxHandle<unknown>, 'destroy'>[] = [];

    constructor() {
        afterNextRender(() => {
            this.handles = [
                createCombobox<City>(this.cityInput().nativeElement, {
                    items: CITIES,
                    label: city => city.name,
                    value: city => city.id,
                    group: city => city.state,
                    search: (city, term) => includesText(city.name, term) || includesText(city.state, term),
                    values: this.city(),
                    labels: LABELS,
                    onChange: (_, values) => {
                        this.city.set(values);
                    },
                }),
                createCombobox<Client>(this.clientsInput().nativeElement, {
                    items: CLIENTS,
                    multiple: true,
                    closeOnSelect: false,
                    label: client => client.name,
                    value: client => client.code,
                    chip: client => client.code.toUpperCase(),
                    search: (client, term) => includesText(client.name, term) || includesText(client.code, term),
                    render: client => this.clientOption(client),
                    labels: LABELS,
                    onChange: (_, values) => {
                        this.clients.set(values);
                    },
                }),
                createCombobox<string>(this.userInput().nativeElement, {
                    minLength: 3,
                    load: term => Promise.resolve(USERS.filter(name => includesText(name, term))),
                    labels: LABELS,
                    onChange: (_, values) => {
                        this.user.set(values);
                    },
                }),
                createCombobox<string>(this.tagsInput().nativeElement, {
                    items: ['Urgente', 'Interno', 'Revisar', 'Arquivado'],
                    multiple: true,
                    values: this.tags(),
                    create: term => term,
                    labels: LABELS,
                    onChange: (_, values) => {
                        this.tags.set(values);
                    },
                }),
            ];
            highlightCode();
        });
        inject(DestroyRef).onDestroy(() => {
            this.handles.forEach(handle => {
                handle.destroy();
            });
        });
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

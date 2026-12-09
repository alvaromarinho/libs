export const SNIPPETS: Record<string, string> = {

    'cb-unica': `<label class="form-label" for="city">Cidade</label>
<div class="am-combobox">
    <input id="city">
</div>

import { createCombobox, includesText } from '@alvaromarinho/ui-core/combobox';

createCombobox<City>(document.querySelector('#city')!, {
    items: cities,
    label: city => city.name,
    value: city => city.id,
    group: city => city.state,
    search: (city, term) => includesText(city.name, term) || includesText(city.state, term),
    values: ['bsb'],
    onChange: (items, values) => save(values),
});

createCombobox<City>(input, { items: cities, clearable: false });
createCombobox<City>(input, { items: cities, arrow: false });`,

    'cb-multipla': `createCombobox<Client>(input, {
    items: clients,
    multiple: true,
    closeOnSelect: false,
    label: client => client.name,
    value: client => client.code,
    chip: client => client.code.toUpperCase(),
    render: client => optionWithDescription(client),
    search: (client, term) => includesText(client.name, term) || includesText(client.code, term),
    onChange: (items, values) => save(values),
});`,

    'cb-remota': `createCombobox<string>(input, {
    minLength: 3,
    delay: 300,
    load: (term, signal) => fetch('/api/users?q=' + encodeURIComponent(term), { signal }).then(response => response.json()),
    labels: { empty: 'Sem resultados', searching: 'Buscando…', error: 'Não foi possível carregar' },
});`,

    'cb-criar': `createCombobox<string>(input, {
    items: tags,
    multiple: true,
    create: term => term,
});

createCombobox<string>(input, {
    items: tags,
    multiple: true,
    create: term => saveTag(term),
    labels: { createError: 'Não foi possível adicionar' },
});`,

    'cb-toque': `// lista curta e fixa, sem busca
createCombobox<string>(input, { items: repeats, searchable: false, clearable: false });

createCombobox<Account>(input, {
    items: accounts,
    searchable: false,
    label: account => account.name,
    render: account => optionWithDot(account),
    renderSelected: account => optionWithDot(account),
});

// sem cartão no toque
createCombobox<string>(input, { items: tags, panel: false });

// textos do cartão
createCombobox<string>(input, { items: tags, labels: { close: 'Fechar', search: 'Pesquisar' } });`,

    'cb-estados': `const handle = createCombobox<City>(input, { items: cities, label: city => city.name, value: city => city.id });

handle.update({ disabled: true });

const required = createCombobox<City>(input, {
    items: cities,
    label: city => city.name,
    value: city => city.id,
    onOpenChange: open => markTouched(!open),
    onChange: (items, values) => validate(values),
});`,

    'cb-formulario': `<form>
    <div class="am-combobox"><input id="city"></div>
    <div class="am-combobox"><input id="tags"></div>
    <button type="submit">Enviar</button>
    <button type="reset">Restaurar</button>
</form>

createCombobox<City>(city, { items: cities, name: 'cidade', values: ['bsb'] });
createCombobox<string>(tags, { items: tagList, multiple: true, name: 'etiqueta', values: ['Interno'] });

new FormData(form).getAll('etiqueta');`,

    'cb-codigo': `const handle = createCombobox<City>(input, { items: cities, label: city => city.name, value: city => city.id });

handle.update({ values: ['gyn'] });
handle.update({ items: otherCities });
handle.open();
handle.close();
handle.selected();
handle.values();
handle.destroy();`,

    'cb-pior': `createCombobox<string>(input, { items: threeHundredItems });
createCombobox<string>(input, { items: ['Único resultado'] });
createCombobox<string>(input, { items: twelveTags, multiple: true, values: twelveTags });`,
};

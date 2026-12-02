export const SNIPPETS: Record<string, string> = {

    'dp-modos': `<label for="start">Início</label>
<div class="input-group">
    <input id="start" class="form-control" autocomplete="off" inputmode="numeric" placeholder="dd/mm/aaaa">
    <button id="start-pick" type="button" class="btn btn-outline-secondary"><i class="bi bi-calendar" aria-hidden="true"></i></button>
</div>

import { createDatePicker } from '@alvaromarinho/ui-core/date-picker';

const picker = createDatePicker({
    input, button,
    popoverAfter: button.closest('.input-group'),   // dentro do .input-group do Bootstrap
    value: '2026-12-01', min: '2026-11-15', max: '2027-03-01', locale: 'pt-BR',
    todayButton: true,                              // atalho "Hoje" (labels.today); desabilitado fora de min e max
    labels: { open: 'Escolher data', previous: 'Anterior', next: 'Próximo', invalid: 'Data inválida' },
    onChange: (value, { invalid }) => save(value, invalid),
});
createDatePicker({ mode: 'month', input, button });   // '2026-12'
createDatePicker({ mode: 'year', input, button });    // '2026'`,

    'dp-idioma': `createDatePicker({ input, button, locale: 'en-US' });   // 12/25/2026, semana no domingo
createDatePicker({ input, button, locale: 'ja-JP' });   // 2026/12/25
createDatePicker({ input, button, locale: 'th-TH' });   // dígitos 0-9 mesmo em locale que usa outros
createDatePicker({ input, button, locale: 'ar-EG', firstDay: 6 });   // aceita dígitos arábico-índicos ao digitar`,

    'dp-digitacao': `// O campo aceita a ordem do idioma com qualquer separador, ou só os dígitos (8, 6 ou 4).
parseValue('25/12/2026', 'date', 'pt-BR');   // '2026-12-25'
parseValue('25122026', 'date', 'pt-BR');     // '2026-12-25'
parseValue('31/02/2026', 'date', 'pt-BR');   // null: texto que não é data
formatValue('2026-12-25', 'date', 'pt-BR');  // '25/12/2026'
// texto inválido: onChange('', { invalid: true }), picker.invalid() e mensagem nativa (labels.invalid)`,

    'dp-formulario': `<form id="form" novalidate>
    <input id="due" required> <button id="due-pick" type="button">…</button>
    <button type="submit">Enviar</button>
</form>

createDatePicker({ input, button, name: 'due' });   // <input type="hidden" name="due"> com AAAA-MM-DD
new FormData(form).get('due');                      // '2026-12-25'
form.reset();                                       // volta o valor e o campo escondido`,

    'dp-sem-campo': `createDatePicker({ mode: 'month', button, value: '2026-12', onChange: month => load(month) });
// sem input, o botão mostra o valor ("dezembro de 2026"); sem valor, labels.empty`,

    'dp-codigo': `picker.update({ value: '2027-01-15' });          // texto do campo e hidden acompanham
picker.update({ min: '2026-12-01', max: '2026-12-31' });
picker.open();  picker.close();
picker.value();    // '2026-12-25' ou ''
picker.invalid();  // true enquanto o texto não for uma data
picker.destroy();  // fecha, devolve o foco ao botão e limpa a mensagem de validação`,

    'dp-modal': `<dialog class="am-dialog">
    …
    <div class="input-group"><input id="d"> <button id="d-pick" type="button">…</button></div>
</dialog>

createDatePicker({ input, button, popoverAfter: button.closest('.input-group') });   // o popover nasce dentro do dialog`,

    'dp-pior': `picker.update({ value: '0001-01-01' });   // ano 1: sempre quatro dígitos
picker.update({ value: '9999-12-31' });   // limite da grade
picker.update({ min: '2026-12-20', max: '2026-12-10' });   // intervalo invertido: nada é escolhido pelo popover
picker.update({ value: '2020-01-01' });   // fora do min/max: o valor fica, o formulário valida`,

};

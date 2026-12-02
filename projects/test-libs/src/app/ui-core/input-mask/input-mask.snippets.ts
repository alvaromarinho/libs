export const SNIPPETS: Record<string, string> = {

    'mk-padroes': `import { createMask } from '@alvaromarinho/ui-core/input-mask';

const phone = createMask(input, {
    pattern: '(00) 0000-0000||(00) 00000-0000',   // a primeira alternativa que aceita tudo vence
    onChange: (value, { complete }) => save(value, complete),   // '11987654321', true
});
createMask(plate, { pattern: 'AAA-AAAA', uppercase: true });
createMask(serial, { pattern: 'AA-0000-9', keepMask: true });   // value: 'AB-1234-5'`,

    'mk-valor': `import { createNumberInput } from '@alvaromarinho/ui-core/input-mask';

createNumberInput(price, {
    currency: 'BRL', locale: 'pt-BR',
    onChange: value => save(value),   // 1234.56 ou null
});
createNumberInput(area, { locale: 'pt-BR', suffix: ' m²' });
createNumberInput(weight, { locale: 'pt-BR', decimals: 3, suffix: ' kg' });
createNumberInput(balance, { currency: 'BRL', locale: 'pt-BR', allowNegative: true });`,

    'mk-erro': `<input id="cpf" class="form-control" [class.is-invalid]="error()" required
    [attr.aria-invalid]="error() ? 'true' : null"
    [attr.aria-describedby]="error() ? 'cpf-error' : null" (blur)="validate()">
@if (error(); as message) {
    <p id="cpf-error" class="am-error invalid-feedback d-block">{{ message }}</p>
}

const cpf = createMask(input, {
    pattern: '000.000.000-00',
    onChange: (value, { complete }) => {
        state = { value, complete };
        if (complete) { error.set(''); }
    },
});`,

    'mk-codigo': `const mask = createMask(input, { pattern: '000.000.000-00' });

mask.update({ value: '12345678909' });      // 123.456.789-09
mask.update({ value: null });               // limpa
mask.update({ pattern: '00.000.000/0000-00' });   // reaplica o valor atual ao novo padrão
mask.value();                               // '12345678909'
mask.complete();                            // true
mask.destroy();                             // solta os ouvintes do campo`,

    'mk-fora': `import { formatMask, formatNumber, isMaskComplete, unmask } from '@alvaromarinho/ui-core/input-mask';

formatMask('11987654321', '(00) 0000-0000||(00) 00000-0000');   // (11) 98765-4321
isMaskComplete('1234567', '00000-000');                          // false
unmask('123.456.789-09');                                        // '12345678909'
formatNumber(1234.5, { currency: 'BRL', locale: 'pt-BR' });      // R$ 1.234,50
formatNumber(null);                                              // ''`,

    'mk-pior': `mask.update({ value: 'cpf: 123.456.789-09 (ok?) !!' });   // só o que o padrão aceita
mask.update({ value: '123456789012345678' });              // o que passa do padrão é descartado
mask.update({ value: 'abcdefghijk' });                     // letra num padrão numérico: ''

number.update({ value: 12345678901234567 });   // além de 15 dígitos: null (perde precisão)
number.update({ value: -5 });                  // sem allowNegative: 5
number.update({ value: 0.004 });               // arredonda às casas decimais: 0`,

};

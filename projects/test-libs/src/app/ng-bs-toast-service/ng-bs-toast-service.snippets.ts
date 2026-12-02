export const SNIPPETS: Record<string, string> = {

    'tg-estilos': `<!-- app.component.html, uma vez -->
<ng-bs-toast-service [maxToastsPerPosition]="5" theme="bootstrap" />

toastService = inject(NgBsToastService);

this.toastService.send('Título', 'Mensagem', 'success', undefined, {
    theme: 'bootstrap-dark',   // 'bootstrap' (cor cheia) | 'bootstrap-dark' (tom suave, segue data-bs-theme)
    position: 'bottom-end',    // top, middle ou bottom × start, center ou end
});
this.toastService.send('Só título', null, 'primary');`,

    'tg-duracao': `this.toastService.send('Padrão', 'texto', 'primary');          // 4 s
this.toastService.send('Aviso', 'texto', 'warning');            // 7 s
this.toastService.send('Erro', 'texto', 'danger');              // 10 s
this.toastService.send('Rápido', 'texto', 'info', 1000);        // 1 s
// o mouse em cima pausa a barra e o tempo; ao sair, segue do que restava`,

    'tg-fila': `<ng-bs-toast-service [maxToastsPerPosition]="5" />

for (let i = 1; i <= 7; i++) {
    this.toastService.send(\`Toast \${i}\`, 'Fila', 'primary', 6000);   // 5 aparecem, 2 esperam uma vaga
}`,

    'tg-fechamento': `this.toastService.send('Fecho em 3 s', 'texto', 'info', 3000)
    .subscribe(() => done());   // fecha sozinho, pelo X ou por dismissAll(); o Observable completa

this.toastService.dismissAll();   // fecha os mostrados e descarta a fila`,

    'tg-pior': `this.toastService.send(longTitle, 'M'.repeat(300), 'warning');   // texto sem espaços quebra dentro do toast
this.toastService.send('<b>Título</b>', '<img src=x onerror=alert(1)>', 'danger');   // vira texto, nada executa
this.toastService.send('Duração 0', 'texto', 'secondary', 0);                      // fecha assim que aparece`,

};

export const SNIPPETS: Record<string, string> = {

    'ts-styles': `import { toast } from '@alvaromarinho/ui-core/toast';

toast.send('Registro salvo', 'As alterações foram gravadas.', 'success');
toast.send('Lembrete criado', null, 'primary');   // sem mensagem
toast.send('Estilo solto', 'Cai em primary.', 'xyz' as ToastStyle);`,

    'ts-duration': `toast.send('Padrão do estilo', 'Aviso 7 s, o resto 4 s.', 'info');
toast.send('Curto', 'Fecha em 1,5 s.', 'success', 1500);
toast.send('Sem prazo', 'Só fecha pelo X.', 'info', Infinity);
toast.send('Erro', 'Fecha em 10 s.', 'danger');   // danger = 10000

toastDuration('warning');   // 7000`,

    'ts-action': `toast.send('Pronto', 'Item feito.', 'success', {
    action: { label: 'Desfazer', onClick: () => this.undo(item) },
});`,
    'ts-promise': `const closed = toast.send('Sem prazo', 'Fecha por código.', 'info', Infinity);
closed.then(() => {
    log('fechou');   // timer, X, dismiss ou dismissAll
});

toast.dismiss(closed);
toast.dismissAll();   // fecha os visíveis e descarta a fila`,

    'ts-queue': `import { configureToast, toast } from '@alvaromarinho/ui-core/toast';

configureToast({ max: 3 });   // padrão 5; subir mostra os da fila na hora

for (let index = 1; index <= 8; index++) {
    toast.send(\`Aviso \${index} de 8\`, 'O resto espera na fila.', 'secondary');
}`,

    'ts-pause': `// O toast pausa sozinho: ponteiro em cima, foco dentro ou aba oculta.
// Ao soltar, o tempo restante continua de onde parou.

toast.send('Passe o mouse', 'O prazo para enquanto o ponteiro estiver aqui.', 'info', 6000);`,

    'ts-text': `toast.send('<b>Texto</b>', '<img src=x onerror=alert(1)>', 'warning');   // vira texto, nunca markup

toast.send('Título longo '.repeat(8), 'Mensagem longa. '.repeat(20), 'info');
toast.send('A'.repeat(120), 'B'.repeat(160), 'secondary');   // sem espaço para quebrar
toast.send('Só título', null, 'success');
toast.send('', 'Só mensagem, sem título.', 'info');`,

    'ts-config': `configureToast({ regionLabel: 'Notificações', closeLabel: 'Fechar' });   // uma vez, no início`,

    'ts-modal': `// Com um <dialog> modal aberto, a região entra nele; nada a configurar.
dialog.showModal();
toast.send('Dentro do modal', 'Continua clicável.', 'success');`,

};

export const SNIPPETS: Record<string, string> = {

    'dd-basico': `files = signal<FileWithBase64[]>([]);

<ng-dd-file
    [filesList]="files()" [multiple]="true"
    (filesAdd)="files.update(list => [...list, ...$event])"
    (fileRemove)="files.update(list => list.filter((_, i) => i !== $event.index))" />

// O componente não guarda os arquivos: filesList é do consumidor, que atualiza em filesAdd e fileRemove.
// Imagens chegam com base64 (data URL): <img [src]="file.base64">.`,

    'dd-limites': `<ng-dd-file
    [filesList]="files()" [multiple]="true"
    [maxFiles]="3" [maxFileSize]="200" [maxTotalSize]="300"
    (fileError)="error.set($event)" ... />

// maxFileSize e maxTotalSize em KB.
// fileError: { type: 'size' | 'total' | 'type' | 'count', message, file? }.
// size, type e count recusam só o arquivo; total recusa o lote inteiro.
// Com maxFiles atingido, a área de soltar dá lugar à mensagem de limite.`,

    'dd-tipos': `<ng-dd-file typeFileAccept="image/*" ... />
<ng-dd-file typeFileAccept=".pdf" ... />
<ng-dd-file typeFileAccept=".csv,application/json" ... />

// Extensão (.pdf, sem diferenciar maiúsculas), curinga de MIME (image/*) ou MIME exato, separados por vírgula.
// Vale para o seletor e para soltar: arquivo fora da lista emite fileError type 'type'.`,

    'dd-unico': `<ng-dd-file [multiple]="false" [maxFiles]="1" ... />

// maxFiles = 1 limita a lista; multiple = false só restringe o seletor nativo.`,

    'dd-visual': `<ng-dd-file
    [labels]="{ text: 'Drop the files here', btn: 'CHOOSE FILES' }"
    [btnClass]="{ file: 'btn btn-outline-primary', remove: 'btn btn-sm btn-outline-danger' }"
    ... />

// btnClass.file: botão de seleção; btnClass.remove: botão Remover de cada linha.
// File.url, se existir, vira o href do nome na lista.`,

};

import { Directive, output, signal } from '@angular/core';

@Directive({
    selector: '[ddFile]',
    standalone: true,
    host: {
        '[class.fileover]': 'fileOver()',
        '(dragover)': 'onDragOver($event)',
        '(dragleave)': 'onDragLeave($event)',
        '(drop)': 'onDrop($event)',
    },
})
export class NgDdFileDirective {

    readonly droppedFile = output<FileList>();

    protected readonly fileOver = signal(false);

    protected onDragOver(event: DragEvent): void {
        event.preventDefault();
        event.stopPropagation();
        // Texto ou link arrastado não são arquivos: sem destaque.
        const types = event.dataTransfer?.types;
        this.fileOver.set(!types || Array.from(types).includes('Files'));
    }

    protected onDragLeave(event: DragEvent): void {
        event.preventDefault();
        event.stopPropagation();
        // Passar para um filho da área dispara dragleave: o destaque só sai ao deixar a área.
        const target = event.currentTarget as Node | null;
        if (target && event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) {
            return;
        }
        this.fileOver.set(false);
    }

    protected onDrop(event: DragEvent): void {
        event.preventDefault();
        event.stopPropagation();
        this.fileOver.set(false);
        const files = event.dataTransfer?.files;
        if (files?.length) {
            this.droppedFile.emit(files);
        }
    }

}

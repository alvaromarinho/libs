import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { locate } from '../navigation';

@Injectable({ providedIn: 'root' })
export class CatalogTitleStrategy extends TitleStrategy {

    private title = inject(Title);

    override updateTitle(state: RouterStateSnapshot): void {
        const at = locate(state.url);
        this.title.setTitle(at ? `${at.item.label} (${at.version.lib}) - Alvaro Marinho` : 'Libs de front-end - Alvaro Marinho');
    }

}

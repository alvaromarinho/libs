import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { configureToast } from '@alvaromarinho/ui-core/toast';
import { NgBsModalServiceComponent } from 'ng-bs-modal-service';
import { NgBsToastServiceComponent } from 'ng-bs-toast-service';
import { CATALOG, GROUPS } from './navigation';
import { ShellService } from './shared/shell.service';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    imports: [
        RouterOutlet,
        RouterLink,
        NgBsModalServiceComponent,
        NgBsToastServiceComponent,
    ]
})
export class AppComponent {

    darkMode = signal(document.documentElement.getAttribute('data-bs-theme') === 'dark');

    readonly groups = GROUPS.map(name => ({ name, items: CATALOG.filter(item => item.group === name) }));
    readonly shell = inject(ShellService);

    constructor() {
        effect(() => {
            const plain = this.shell.isPlain();
            document.documentElement.toggleAttribute('data-plain', plain);
            document.getElementById('ui-base')?.setAttribute('media', plain ? 'all' : 'not all');
            document.getElementById('ui-skin')?.setAttribute('media', plain ? 'not all' : 'all');
        });
        configureToast({ regionLabel: 'Notificações', closeLabel: 'Fechar' });
        const system = matchMedia('(prefers-color-scheme: dark)');
        const follow = (event: MediaQueryListEvent) => {
            if (!localStorage.getItem('theme')) {
                this.applyTheme(event.matches);
            }
        };
        system.addEventListener('change', follow);
        inject(DestroyRef).onDestroy(() => system.removeEventListener('change', follow));
    }

    toggleDarkMode() {
        this.applyTheme(!this.darkMode());
        localStorage.setItem('theme', this.darkMode() ? 'dark' : 'light');
    }

    private applyTheme(dark: boolean) {
        this.darkMode.set(dark);
        const root = document.documentElement;
        root.classList.add('no-transition');
        root.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
        requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('no-transition')));
    }

}

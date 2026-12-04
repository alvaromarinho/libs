import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { configureToast } from '@alvaromarinho/ui-core/toast';
import { NgCollapseComponent } from 'ng-collapse';
import { NgBsModalServiceComponent } from 'ng-bs-modal-service';
import { NgBsToastServiceComponent } from 'ng-bs-toast-service';
import { SECTIONS, SectionId, sectionOf } from './navigation';

function firstPath(id: SectionId): string {
    return SECTIONS.find(section => section.id === id)?.items[0].path ?? '/';
}

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    imports: [
        NgTemplateOutlet,
        RouterOutlet,
        RouterLink,
        RouterLinkActive,
        NgCollapseComponent,
        NgBsModalServiceComponent,
        NgBsToastServiceComponent,
    ]
})
export class AppComponent {

    readonly sections = SECTIONS;
    toggleNav = signal(false);
    darkMode = signal(document.documentElement.getAttribute('data-bs-theme') === 'dark');
    bootstrapCss = signal(localStorage.getItem('bs-css') !== 'off');
    lastPath = signal<Record<SectionId, string>>({
        angular: firstPath('angular'),
        native: firstPath('native'),
    });

    private router = inject(Router);
    private url = toSignal(
        this.router.events.pipe(
            filter(event => event instanceof NavigationEnd),
            map(event => event.urlAfterRedirects),
        ),
        { initialValue: this.router.url },
    );

    section = computed(() => sectionOf(this.url()));
    current = computed(() => SECTIONS.find(section => section.id === this.section()) ?? null);
    isPlain = computed(() => this.section() === 'native' && !this.bootstrapCss());
    currentItem = computed(() => this.current()?.items.find(item => this.url().startsWith(item.path)) ?? null);

    constructor() {
        effect(() => {
            const plain = this.isPlain();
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
        this.router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(event => {
            const id = sectionOf(event.urlAfterRedirects);
            this.toggleNav.set(false);
            if (id) {
                this.lastPath.update(paths => ({ ...paths, [id]: event.urlAfterRedirects.split(/[?#]/)[0] }));
            }
        });
    }

    toggleBootstrapCss() {
        this.bootstrapCss.update(value => !value);
        localStorage.setItem('bs-css', this.bootstrapCss() ? 'on' : 'off');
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

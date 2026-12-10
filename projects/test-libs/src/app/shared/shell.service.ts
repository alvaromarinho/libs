import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { locate } from '../navigation';

@Injectable({ providedIn: 'root' })
export class ShellService {

    bootstrapCss = signal(localStorage.getItem('bs-css') !== 'off');

    private router = inject(Router);
    private url = toSignal(
        this.router.events.pipe(
            filter(event => event instanceof NavigationEnd),
            map(event => event.urlAfterRedirects),
        ),
        { initialValue: location.pathname },
    );

    current = computed(() => locate(this.url()));
    isPlain = computed(() => this.current()?.version.native === true && !this.bootstrapCss());

    setBootstrapCss(on: boolean) {
        this.bootstrapCss.set(on);
        localStorage.setItem('bs-css', on ? 'on' : 'off');
    }

}

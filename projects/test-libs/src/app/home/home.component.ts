import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SECTIONS } from '../navigation';

@Component({
    selector: 'app-home',
    imports: [RouterLink],
    templateUrl: './home.component.html'
})
export class HomeComponent {

    readonly sections = SECTIONS;
    readonly install: Record<string, string> = {
        angular: 'npm i <nome-da-lib>',
    };

    readonly core = {
        npm: 'npm i @alvaromarinho/ui-core',
        css: "@import '@alvaromarinho/ui-core/ui-core.css';",
        ts: "import { toast } from '@alvaromarinho/ui-core/toast';\n\ntoast.send('Salvo', 'Cliente cadastrado.', 'success');",
        base: "@import '@alvaromarinho/ui-core/base.css';",
    };

    readonly skin = {
        npm: 'npm i @alvaromarinho/ui-bootstrap',
        css: "@import 'bootstrap/dist/css/bootstrap.css';\n@import '@alvaromarinho/ui-core/ui-core.css';\n@import '@alvaromarinho/ui-bootstrap/ui-bootstrap.css';",
    };

}

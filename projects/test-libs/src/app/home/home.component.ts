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
        native: 'npm i @alvaromarinho/ui-core @alvaromarinho/ui-bootstrap',
    };

}

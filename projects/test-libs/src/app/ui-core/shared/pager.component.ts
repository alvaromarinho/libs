import { Component, input, output } from '@angular/core';

@Component({
    selector: 'ui-pager',
    host: { class: 'd-contents' },
    templateUrl: './pager.component.html'
})
export class PagerComponent {

    items = input.required<(number | string)[]>();
    current = input.required<number>();
    last = input.required<number>();
    label = input.required<string>();
    go = output<number>();

}

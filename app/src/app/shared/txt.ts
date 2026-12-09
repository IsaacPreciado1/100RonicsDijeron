import { Component, computed, input } from '@angular/core';

/**
 * Texto con la fuente Lalezar. Lalezar no trae el signo "¿", así que se
 * dibuja como un "?" girado.
 */
@Component({
  selector: 'app-txt',
  template: `@for (seg of parts(); track $index) {
    @if (seg === '¿') {<span class="inv">?</span>} @else {{{ seg }}}
  }`,
  styles: `
    .inv {
      display: inline-block;
      transform: rotate(180deg);
      transform-origin: 50% 46%;
    }
  `,
})
export class Txt {
  readonly text = input<string | null | undefined>('');
  readonly parts = computed(() => (this.text() ?? '').split(/(¿)/).filter((p) => p !== ''));
}

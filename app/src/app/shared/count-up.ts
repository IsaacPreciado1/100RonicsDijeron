import { Component, effect, input, signal } from '@angular/core';

/** Número que sube (o baja) animado hasta su nuevo valor. */
@Component({
  selector: 'app-count-up',
  template: `{{ shown() }}`,
})
export class CountUp {
  readonly value = input.required<number>();
  readonly duration = input(900);

  readonly shown = signal(0);
  private raf = 0;
  private first = true;

  constructor() {
    effect(() => {
      const target = this.value();
      cancelAnimationFrame(this.raf);
      if (this.first) {
        this.first = false;
        this.shown.set(target);
        return;
      }
      const from = this.shown();
      const start = performance.now();
      const dur = this.duration();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        this.shown.set(Math.round(from + (target - from) * eased));
        if (t < 1) this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
    });
  }
}

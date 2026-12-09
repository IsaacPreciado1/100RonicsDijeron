import { Component, computed, input, signal } from '@angular/core';

/**
 * Lienzo de tamaño fijo (el tamaño del frame en Figma) que se escala para
 * caber en la ventana. Así las posiciones del diseño se usan tal cual, en px.
 * El fondo cubre toda la ventana, sin barras negras.
 */
@Component({
  selector: 'app-stage',
  template: `
    <div class="bg"></div>
    <div
      class="stage"
      [style.width.px]="width()"
      [style.height.px]="height()"
      [style.transform]="transform()"
    >
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      overflow: hidden;
      background: #02104a;
    }
    .bg {
      position: absolute;
      inset: 0;
      background: url('/assets/img/fondo.jpg') center / cover no-repeat;
    }
    .stage {
      position: absolute;
      left: 50%;
      top: 50%;
      transform-origin: center center;
    }
  `,
  host: { '(window:resize)': 'fit()' },
})
export class Stage {
  readonly width = input(1920);
  readonly height = input(1280);

  private readonly viewport = signal({ w: window.innerWidth, h: window.innerHeight });

  readonly transform = computed(() => {
    const { w, h } = this.viewport();
    const scale = Math.min(w / this.width(), h / this.height());
    return `translate(-50%, -50%) scale(${scale})`;
  });

  fit(): void {
    this.viewport.set({ w: window.innerWidth, h: window.innerHeight });
  }
}

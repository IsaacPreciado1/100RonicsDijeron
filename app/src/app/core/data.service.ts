import { Injectable, signal } from '@angular/core';
import { JuegosData } from './models';

/** Carga las preguntas de public/data/juegos.json. */
@Injectable({ providedIn: 'root' })
export class DataService {
  readonly data = signal<JuegosData | null>(null);
  readonly error = signal<string | null>(null);

  constructor() {
    fetch('data/juegos.json', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d: JuegosData) => this.data.set(d))
      .catch((e) => this.error.set(`No se pudo cargar data/juegos.json (${e.message})`));
  }
}

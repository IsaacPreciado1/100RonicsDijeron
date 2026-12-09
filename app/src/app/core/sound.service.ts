import { Injectable } from '@angular/core';

/**
 * Efectos de sonido. Pon los archivos en public/assets/sounds/ con estos nombres.
 * Si un archivo no existe, simplemente no suena.
 */
export const SOUNDS = {
  intro: 'assets/sounds/intro.mp3', // pantalla de "Ronda N"
  reveal: 'assets/sounds/reveal.mp3', // respuesta correcta
  strike: 'assets/sounds/strike.mp3', // X
  teamback: 'assets/sounds/teamback.mp3', // robo de puntos
  ganador: 'assets/sounds/ganador.mp3', // ganador de la ronda
  final: 'assets/sounds/final.mp3', // ganador del juego
} as const;

export type SoundName = keyof typeof SOUNDS;

@Injectable({ providedIn: 'root' })
export class SoundService {
  private cache = new Map<SoundName, HTMLAudioElement>();

  preload(): void {
    for (const name of Object.keys(SOUNDS) as SoundName[]) this.get(name);
  }

  play(name: SoundName): void {
    const a = this.get(name);
    try {
      a.currentTime = 0;
      a.play().catch(() => {});
    } catch {
      /* sin sonido */
    }
  }

  private get(name: SoundName): HTMLAudioElement {
    let a = this.cache.get(name);
    if (!a) {
      a = new Audio(SOUNDS[name]);
      a.preload = 'auto';
      this.cache.set(name, a);
    }
    return a;
  }
}

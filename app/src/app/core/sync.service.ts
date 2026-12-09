import { Injectable, signal } from '@angular/core';
import { GameState } from './models';

/**
 * Conexión con el servidor local por WebSocket.
 * El servidor es el mismo que sirve la app, así que no hace falta configurar IP:
 * se conecta a ws://<mismo host>/ws.
 */
@Injectable({ providedIn: 'root' })
export class SyncService {
  readonly state = signal<GameState | null>(null);
  readonly connected = signal(false);
  /** Se vuelve true en cuanto llega el primer estado del servidor. */
  readonly ready = signal(false);

  private ws?: WebSocket;
  private retry = 0;
  private started = false;

  connect(): void {
    if (this.started) return;
    this.started = true;
    this.open();
    // Al regresar a la pestaña (iPad que se durmió), reconectar de inmediato.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.ws?.readyState !== WebSocket.OPEN) {
        this.ws?.close();
        this.open();
      }
    });
  }

  /** Publica un nuevo estado (solo lo usa el iPad). */
  publish(state: GameState): void {
    this.state.set(state);
    this.send({ type: 'set', state });
  }

  private send(msg: unknown): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private open(): void {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    this.ws = ws;

    ws.onopen = () => {
      this.retry = 0;
      this.connected.set(true);
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'state') {
          this.state.set(msg.state);
          this.ready.set(true);
        }
      } catch {
        /* ignorar */
      }
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.connected.set(false);
      const delay = Math.min(5000, 500 * 2 ** this.retry++);
      setTimeout(() => this.open(), delay);
    };
    ws.onerror = () => ws.close();
  }
}

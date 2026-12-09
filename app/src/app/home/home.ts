import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <img src="assets/img/logo.png" alt="100 Ronic Dijeron" />
    <nav>
      <a routerLink="/game">Pantalla (PC)</a>
      <a routerLink="/ipad">Control (iPad)</a>
    </nav>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 40px;
      background: url('/assets/img/fondo.jpg') center / cover;
    }
    img { width: min(50vw, 420px); }
    nav { display: flex; gap: 24px; flex-wrap: wrap; justify-content: center; }
    a {
      padding: 18px 36px 12px;
      border-radius: 50px;
      font-size: 32px;
      color: #fff;
      text-decoration: none;
      background: linear-gradient(#ff4fd8, #8a14d6);
      border: 4px solid #3cf0ff;
      box-shadow: 0 0 20px rgba(60, 240, 255, .5);
    }
  `,
})
export class Home {}

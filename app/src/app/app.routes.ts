import { Routes } from '@angular/router';
import { GameScreen } from './game/game-screen';
import { Home } from './home/home';
import { Ipad } from './ipad/ipad';

export const routes: Routes = [
  { path: '', component: Home, title: '100 Ronic Dijeron' },
  { path: 'game', component: GameScreen, title: '100 Ronic Dijeron · Pantalla' },
  { path: 'ipad', component: Ipad, title: '100 Ronic Dijeron · Control' },
  { path: '**', redirectTo: '' },
];

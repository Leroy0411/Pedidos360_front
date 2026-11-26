import { Component } from '@angular/core';

/** Ruta de retorno del Hosted UI de Cognito; AuthService procesa el code y redirige. */
@Component({
  selector: 'app-callback',
  standalone: true,
  template: `<p class="msg">Completando inicio de sesión…</p>`,
  styles: `.msg { text-align: center; padding: 3rem 1rem; color: #555; }`,
})
export class CallbackComponent {}

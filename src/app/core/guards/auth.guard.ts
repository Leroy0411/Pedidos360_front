import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Protege rutas: si no hay sesión válida, inicia el flujo OAuth 2.0 con Cognito. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  await auth.init();
  if (auth.isLoggedIn()) return true;
  auth.login(state.url);
  return false;
};

/** Solo usuarios del grupo ADMIN de Cognito. */
export const adminGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  await auth.init();
  if (!auth.isLoggedIn()) {
    auth.login(state.url);
    return false;
  }
  return auth.isAdmin();
};

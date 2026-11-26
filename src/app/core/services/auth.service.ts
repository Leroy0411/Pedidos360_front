import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { OAuthService } from 'angular-oauth2-oidc';
import { authConfig, cognitoLogoutUrl } from '../../auth/oauth.config';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly oauth = inject(OAuthService);
  private readonly router = inject(Router);

  readonly roles = signal<string[]>([]);
  readonly loggedIn = signal(false);
  private initPromise?: Promise<void>;

  /** Configura OIDC, procesa el ?code= del callback y deja la sesión lista. */
  init(): Promise<void> {
    this.initPromise ??= this.doInit();
    return this.initPromise;
  }

  private async doInit(): Promise<void> {
    this.oauth.configure(authConfig);
    await this.oauth.loadDiscoveryDocumentAndTryLogin();
    this.oauth.setupAutomaticSilentRefresh();
    this.syncState();

    // Tras volver del Hosted UI, salir de /callback hacia el inicio
    if (this.loggedIn() && window.location.pathname === '/callback') {
      await this.router.navigateByUrl('/', { replaceUrl: true });
    }
  }

  private syncState(): void {
    const ok = this.oauth.hasValidIdToken();
    this.loggedIn.set(ok);
    this.roles.set(ok ? this.readGroups() : []);
  }

  login(targetUrl?: string): void {
    this.oauth.initCodeFlow(targetUrl);
  }

  logout(): void {
    this.oauth.logOut(true); // limpia tokens locales sin redirigir
    this.roles.set([]);
    this.loggedIn.set(false);
    window.location.href = cognitoLogoutUrl(); // cierra también la sesión del Hosted UI
  }

  isLoggedIn(): boolean {
    return this.loggedIn();
  }

  /** ID token: el BFF valida audiencia = client id, por eso se envía este token. */
  getIdToken(): string {
    return this.oauth.getIdToken();
  }

  getUserName(): string {
    const c = this.claims();
    return (c['name'] ?? c['email'] ?? c['cognito:username'] ?? 'Usuario') as string;
  }

  hasRole(role: string): boolean {
    return this.roles().includes(role);
  }

  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }

  private claims(): Record<string, unknown> {
    return (this.oauth.getIdentityClaims() as Record<string, unknown>) ?? {};
  }

  private readGroups(): string[] {
    const groups = this.claims()['cognito:groups'];
    return Array.isArray(groups) ? (groups as string[]) : [];
  }
}

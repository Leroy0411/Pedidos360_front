import { AuthConfig } from 'angular-oauth2-oidc';
import { environment } from '../../environments/environment';

/**
 * OAuth 2.0 Authorization Code + PKCE contra AWS Cognito (Hosted UI).
 * redirectUri se calcula con el origen actual, así el mismo build sirve en
 * localhost y en Amplify (ambas URLs deben estar registradas en el app client).
 */
export const authConfig: AuthConfig = {
  issuer: environment.issuer,
  clientId: environment.clientId,
  redirectUri: `${window.location.origin}/callback`,
  responseType: 'code',
  scope: 'openid email profile',
  showDebugInformation: !environment.production,
  // Cognito sirve los endpoints OAuth desde el dominio del Hosted UI (distinto al issuer)
  strictDiscoveryDocumentValidation: false,
  skipIssuerCheck: false,
  clearHashAfterLogin: true,
};

/** URL de cierre de sesión del Hosted UI de Cognito. */
export function cognitoLogoutUrl(): string {
  const logoutUri = encodeURIComponent(`${window.location.origin}/`);
  return `${environment.cognitoDomain}/logout?client_id=${environment.clientId}&logout_uri=${logoutUri}`;
}

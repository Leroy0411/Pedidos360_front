# Pedidos360 Frontend

Frontend Angular 19 con login **OAuth 2.0 / OpenID Connect (Authorization Code + PKCE)** contra **AWS Cognito** (Hosted UI). Consume el backend a través de **AWS API Gateway** (API Manager), que valida el JWT. Curso DSY1107 — Desarrollo Cloud Native I.

## Configuración

Editar `src/environments/environment.development.ts` (local) y `environment.production.ts` (build para Amplify):

| Campo | Descripción |
|---|---|
| `issuer` | `https://cognito-idp.<region>.amazonaws.com/<userPoolId>` |
| `clientId` | App client de Cognito (público, sin secret) |
| `cognitoDomain` | Dominio del Hosted UI |
| `apiUrl` | URL del API Gateway |

El `redirectUri` se calcula con el origen actual (`<origen>/callback`); cada origen debe estar registrado como *Callback URL* y *Sign-out URL* en el app client.

## Ejecución

```bash
npm install
npm start        # http://localhost:4200
npm run build    # salida en dist/pedidos360-frontend/browser
```

## Flujo

1. **Inicio** → "Iniciar sesión (AWS Cognito)" redirige al Hosted UI (Code + PKCE).
2. **/callback** → `AuthService` canjea el `code` y obtiene el JWT.
3. **Productos / Pedidos** → rutas protegidas por `authGuard`.
4. **API** → `authInterceptor` adjunta `Authorization: Bearer <id_token>` a las llamadas al API Gateway.
5. **Roles** → se leen del claim `cognito:groups` (`ADMIN`, `USER`).

## Estructura

```
src/app/
├── auth/oauth.config.ts            # AuthConfig Cognito + URL de logout
├── core/services/                  # AuthService, ApiService
├── core/guards/auth.guard.ts       # protege rutas
├── core/interceptors/              # adjunta JWT al API Gateway
└── pages/                          # home, callback, products, orders
```

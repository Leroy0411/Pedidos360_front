// Plantilla base: Angular la reemplaza por environment.development.ts o environment.production.ts al compilar.
export const environment = {
  production: false,
  // Cognito (IDaaS)
  issuer: 'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_V0F39CtFw',
  clientId: '5rr11djrs429m960jjjojs4thn',
  cognitoDomain: 'https://pedidos360-cloudshelluser.auth.us-east-1.amazoncognito.com',
  // API Manager (AWS API Gateway) — en local también se puede usar el BFF directo
  kafkaUiUrl: 'http://54.161.99.251:8090',
  apiUrl: 'https://crrdk83knd.execute-api.us-east-1.amazonaws.com',
};

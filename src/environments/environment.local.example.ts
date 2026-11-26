// Copia como environment.local.ts (ignorado por git) para pruebas con otro user pool.
export const environment = {
  production: false,
  issuer: 'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_XXXXXXXXX',
  clientId: 'TU-APP-CLIENT-ID',
  cognitoDomain: 'https://TU-DOMINIO.auth.us-east-1.amazoncognito.com',
  kafkaUiUrl: 'http://TU-IP-EC2:8090',
  apiUrl: 'https://TU-API-ID.execute-api.us-east-1.amazonaws.com',
};

/**
 * Polar AccessLink API Configuration
 *
 * Register your app at: https://admin.polaraccesslink.com/
 * Get your Client ID and Client Secret
 */

export const PolarConfig = {
  // OAuth2 Configuration
  clientId: process.env.EXPO_PUBLIC_POLAR_CLIENT_ID || '',
  clientSecret: process.env.EXPO_PUBLIC_POLAR_CLIENT_SECRET || '',

  // OAuth2 Endpoints
  authorizationEndpoint: 'https://flow.polar.com/oauth2/authorization',
  tokenEndpoint: 'https://polarremote.com/v2/oauth2/token',

  // API Base URL
  apiBaseUrl: 'https://www.polaraccesslink.com/v3',

  // OAuth2 Settings
  scopes: ['accesslink.read_all'],
  redirectUri: 'cyclehealth://oauth-callback', // Custom scheme for mobile

  // API Endpoints
  endpoints: {
    // User Management
    register: '/users',
    userInfo: '/users/{userId}',
    deleteUser: '/users/{userId}',

    // Exercise Data (30 days)
    exerciseTransactions: '/users/{userId}/exercise-transactions',
    exerciseDetails: '/users/{userId}/exercise-transactions/{transactionId}',

    // Activity Data (28 days)
    activityTransactions: '/users/{userId}/activity-transactions',
    activityDetails: '/users/{userId}/activity-transactions/{transactionId}',

    // Sleep Data (28 days)
    sleepTransactions: '/users/{userId}/sleep-transactions',
    sleepDetails: '/users/{userId}/sleep-transactions/{transactionId}',

    // Physical Info
    physicalInfo: '/users/{userId}/physical-information',

    // Nightly Recharge (28 days) - Recovery data
    rechargeTransactions: '/users/{userId}/nightly-recharge-transactions',
    rechargeDetails: '/users/{userId}/nightly-recharge-transactions/{transactionId}',

    // Continuous Heart Rate
    continuousHeartRate: '/users/{userId}/continuous-heart-rate',
  },
};

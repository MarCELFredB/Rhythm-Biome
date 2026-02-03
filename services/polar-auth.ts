import * as SecureStore from 'expo-secure-store';
import { dbRequest } from '../db/index';
import { PolarConfig } from '../config/polar';

interface PolarAuthTokens {
  access_token: string;
  token_type: string;
  expires_in: number;
  x_user_id: string;
}

interface StoredAuthData {
  user_id: string;
  access_token: string;
  token_type: string;
  expires_at: number;
  created_at: string;
}

const SECURE_STORE_KEY = 'polar_auth_tokens';

export class PolarAuthService {
  /**
   * Exchange authorization code for access token using PKCE
   */
  static async exchangeCodeForToken(
    code: string,
    codeVerifier: string,
    redirectUri: string
  ): Promise<PolarAuthTokens> {
    const response = await fetch(PolarConfig.tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${btoa(`${PolarConfig.clientId}:${PolarConfig.clientSecret}`)}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      }).toString(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to exchange code for token: ${response.status} - ${errorText}`);
    }

    const tokens: PolarAuthTokens = await response.json();
    return tokens;
  }

  /**
   * Registration response from Polar API
   */
  private static _lastRegistrationInfo: {
    polarUserId?: number;
    memberId?: string;
    registrationDate?: string;
  } | null = null;

  /**
   * Register user with Polar AccessLink API
   * This must be done once after getting the access token.
   * Returns registration info including polar-user-id.
   */
  static async registerUser(accessToken: string): Promise<{
    isNewRegistration: boolean;
    polarUserId?: string;
    memberId?: string;
  }> {
    const memberId = `cycle-health-${Date.now()}`;
    const response = await fetch(`${PolarConfig.apiBaseUrl}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        'member-id': memberId,
      }),
    });

    if (response.status === 409) {
      // User already registered — this is fine, fetch their info
      // User already registered - this is expected
      // Try to get user info to confirm registration
      return { isNewRegistration: false };
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to register user: ${response.status} - ${errorText}`);
    }

    // Registration succeeded — parse the response
    const data = await response.json();
    // Registration successful

    // Store registration info
    this._lastRegistrationInfo = {
      polarUserId: data['polar-user-id'],
      memberId: data['member-id'],
      registrationDate: data['registration-date'],
    };

    // Update the stored user ID if we got one from registration
    if (data['polar-user-id']) {
      await this.updateUserId(String(data['polar-user-id']));
    }

    return {
      isNewRegistration: true,
      polarUserId: data['polar-user-id'] ? String(data['polar-user-id']) : undefined,
      memberId: data['member-id'],
    };
  }

  /**
   * Verify user registration by fetching user info from Polar API.
   * Returns user info if registered, null if not.
   */
  static async verifyUserRegistration(): Promise<{
    polarUserId: string;
    firstName?: string;
    lastName?: string;
    registrationDate?: string;
  } | null> {
    const authData = await this.getTokens();
    if (!authData) {
      return null;
    }

    try {
      // The user ID in the path should match the x_user_id from token exchange
      const response = await fetch(
        `${PolarConfig.apiBaseUrl}/users/${authData.user_id}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${authData.access_token}`,
            Accept: 'application/json',
          },
        }
      );

      if (response.status === 204 || response.status === 404) {
        // User not registered or not found
        // User not found or not registered
        return null;
      }

      if (!response.ok) {
        console.error('Failed to verify user:', response.status);
        return null;
      }

      const data = await response.json();
      // User verified successfully

      return {
        polarUserId: String(data['polar-user-id']),
        firstName: data['first-name'],
        lastName: data['last-name'],
        registrationDate: data['registration-date'],
      };
    } catch (error) {
      console.error('Error verifying user registration:', error);
      return null;
    }
  }

  /**
   * Save authentication tokens securely
   */
  static async saveTokens(tokens: PolarAuthTokens): Promise<void> {
    const expiresAt = Date.now() + tokens.expires_in * 1000;
    const authData: StoredAuthData = {
      user_id: tokens.x_user_id,
      access_token: tokens.access_token,
      token_type: tokens.token_type,
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
    };

    // Save to secure store
    await SecureStore.setItemAsync(SECURE_STORE_KEY, JSON.stringify(authData));

    // Also save to database for reference
    const db = await dbRequest;
    await db.runAsync(
      `INSERT OR REPLACE INTO polar_auth (
        id, user_id, access_token, token_type, expires_at, created_at
      ) VALUES (1, ?, ?, ?, ?, ?)`,
      [
        authData.user_id,
        authData.access_token,
        authData.token_type,
        authData.expires_at,
        authData.created_at,
      ]
    );
  }

  /**
   * Get stored authentication tokens
   */
  static async getTokens(): Promise<StoredAuthData | null> {
    const authDataJson = await SecureStore.getItemAsync(SECURE_STORE_KEY);
    if (!authDataJson) {
      return null;
    }

    const authData: StoredAuthData = JSON.parse(authDataJson);

    // Check if token is expired
    if (Date.now() >= authData.expires_at) {
      await this.clearTokens();
      return null;
    }

    return authData;
  }

  /**
   * Get access token if available and not expired
   */
  static async getAccessToken(): Promise<string | null> {
    const authData = await this.getTokens();
    return authData?.access_token || null;
  }

  /**
   * Get Polar user ID
   */
  static async getPolarUserId(): Promise<string | null> {
    const authData = await this.getTokens();
    return authData?.user_id || null;
  }

  /**
   * Check if user is authenticated
   */
  static async isAuthenticated(): Promise<boolean> {
    const authData = await this.getTokens();
    return authData !== null;
  }

  /**
   * Update the stored user ID (if registration returns a different ID)
   */
  static async updateUserId(newUserId: string): Promise<void> {
    const authDataJson = await SecureStore.getItemAsync(SECURE_STORE_KEY);
    if (!authDataJson) return;

    const authData: StoredAuthData = JSON.parse(authDataJson);
    authData.user_id = newUserId;
    await SecureStore.setItemAsync(SECURE_STORE_KEY, JSON.stringify(authData));

    const db = await dbRequest;
    await db.runAsync('UPDATE polar_auth SET user_id = ? WHERE id = 1', [newUserId]);
  }

  /**
   * Clear authentication tokens (logout)
   */
  static async clearTokens(): Promise<void> {
    await SecureStore.deleteItemAsync(SECURE_STORE_KEY);
    const db = await dbRequest;
    await db.runAsync('DELETE FROM polar_auth WHERE id = 1');
  }

  /**
   * Delete user from Polar AccessLink (unlink account)
   */
  static async deleteUser(): Promise<void> {
    const authData = await this.getTokens();
    if (!authData) {
      throw new Error('Not authenticated');
    }

    const response = await fetch(
      `${PolarConfig.apiBaseUrl}/users/${authData.user_id}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authData.access_token}`,
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to delete user: ${response.status} - ${errorText}`);
    }

    await this.clearTokens();
  }
}

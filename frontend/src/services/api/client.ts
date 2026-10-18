/**
 * =============================================================================
 * CENTRALIZED API CLIENT
 * Handles Base URL, Auth Tokens, Timeouts, Error Normalization & Response Handling
 * =============================================================================
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiResponse } from './types';

const ACCESS_TOKEN_KEY = '@campus_erp_access_token_v1';
const REFRESH_TOKEN_KEY = '@campus_erp_refresh_token_v1';

import { syncServerTime } from '../../utils/dateTime';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_BACKEND_URL || 'http://127.0.0.1:4000/api/v1';

/**
 * In the shipped app, all features must communicate directly with the live backend.
 * Nothing may fall back to mock or sample data.
 */
export const isBackendEnabled = (): boolean => {
  return true;
};

export class ApiError extends Error {
  public code: string;
  public status: number;
  public details?: any;

  constructor(message: string, code: string = 'API_ERROR', status: number = 500, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

class ApiClient {
  private token: string | null = null;
  private tokenLoaded: boolean = false;

  public async getAccessToken(): Promise<string | null> {
    if (!this.tokenLoaded) {
      this.token = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
      this.tokenLoaded = true;
    }
    return this.token;
  }

  public async setTokens(accessToken: string, refreshToken?: string): Promise<void> {
    this.token = accessToken;
    this.tokenLoaded = true;
    await AsyncStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      await AsyncStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  }

  public async clearTokens(): Promise<void> {
    this.token = null;
    this.tokenLoaded = true;
    await AsyncStorage.removeItem(ACCESS_TOKEN_KEY);
    await AsyncStorage.removeItem(REFRESH_TOKEN_KEY);
  }

  public async request<T = any>(
    path: string,
    options: {
      method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
      body?: any;
      headers?: Record<string, string>;
      requiresAuth?: boolean;
      timeoutMs?: number;
    } = {}
  ): Promise<T> {
    const {
      method = 'GET',
      body,
      headers = {},
      requiresAuth = true,
      timeoutMs = 15000,
    } = options;

    const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;

    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    if (requiresAuth) {
      const token = await this.getAccessToken();
      if (token) {
        requestHeaders['Authorization'] = `Bearer ${token}`;
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers: requestHeaders,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timer);

      // Automatic server time clock sync
      const serverDateHeader = response.headers.get('date');
      if (serverDateHeader) {
        syncServerTime(serverDateHeader);
      }

      let json: ApiResponse<T>;
      const text = await response.text();
      try {
        json = text ? JSON.parse(text) : { success: response.ok };
      } catch {
        throw new ApiError(
          'Invalid response received from server.',
          'INVALID_SERVER_RESPONSE',
          response.status
        );
      }

      if (!response.ok || !json.success) {
        const error = json.error || {
          code: `HTTP_${response.status}`,
          message: 'An error occurred while processing the request.',
        };

        // User-friendly normalized messages per specifications
        let normalizedMsg = error.message;
        if (response.status === 401) {
          if (path.includes('/auth/login') || error.code === 'INVALID_CREDENTIALS') {
            normalizedMsg = 'Invalid Staff ID or password. Please verify your credentials and try again.';
          } else {
            normalizedMsg = 'Your session has expired. Please log in again.';
          }
        } else if (response.status === 403) {
          if (error.code === 'MEMBERSHIP_NOT_APPROVED') {
            normalizedMsg = error.message || 'Your account is pending departmental approval. Operational access is restricted.';
          } else if (error.code === 'MEMBERSHIP_REJECTED') {
            normalizedMsg = error.message || 'Account membership was rejected. Please contact your Department Head.';
          } else {
            normalizedMsg = error.message || "You don't have permission for this action.";
          }
        } else if (response.status === 429 || error.code === 'RATE_LIMIT_EXCEEDED') {
          normalizedMsg = 'Too many requests. Please wait a moment before retrying.';
        } else if (response.status >= 500) {
          normalizedMsg = 'An unexpected server error occurred. Please try again later.';
        }

        throw new ApiError(normalizedMsg, error.code, response.status, error.details);
      }

      return json.data as T;
    } catch (err: any) {
      clearTimeout(timer);
      if (err instanceof ApiError) {
        throw err;
      }
      if (err.name === 'AbortError') {
        throw new ApiError('Request timed out. Please check your network connection and retry.', 'TIMEOUT', 408);
      }
      throw new ApiError('Unable to connect to server. Please check your network connection.', 'NETWORK_ERROR', 0);
    }
  }

  public get<T = any>(path: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(path, { method: 'GET', headers });
  }

  public post<T = any>(path: string, body?: any, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(path, { method: 'POST', body, headers });
  }

  public patch<T = any>(path: string, body?: any, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(path, { method: 'PATCH', body, headers });
  }

  public delete<T = any>(path: string, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(path, { method: 'DELETE', headers });
  }
}

export const apiClient = new ApiClient();

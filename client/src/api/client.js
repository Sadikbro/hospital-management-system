/**
 * Axios instance for the HMS API. Adds the login token to every request and
 * turns error responses into readable messages.
 * @module api/client
 */
import axios from 'axios';

export const TOKEN_KEY = 'hms_token';

const client = axios.create({ baseURL: '/api' });

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    // eslint-disable-next-line no-param-reassign
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Extracts a user-friendly message from an API error.
 * @param {Error} err - Axios error.
 * @returns {string} Message to show.
 */
export function errorMessage(err) {
  if (err.response && err.response.data && err.response.data.message) {
    return err.response.data.message;
  }
  return 'Cannot reach the server. Is it running?';
}

/**
 * Unwraps response data.
 * @param {Promise} promise - Axios request.
 * @returns {Promise<*>} Response body.
 */
export const data = (promise) => promise.then((res) => res.data);

export default client;

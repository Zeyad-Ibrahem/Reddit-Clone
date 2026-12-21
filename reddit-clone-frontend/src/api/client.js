import axios from 'axios';
import { isExpiredSession } from '../utils/session';

export const API_URL = import.meta.env.VITE_API_URL;

export const api = axios.create({ baseURL: API_URL });

let expiredSessionHandler = null;

api.interceptors.response.use(null, (error) => {
  if (isExpiredSession(error)) expiredSessionHandler?.();
  return Promise.reject(error);
});

export function onSessionExpired(handler) {
  expiredSessionHandler = handler;
  return () => { expiredSessionHandler = null; };
}

export function bearer(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function messageFrom(error, fallback) {
  return error.response?.data?.message || fallback;
}

export function mediaUrl(url) {
  return /^https?:\/\//i.test(url) ? url : `${API_URL}${url}`;
}

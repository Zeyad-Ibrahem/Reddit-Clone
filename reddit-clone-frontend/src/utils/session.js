export function isExpiredSession(error) {
  return error.response?.status === 401 && Boolean(error.config?.headers?.Authorization);
}

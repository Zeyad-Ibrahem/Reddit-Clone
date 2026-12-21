const DEFAULT_AVATAR = 'https://www.redditstatic.com/avatars/defaults/v2/avatar_default_1.png';

export function getAvatarUrl(avatar, apiBaseUrl = import.meta.env?.VITE_API_URL ?? '') {
  if (!avatar) return DEFAULT_AVATAR;
  if (/^(https?:)?\/\//i.test(avatar)) return avatar;
  return `${apiBaseUrl.replace(/\/+$/, '')}/${avatar.replace(/^\/+/, '')}`;
}

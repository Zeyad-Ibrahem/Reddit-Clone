import { api, bearer } from './client';

export async function setMembership(communityId, shouldJoin, token) {
  const action = shouldJoin ? 'join' : 'leave';
  const response = await api.post(`/api/communities/${communityId}/${action}`, {}, { headers: bearer(token) });
  return response.data;
}

export async function fetchJoinedCommunities(user) {
  const response = await api.get('/api/communities');
  return response.data.filter((community) => community.members.includes(user._id));
}

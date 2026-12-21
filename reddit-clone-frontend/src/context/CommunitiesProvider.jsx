import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { CommunitiesContext } from './communities-context';

async function fetchCommunities() {
  const response = await api.get('/api/communities');
  return response.data;
}

export function CommunitiesProvider({ children }) {
  const [communities, setCommunities] = useState([]);

  useEffect(() => {
    let active = true;
    fetchCommunities()
      .then((loaded) => active && setCommunities(loaded))
      .catch(() => active && setCommunities([]));
    return () => { active = false; };
  }, []);

  const reloadCommunities = useCallback(() => fetchCommunities().then(setCommunities).catch(() => {}), []);

  return (
    <CommunitiesContext.Provider value={{ communities, reloadCommunities }}>
      {children}
    </CommunitiesContext.Provider>
  );
}

import { createContext } from 'react';

export const CommunitiesContext = createContext({ communities: [], reloadCommunities: () => {} });

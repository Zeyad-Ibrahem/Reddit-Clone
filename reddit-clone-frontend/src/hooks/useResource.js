import { useCallback, useEffect, useState } from 'react';
import { api, bearer, messageFrom } from '../api/client';

export function useResource(path, token, fallbackMessage) {
  const [state, setState] = useState({ path, data: null, error: '' });

  const current = state.path === path ? state : { path, data: null, error: '' };
  if (state.path !== path) setState(current);

  useEffect(() => {
    let active = true;
    api.get(path, { headers: bearer(token) })
      .then(({ data }) => active && setState({ path, data, error: '' }))
      .catch((err) => active && setState({ path, data: null, error: messageFrom(err, fallbackMessage) }));
    return () => { active = false; };
  }, [path, token, fallbackMessage]);

  const setData = useCallback((update) => {
    setState((previous) => ({ ...previous, data: update(previous.data) }));
  }, []);

  return { data: current.data, error: current.error, setData };
}

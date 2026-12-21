import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { getAvatarUrl } from '../utils/avatar';
import { useClickOutside } from '../hooks/useClickOutside';

const NO_RESULTS = { term: '', users: [], communities: [] };
const DEBOUNCE_MS = 300;

export default function SearchBox() {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState(NO_RESULTS);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(boxRef, close);

  useEffect(() => {
    const query = term.trim();
    if (!query) return;
    const timer = setTimeout(() => {
      api.get('/api/search', { params: { q: query } })
        .then(({ data }) => {
          setResults({ term: query, ...data });
          setOpen(true);
        })
        .catch(() => setResults({ ...NO_RESULTS, term: query }));
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [term]);

  const reset = () => {
    setOpen(false);
    setTerm('');
    setResults(NO_RESULTS);
  };

  const isCurrent = results.term === term.trim();
  const hasResults = results.users.length > 0 || results.communities.length > 0;

  return (
    <div className="search" ref={boxRef}>
      <span className="logo-mark search-logo" aria-hidden="true" />
      <input
        type="search"
        placeholder="Search communities and users"
        className="search-input"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        onFocus={() => term && setOpen(true)}
        aria-label="Search"
      />

      {open && term.trim() && isCurrent && (
        <div className="dropdown">
          {!hasResults && <p className="dropdown-empty">No matches</p>}
          {results.communities.length > 0 && (
            <div className="dropdown-section">
              <h4>Communities</h4>
              {results.communities.map((community) => (
                <Link key={community._id} to={`/community/${community._id}`} className="dropdown-item" onClick={reset}>
                  <span className="community-icon community-icon-sm">r/</span>
                  r/{community.name}
                </Link>
              ))}
            </div>
          )}
          {results.users.length > 0 && (
            <div className="dropdown-section">
              <h4>Users</h4>
              {results.users.map((user) => (
                <Link key={user._id} to={`/user/${user.username}`} className="dropdown-item" onClick={reset}>
                  <img src={getAvatarUrl(user.avatar)} className="avatar-xs" alt="" />
                  u/{user.username}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/auth-context';
import { api, bearer, messageFrom } from '../api/client';
import PostCard from './PostCard';
import { SortTabs, Pager } from './FeedControls';

export default function PostFeed({ path, feed, emptyMessage }) {
  const { token } = useContext(AuthContext);
  const [sort, setSort] = useState('new');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const source = `${path}|${feed}`;
  const [shownSource, setShownSource] = useState(source);
  if (shownSource !== source) {
    setShownSource(source);
    setPage(1);
    setResult(null);
  }

  useEffect(() => {
    let active = true;
    api.get(path, { params: { sort, page, feed }, headers: bearer(token) })
      .then(({ data }) => {
        if (!active) return;
        setResult(data);
        setError('');
      })
      .catch((err) => active && setError(messageFrom(err, 'Could not load posts')));
    return () => { active = false; };
  }, [path, feed, sort, page, token]);

  const changeSort = (value) => {
    setSort(value);
    setPage(1);
  };

  const removePost = (postId) => {
    setResult((current) => ({ ...current, posts: current.posts.filter((post) => post._id !== postId) }));
  };

  return (
    <section className="post-feed">
      <SortTabs sort={sort} onChange={changeSort} />
      {error && <p className="error-message">{error}</p>}
      {!result && !error && <p className="loading">Loading posts...</p>}
      {result?.posts.length === 0 && <div className="card empty-state">{emptyMessage}</div>}
      {result?.posts.map((post) => (
        <PostCard key={post._id} post={post} preview onDeleted={removePost} />
      ))}
      <Pager page={page} totalPages={result?.totalPages ?? 0} onChange={setPage} />
    </section>
  );
}

import { useEffect, useState } from 'react';
import { api } from '../api/client';

const REFRESH_MS = 30 * 60 * 1000;

export default function NewsSidebar() {
  const [articles, setArticles] = useState(null);

  useEffect(() => {
    const load = () => api.get('/api/news/trending', { timeout: 8000 })
      .then(({ data }) => setArticles(data.articles ?? []))
      .catch(() => setArticles([]));
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="card side-card">
      <h3 className="side-card-title">Trending today</h3>
      {articles === null && <p className="muted">Loading...</p>}
      {articles?.length === 0 && <p className="muted">No headlines right now</p>}
      {articles?.map((article) => (
        <a key={article.url} href={article.url} target="_blank" rel="noopener noreferrer" className="news-item">
          <h4>{article.title}</h4>
          <p className="muted">{article.source} · {new Date(article.publishedAt).toLocaleDateString()}</p>
        </a>
      ))}
      <p className="side-card-note">Sample headlines for the demo</p>
    </div>
  );
}

import { useContext, useState } from 'react';
import { AuthContext } from '../context/auth-context';
import PostFeed from '../components/PostFeed';
import NewsSidebar from '../components/NewsSidebar';

const FEEDS = [
  { value: 'joined', label: 'Your communities', empty: 'Join a community to fill your home feed.' },
  { value: 'all', label: 'All', empty: 'No posts yet. Be the first to share something.' }
];

export default function Home() {
  const { user } = useContext(AuthContext);
  const [chosenFeed, setChosenFeed] = useState('joined');
  const feed = FEEDS.find(({ value }) => value === (user ? chosenFeed : 'all'));

  return (
    <div className="page-columns">
      <div className="page-main">
        {user && (
          <div className="card tab-bar">
            {FEEDS.map(({ value, label }) => (
              <button
                key={value}
                className={`tab ${feed.value === value ? 'tab-active' : ''}`}
                aria-pressed={feed.value === value}
                onClick={() => setChosenFeed(value)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <PostFeed path="/api/posts" feed={feed.value === 'joined' ? 'joined' : undefined} emptyMessage={feed.empty} />
      </div>
      <aside className="page-aside">
        <NewsSidebar />
      </aside>
    </div>
  );
}

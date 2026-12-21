import { useContext, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { CommunitiesContext } from '../context/communities-context';
import { messageFrom } from '../api/client';
import { setMembership } from '../api/communities';
import { useResource } from '../hooks/useResource';
import { isMemberOf, sameId } from '../utils/membership';
import PostFeed from '../components/PostFeed';

export default function Community() {
  const { id } = useParams();
  const { user, token } = useContext(AuthContext);
  const { reloadCommunities } = useContext(CommunitiesContext);
  const { data: community, error: loadError, setData: setCommunity } = useResource(`/api/communities/${id}`, null, 'Community not found');
  const [error, setError] = useState('');

  if (loadError) return <div className="card empty-state">{loadError}</div>;
  if (!community) return <p className="loading">Loading community...</p>;

  const isMember = isMemberOf(community.members, user);
  const isModerator = sameId(community.creator, user);

  const toggleMembership = async () => {
    setError('');
    try {
      const data = await setMembership(id, !isMember, token);
      setCommunity((current) => ({ ...current, members: data.community.members }));
      reloadCommunities();
    } catch (err) {
      setError(messageFrom(err, 'Could not update your membership'));
    }
  };

  return (
    <>
      <header className="community-banner">
        <div className="community-banner-strip" />
        <div className="community-banner-body">
          <span className="community-icon">r/</span>
          <h1>r/{community.name}</h1>
          {user && isModerator && <span className="badge">Moderator</span>}
          {user && !isModerator && (
            <button onClick={toggleMembership} className={isMember ? 'btn-secondary' : 'btn-primary'}>
              {isMember ? 'Joined' : 'Join'}
            </button>
          )}
        </div>
        {error && <p className="error-message">{error}</p>}
      </header>

      <div className="page-columns">
        <div className="page-main">
          <PostFeed path={`/api/posts/community/${id}`} emptyMessage="There are no posts here yet." />
        </div>
        <aside className="page-aside">
          <div className="card side-card">
            <h3 className="side-card-title">About community</h3>
            <p>{community.description}</p>
            <p className="side-card-stat"><strong>{community.members.length}</strong> members</p>
            {community.creator?.username && <p className="muted">Moderator: u/{community.creator.username}</p>}
          </div>
        </aside>
      </div>
    </>
  );
}

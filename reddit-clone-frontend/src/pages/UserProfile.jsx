import { useContext } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { useResource } from '../hooks/useResource';
import { getAvatarUrl } from '../utils/avatar';
import PostFeed from '../components/PostFeed';

export default function UserProfile() {
  const { username } = useParams();
  const { user } = useContext(AuthContext);
  const { data: profile, error } = useResource(`/api/users/${username}`, null, 'User not found');

  if (error) return <div className="card empty-state">{error}</div>;
  if (!profile) return <p className="loading">Loading profile...</p>;

  return (
    <div className="page-columns">
      <div className="page-main">
        <h2 className="page-heading">Posts by u/{profile.username}</h2>
        <PostFeed path={`/api/posts/user/${profile.username}`} emptyMessage="This user hasn't posted anything yet." />
      </div>
      <aside className="page-aside">
        <div className="card side-card profile-card">
          <img src={getAvatarUrl(profile.avatar)} alt="" className="avatar-lg" />
          <h2>u/{profile.username}</h2>
          {profile.bio && <p>{profile.bio}</p>}
          <p className="muted">Joined {new Date(profile.createdAt).toLocaleDateString()}</p>
          {user && user.username !== profile.username && (
            <Link to={`/chat/${profile.username}`} className="btn-primary">Chat</Link>
          )}
        </div>
      </aside>
    </div>
  );
}

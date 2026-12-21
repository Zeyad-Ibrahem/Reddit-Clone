import { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { CommunitiesContext } from '../context/communities-context';
import { isMemberOf, memberLabel } from '../utils/membership';
import { HomeIcon, PlusIcon } from './Icons';

function CommunityLinks({ title, communities }) {
  if (communities.length === 0) return null;
  return (
    <div className="sidebar-section">
      <p className="sidebar-label">{title}</p>
      {communities.map((community) => (
        <NavLink key={community._id} to={`/community/${community._id}`} className="sidebar-link">
          <span className="community-icon community-icon-sm">r/</span>
          <span className="sidebar-community">
            r/{community.name}
            <small className="sidebar-members">{memberLabel(community.members)}</small>
          </span>
        </NavLink>
      ))}
    </div>
  );
}

export default function Sidebar() {
  const { user } = useContext(AuthContext);
  const { communities } = useContext(CommunitiesContext);

  const joined = communities.filter((community) => isMemberOf(community.members, user));
  const others = communities.filter((community) => !isMemberOf(community.members, user));

  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <NavLink to="/" end className="sidebar-link"><HomeIcon /> Home</NavLink>
        <NavLink to="/create-community" className="sidebar-link"><PlusIcon /> Start a community</NavLink>
      </div>
      {user && <CommunityLinks title="Your communities" communities={joined} />}
      <CommunityLinks title="Explore" communities={others} />
    </aside>
  );
}

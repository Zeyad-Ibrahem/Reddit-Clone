import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { getAvatarUrl } from '../utils/avatar';
import SearchBox from './SearchBox';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user, token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const logOut = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">
        <span className="logo-mark" aria-hidden="true" />
        <span className="logo-text">reddit</span>
      </Link>

      <SearchBox />

      <div className="navbar-actions">
        {user ? (
          <>
            <Link to="/create-post" className="btn-ghost">+ Create</Link>
            <Link to="/create-community" className="btn-ghost">New community</Link>
            <NotificationBell token={token} />
            <Link to="/profile" className="navbar-user">
              <img src={getAvatarUrl(user.avatar)} alt="" className="avatar-sm" />
              <span>{user.username}</span>
            </Link>
            <button onClick={logOut} className="btn-secondary">Log out</button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn-secondary">Log in</Link>
            <Link to="/register" className="btn-primary">Sign up</Link>
          </>
        )}
      </div>
    </nav>
  );
}

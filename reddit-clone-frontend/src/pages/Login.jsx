import { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { api, messageFrom } from '../api/client';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useContext(AuthContext);

  const submit = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.post('/api/auth/login', { email, password });
      login(data.user, data.token);
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      setError(messageFrom(err, 'Could not log in'));
    }
  };

  return (
    <div className="form-page">
      <div className="card form-card">
        <h2>Log in</h2>
        {location.state?.registered && <p className="success-message">Account created. You can log in now.</p>}
        {location.state?.expired && <p className="notice">Your session expired. Please log in again.</p>}
        {error && <p className="error-message">{error}</p>}

        <form onSubmit={submit} className="stack-form">
          <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" className="btn-primary">Log in</button>
        </form>

        <p className="form-switch">New here? <Link to="/register">Sign up</Link></p>
      </div>
    </div>
  );
}

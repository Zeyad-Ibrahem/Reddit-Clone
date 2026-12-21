import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, messageFrom } from '../api/client';

const EMPTY_FORM = { username: '', email: '', password: '' };

export default function Register() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    try {
      await api.post('/api/auth/register', form);
      navigate('/login', { state: { registered: true } });
    } catch (err) {
      setError(messageFrom(err, 'Could not create the account'));
    }
  };

  return (
    <div className="form-page">
      <div className="card form-card">
        <h2>Sign up</h2>
        {error && <p className="error-message">{error}</p>}

        <form onSubmit={submit} className="stack-form">
          <input placeholder="Username" value={form.username} onChange={update('username')} pattern="\w{3,20}" title="3-20 letters, numbers or underscores" required />
          <input type="email" placeholder="Email" value={form.email} onChange={update('email')} required />
          <input type="password" placeholder="Password (8+ characters)" value={form.password} onChange={update('password')} minLength={8} required />
          <button type="submit" className="btn-primary">Sign up</button>
        </form>

        <p className="form-switch">Already have an account? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  );
}

import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/auth-context';
import { api, bearer, messageFrom } from '../api/client';
import { getAvatarUrl } from '../utils/avatar';

const EMPTY_FORM = { username: '', email: '', bio: '' };
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export default function Profile() {
  const { token, login } = useContext(AuthContext);
  const [form, setForm] = useState(EMPTY_FORM);
  const [avatar, setAvatar] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [status, setStatus] = useState({ ok: true, message: '' });

  useEffect(() => {
    let active = true;
    api.get('/api/users/profile', { headers: bearer(token) })
      .then(({ data }) => {
        if (!active) return;
        setForm({ username: data.username, email: data.email, bio: data.bio ?? '' });
        setAvatar(getAvatarUrl(data.avatar));
      })
      .catch((err) => active && setStatus({ ok: false, message: messageFrom(err, 'Could not load your profile') }));
    return () => { active = false; };
  }, [token]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  const chooseFile = (event) => {
    const selected = event.target.files[0];
    if (!selected) return;
    if (selected.size > MAX_AVATAR_BYTES) {
      event.target.value = '';
      return setStatus({ ok: false, message: 'Avatars can be at most 5 MB' });
    }
    setStatus({ ok: true, message: '' });
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const save = async (event) => {
    event.preventDefault();
    const body = new FormData();
    Object.entries(form).forEach(([field, value]) => body.append(field, value));
    if (file) body.append('avatar', file);

    try {
      const { data } = await api.put('/api/users/profile', body, { headers: bearer(token) });
      login(data.user, data.token);
      setStatus({ ok: true, message: 'Profile saved' });
    } catch (err) {
      setStatus({ ok: false, message: messageFrom(err, 'Could not save your profile') });
    }
  };

  return (
    <div className="form-page">
      <div className="card form-card">
        <h2>Your profile</h2>
        {status.message && <p className={status.ok ? 'success-message' : 'error-message'}>{status.message}</p>}

        <form onSubmit={save} className="stack-form">
          <div className="avatar-picker">
            <img src={preview || avatar || getAvatarUrl()} alt="Your avatar" className="avatar-lg" />
            <input type="file" accept="image/png,image/jpeg" onChange={chooseFile} />
          </div>

          <label htmlFor="profile-username">Username</label>
          <input id="profile-username" value={form.username} onChange={update('username')} required />

          <label htmlFor="profile-email">Email</label>
          <input id="profile-email" type="email" value={form.email} onChange={update('email')} required />

          <label htmlFor="profile-bio">About you</label>
          <textarea id="profile-bio" value={form.bio} onChange={update('bio')} maxLength={300} rows={3} />

          <button type="submit" className="btn-primary">Save changes</button>
        </form>
      </div>
    </div>
  );
}

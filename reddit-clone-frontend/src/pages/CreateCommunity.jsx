import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { CommunitiesContext } from '../context/communities-context';
import { api, bearer, messageFrom } from '../api/client';

export default function CreateCommunity() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const { token } = useContext(AuthContext);
  const { reloadCommunities } = useContext(CommunitiesContext);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.post('/api/communities', { name, description }, { headers: bearer(token) });
      await reloadCommunities();
      navigate(`/community/${data._id}`);
    } catch (err) {
      setError(messageFrom(err, 'Could not create the community'));
    }
  };

  return (
    <div className="form-page">
      <div className="card form-card">
        <h2>Create a community</h2>
        {error && <p className="error-message">{error}</p>}

        <form onSubmit={submit} className="stack-form">
          <label htmlFor="community-name">Name</label>
          <input
            id="community-name"
            placeholder="programming"
            value={name}
            onChange={(e) => setName(e.target.value)}
            pattern="\w{3,21}"
            title="3-21 letters, numbers or underscores"
            required
          />
          <label htmlFor="community-description">Description</label>
          <textarea
            id="community-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={500}
            rows={4}
            required
          />
          <button type="submit" className="btn-primary">Create community</button>
        </form>
      </div>
    </div>
  );
}

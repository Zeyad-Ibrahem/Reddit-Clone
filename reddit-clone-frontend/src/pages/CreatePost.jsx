import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { api, bearer, messageFrom } from '../api/client';
import { fetchJoinedCommunities } from '../api/communities';
import { ACCEPTED_TYPES, checkFiles } from '../utils/files';

const MAX_FILES = 5;

function attachmentOf(file) {
  return { file, url: URL.createObjectURL(file), type: file.type.startsWith('video/') ? 'video' : 'image' };
}

export default function CreatePost() {
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();
  const [communities, setCommunities] = useState(null);
  const [communityId, setCommunityId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [error, setError] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchJoinedCommunities(user)
      .then((joined) => {
        if (!active) return;
        setCommunities(joined);
        setCommunityId(joined[0]?._id ?? '');
      })
      .catch((err) => active && setError(messageFrom(err, 'Could not load your communities')));
    return () => { active = false; };
  }, [user]);

  const addFiles = (event) => {
    const { accepted, problems } = checkFiles(Array.from(event.target.files ?? []));
    event.target.value = '';
    if (attachments.length + accepted.length > MAX_FILES) return setError(`You can attach at most ${MAX_FILES} files`);
    setError(problems.join('. '));
    setAttachments([...attachments, ...accepted.map(attachmentOf)]);
  };

  const removeAttachment = (removed) => {
    URL.revokeObjectURL(removed.url);
    setAttachments(attachments.filter((attachment) => attachment !== removed));
  };

  const submit = async (event) => {
    event.preventDefault();
    const body = new FormData();
    body.append('title', title);
    body.append('content', content);
    body.append('communityId', communityId);
    attachments.forEach(({ file }) => body.append('media', file));

    setPosting(true);
    try {
      const { data } = await api.post('/api/posts', body, { headers: bearer(token) });
      navigate(`/post/${data._id}`);
    } catch (err) {
      setError(messageFrom(err, 'Could not create the post'));
    } finally {
      setPosting(false);
    }
  };

  if (!communities) return <p className="loading">Loading your communities...</p>;

  if (communities.length === 0) {
    return (
      <div className="card empty-state">
        <h2>Join a community first</h2>
        <p>You can only post in communities you have joined.</p>
        <Link to="/" className="btn-secondary">Browse communities</Link>
      </div>
    );
  }

  return (
    <div className="form-page">
      <div className="card form-card form-card-wide">
        <h2>Create a post</h2>
        {error && <p className="error-message">{error}</p>}

        <form onSubmit={submit} className="stack-form">
          <label htmlFor="post-community">Community</label>
          <select id="post-community" value={communityId} onChange={(e) => setCommunityId(e.target.value)}>
            {communities.map((community) => (
              <option key={community._id} value={community._id}>r/{community.name}</option>
            ))}
          </select>

          <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} required />
          <textarea placeholder="Text (optional)" value={content} onChange={(e) => setContent(e.target.value)} rows={8} />

          <label htmlFor="post-media">Up to {MAX_FILES} files: JPG or PNG up to 10 MB, MP4 or MOV up to 50 MB</label>
          <input
            id="post-media"
            type="file"
            multiple
            accept={ACCEPTED_TYPES}
            onChange={addFiles}
            disabled={attachments.length >= MAX_FILES}
            className="file-drop"
          />

          {attachments.length > 0 && (
            <div className="preview-grid">
              {attachments.map((attachment) => (
                <div key={attachment.url} className="preview-item">
                  {attachment.type === 'image' ? <img src={attachment.url} alt={attachment.file.name} /> : <video src={attachment.url} />}
                  <button
                    type="button"
                    className="preview-remove"
                    aria-label={`Remove ${attachment.file.name}`}
                    onClick={() => removeAttachment(attachment)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="button-row button-row-end">
            <button type="button" className="btn-secondary" onClick={() => navigate(-1)} disabled={posting}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={posting}>{posting ? 'Posting...' : 'Post'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

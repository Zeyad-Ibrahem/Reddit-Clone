import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { api, bearer, messageFrom } from '../api/client';
import { sameId } from '../utils/membership';
import { timeAgo } from '../utils/time';
import { getAvatarUrl } from '../utils/avatar';
import VoteButtons from './VoteButtons';
import PostMedia from './PostMedia';
import PostEditor from './PostEditor';
import { CommentIcon, SparkIcon } from './Icons';

const PREVIEW_LENGTH = 300;

function textOf(post) {
  return { title: post.title, content: post.content ?? '' };
}

function commentLabel(count) {
  if (count === undefined) return 'Comments';
  return `${count} ${count === 1 ? 'comment' : 'comments'}`;
}

export default function PostCard({ post, preview = false, onDeleted }) {
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();
  const [text, setText] = useState(() => textOf(post));
  const [shownPost, setShownPost] = useState(post);
  const [editing, setEditing] = useState(false);
  const [summary, setSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const [error, setError] = useState('');

  if (shownPost !== post) {
    setShownPost(post);
    setText(textOf(post));
  }

  const isAuthor = sameId(post.author, user);
  const isModerator = sameId(post.community?.creator, user);
  const postUrl = `/post/${post._id}`;

  const attempt = async (action, fallback) => {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(messageFrom(err, fallback));
    }
  };

  const summarize = () => {
    if (!token) return navigate('/login');
    setSummarizing(true);
    return attempt(async () => {
      const { data } = await api.get(`/api/posts/${post._id}/summarize`, { headers: bearer(token) });
      setSummary(data.summary);
    }, 'The AI summary failed').finally(() => setSummarizing(false));
  };

  const save = (draft) => attempt(async () => {
    const { data } = await api.put(`/api/posts/${post._id}`, draft, { headers: bearer(token) });
    setText(textOf(data));
    setEditing(false);
  }, 'Could not save the post');

  const remove = () => {
    if (!window.confirm(isAuthor ? 'Delete this post?' : 'Remove this post from the community?')) return;
    attempt(async () => {
      await api.delete(`/api/posts/${post._id}`, { headers: bearer(token) });
      onDeleted?.(post._id);
    }, 'Could not delete the post');
  };

  return (
    <article className="card post-card">
      <div className="post-main">
        <p className="post-meta">
          <img src={getAvatarUrl(post.author?.avatar)} alt="" className="avatar-xs" />
          <Link to={`/community/${post.community?._id}`} className="post-community">r/{post.community?.name}</Link>
          <span>Posted by <Link to={`/user/${post.author?.username}`}>u/{post.author?.username}</Link></span>
          <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
        </p>

        {editing ? (
          <PostEditor initial={text} onSave={save} onCancel={() => setEditing(false)} />
        ) : (
          <>
            <Link to={postUrl}><h3 className="post-title">{text.title}</h3></Link>
            {text.content && <p className={preview ? 'post-text post-text-preview' : 'post-text'}>{text.content}</p>}
            {preview && text.content.length > PREVIEW_LENGTH && <Link to={postUrl} className="read-more">Read more</Link>}
            <PostMedia media={post.media} />
          </>
        )}

        <div className="post-actions">
          <VoteButtons post={post} />
          <Link to={postUrl} className="action-btn"><CommentIcon /> {commentLabel(post.commentCount)}</Link>
          <button className="action-btn" onClick={summarize} disabled={summarizing}>
            <SparkIcon /> {summarizing ? 'Summarizing...' : 'Summarize'}
          </button>
          {isAuthor && !editing && <button className="action-btn" onClick={() => setEditing(true)}>Edit</button>}
          {(isAuthor || isModerator) && (
            <button className="action-btn action-danger" onClick={remove}>{isAuthor ? 'Delete' : 'Remove'}</button>
          )}
        </div>

        {error && <p className="error-message">{error}</p>}
        {summary && (
          <div className="ai-summary">
            <strong>AI summary</strong>
            <p>{summary}</p>
          </div>
        )}
      </div>
    </article>
  );
}

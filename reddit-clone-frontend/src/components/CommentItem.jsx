import { useContext, useState } from 'react';
import { AuthContext } from '../context/auth-context';
import { api, bearer, messageFrom } from '../api/client';
import { getAvatarUrl } from '../utils/avatar';
import { sameId } from '../utils/membership';
import { timeAgo } from '../utils/time';

export default function CommentItem({ comment, canReply, moderatorId, onReplySubmit, onChanged }) {
  const { user, token } = useContext(AuthContext);
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(comment.text);
  const [error, setError] = useState('');
  const isAuthor = sameId(comment.author, user);
  const isModerator = sameId(moderatorId, user);

  const attempt = async (action, fallback) => {
    setError('');
    try {
      await action();
      onChanged();
    } catch (err) {
      setError(messageFrom(err, fallback));
    }
  };

  const startEditing = () => {
    setEditText(comment.text);
    setEditing(true);
  };

  const saveEdit = () => attempt(async () => {
    await api.put(`/api/comments/${comment._id}`, { text: editText }, { headers: bearer(token) });
    setEditing(false);
  }, 'Could not edit the comment');

  const deleteComment = () => {
    const question = isAuthor ? 'Delete this comment?' : 'Remove this comment and all its replies?';
    if (!window.confirm(question)) return;
    attempt(() => api.delete(`/api/comments/${comment._id}`, { headers: bearer(token) }), 'Could not delete the comment');
  };

  const submitReply = async (event) => {
    event.preventDefault();
    if (!(await onReplySubmit(replyText, comment._id))) return;
    setReplyText('');
    setReplying(false);
  };

  return (
    <div className="comment">
      <p className="comment-meta">
        <img src={getAvatarUrl(comment.author?.avatar)} className="avatar-xs" alt="" />
        <strong>{comment.deleted ? '[deleted]' : `u/${comment.author?.username}`}</strong>
        <time dateTime={comment.createdAt}>{timeAgo(comment.createdAt)}</time>
      </p>

      <div className="comment-body">
        {editing ? (
          <div className="stack-form">
            <textarea value={editText} onChange={(event) => setEditText(event.target.value)} rows={3} />
            <div className="button-row">
              <button className="btn-primary btn-small" onClick={saveEdit}>Save</button>
              <button className="btn-secondary btn-small" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <p className="comment-text">{comment.text}</p>
        )}

        <div className="comment-actions">
          {canReply && !comment.deleted && (
            <button className="action-btn" onClick={() => setReplying(!replying)}>Reply</button>
          )}
          {isAuthor && !editing && <button className="action-btn" onClick={startEditing}>Edit</button>}
          {(isAuthor || isModerator) && (
            <button className="action-btn action-danger" onClick={deleteComment}>{isAuthor ? 'Delete' : 'Remove'}</button>
          )}
        </div>
        {error && <p className="error-message">{error}</p>}

        {replying && (
          <form onSubmit={submitReply} className="stack-form">
            <textarea
              value={replyText}
              onChange={(event) => setReplyText(event.target.value)}
              placeholder="What are your thoughts?"
              rows={3}
              required
            />
            <div className="button-row">
              <button type="submit" className="btn-primary btn-small">Reply</button>
              <button type="button" className="btn-secondary btn-small" onClick={() => setReplying(false)}>Cancel</button>
            </div>
          </form>
        )}

        {comment.children.length > 0 && (
          <div className="comment-children">
            {comment.children.map((child) => (
              <CommentItem
                key={child._id}
                comment={child}
                canReply={canReply}
                moderatorId={moderatorId}
                onReplySubmit={onReplySubmit}
                onChanged={onChanged}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

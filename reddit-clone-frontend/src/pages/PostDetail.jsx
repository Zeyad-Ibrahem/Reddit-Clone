import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { CommunitiesContext } from '../context/communities-context';
import { api, bearer, messageFrom } from '../api/client';
import { setMembership } from '../api/communities';
import { useResource } from '../hooks/useResource';
import { isMemberOf, sameId } from '../utils/membership';
import PostCard from '../components/PostCard';
import CommentItem from '../components/CommentItem';

async function fetchComments(postId) {
  const response = await api.get(`/api/comments/post/${postId}`);
  return response.data;
}

function buildCommentTree(comments) {
  const byId = new Map(comments.map((comment) => [comment._id, { ...comment, children: [] }]));
  const roots = [];
  byId.forEach((comment) => {
    const parent = byId.get(comment.parentComment);
    (parent ? parent.children : roots).push(comment);
  });
  return roots;
}

export default function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useContext(AuthContext);
  const { reloadCommunities } = useContext(CommunitiesContext);
  const { data: post, error: loadError, setData: setPost } = useResource(`/api/posts/${id}`, token, 'Post not found');
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [error, setError] = useState('');

  const loadComments = useCallback(async () => {
    setComments(await fetchComments(id));
  }, [id]);

  useEffect(() => {
    let active = true;
    fetchComments(id)
      .then((loaded) => active && setComments(loaded))
      .catch((err) => active && setError(messageFrom(err, 'Could not load comments')));
    return () => { active = false; };
  }, [id]);

  if (loadError) return <div className="card empty-state">{loadError}</div>;
  if (!post) return <p className="loading">Loading post...</p>;

  const isMember = isMemberOf(post.community?.members, user);
  const isModerator = sameId(post.community?.creator, user);

  const toggleMembership = async () => {
    setError('');
    try {
      const data = await setMembership(post.community._id, !isMember, token);
      setPost((current) => ({ ...current, community: { ...current.community, members: data.community.members } }));
      reloadCommunities();
    } catch (err) {
      setError(messageFrom(err, 'Could not update your membership'));
    }
  };

  const submitComment = async (text, parentCommentId = null) => {
    if (!text.trim()) return false;
    setError('');
    try {
      await api.post(`/api/comments/post/${id}`, { text, parentCommentId }, { headers: bearer(token) });
      await loadComments();
      return true;
    } catch (err) {
      setError(messageFrom(err, 'Could not post the comment'));
      return false;
    }
  };

  const submitTopLevel = async (event) => {
    event.preventDefault();
    if (await submitComment(newComment)) setNewComment('');
  };

  return (
    <div className="post-detail">
      <div className="card community-strip">
        <Link to={`/community/${post.community?._id}`}>r/{post.community?.name}</Link>
        {user && !isModerator && (
          <button onClick={toggleMembership} className={isMember ? 'btn-secondary' : 'btn-primary'}>
            {isMember ? 'Joined' : 'Join'}
          </button>
        )}
      </div>

      <PostCard post={post} onDeleted={() => navigate(`/community/${post.community?._id}`)} />

      <section className="card comment-section">
        {error && <p className="error-message">{error}</p>}
        {!user && <p className="muted"><Link to="/login">Log in</Link> or <Link to="/register">sign up</Link> to leave a comment.</p>}
        {user && !isMember && <p className="notice">Join r/{post.community?.name} to comment.</p>}
        {user && isMember && (
          <form onSubmit={submitTopLevel} className="stack-form">
            <textarea
              placeholder="What are your thoughts?"
              value={newComment}
              onChange={(event) => setNewComment(event.target.value)}
              rows={4}
            />
            <div className="button-row button-row-end">
              <button type="submit" className="btn-primary">Comment</button>
            </div>
          </form>
        )}

        <div className="comment-list">
          {buildCommentTree(comments).map((comment) => (
            <CommentItem
              key={comment._id}
              comment={comment}
              canReply={isMember}
              moderatorId={post.community?.creator}
              onReplySubmit={submitComment}
              onChanged={loadComments}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

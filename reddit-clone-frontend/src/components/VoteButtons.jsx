import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { api, bearer } from '../api/client';
import { UpvoteIcon, DownvoteIcon } from './Icons';

function voteOf(post) {
  return { score: post.score ?? 0, myVote: post.myVote ?? 0 };
}

export default function VoteButtons({ post }) {
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();
  const [vote, setVote] = useState(() => voteOf(post));
  const [shownPost, setShownPost] = useState(post);
  const [voting, setVoting] = useState(false);
  const [failed, setFailed] = useState(false);

  if (shownPost !== post) {
    setShownPost(post);
    setVote(voteOf(post));
  }

  const castVote = async (value) => {
    if (!token) return navigate('/login');
    setVoting(true);
    try {
      const { data } = await api.post(
        `/api/posts/${post._id}/vote`,
        { value: vote.myVote === value ? 0 : value },
        { headers: bearer(token) }
      );
      setVote({ score: data.score, myVote: data.myVote });
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setVoting(false);
    }
  };

  return (
    <div className="vote-column">
      <button
        className={`vote-btn ${vote.myVote === 1 ? 'upvoted' : ''}`}
        aria-label="Upvote"
        aria-pressed={vote.myVote === 1}
        disabled={voting}
        onClick={() => castVote(1)}
      >
        <UpvoteIcon />
      </button>
      <span className={`vote-score ${vote.myVote === 1 ? 'upvoted' : ''} ${vote.myVote === -1 ? 'downvoted' : ''}`}>
        {vote.score}
      </span>
      <button
        className={`vote-btn ${vote.myVote === -1 ? 'downvoted' : ''}`}
        aria-label="Downvote"
        aria-pressed={vote.myVote === -1}
        disabled={voting}
        onClick={() => castVote(-1)}
      >
        <DownvoteIcon />
      </button>
      {failed && <span className="vote-error" role="alert">Vote failed</span>}
    </div>
  );
}

import { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthContext } from '../context/auth-context';
import { api, bearer, messageFrom } from '../api/client';
import { connectSocket } from '../api/socket';
import { getAvatarUrl } from '../utils/avatar';
import { sameId } from '../utils/membership';

function appendOnce(messages, message) {
  return messages.some((existing) => existing._id === message._id) ? messages : [...messages, message];
}

function belongsToConversation(message, firstUserId, secondUserId) {
  const people = [String(message.sender), String(message.receiver)];
  return people.includes(String(firstUserId)) && people.includes(String(secondUserId));
}

export default function Chat() {
  const { username } = useParams();
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();
  const [chatUser, setChatUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadConversation = async () => {
      const { data: otherUser } = await api.get(`/api/users/${username}`);
      const history = await api.get(`/api/chat/${otherUser._id}`, { headers: bearer(token) });
      if (!active) return;
      setChatUser(otherUser);
      setMessages(history.data);
    };
    loadConversation().catch((err) => active && setError(messageFrom(err, 'Could not open this chat')));
    return () => { active = false; };
  }, [username, token]);

  useEffect(() => {
    if (!chatUser) return;
    const socket = connectSocket(token);
    socketRef.current = socket;
    socket.on('connect', () => setError(''));
    socket.on('connect_error', () => setError('Chat is offline. Please log in again.'));
    socket.on('receive_message', (message) => {
      if (belongsToConversation(message, user._id, chatUser._id)) {
        setMessages((current) => appendOnce(current, message));
      }
    });
    return () => socket.disconnect();
  }, [user, token, chatUser]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (event) => {
    event.preventDefault();
    if (!draft.trim() || !chatUser) return;
    socketRef.current.emit('send_message', { receiverId: chatUser._id, text: draft }, (result) => {
      if (result.error) return setError(result.error);
      setError('');
      setDraft('');
    });
  };

  if (!chatUser) return error ? <div className="card empty-state">{error}</div> : <p className="loading">Loading chat...</p>;

  return (
    <div className="card chat">
      <div className="chat-header">
        <button onClick={() => navigate(-1)} className="btn-secondary btn-small">Back</button>
        <img src={getAvatarUrl(chatUser.avatar)} alt="" className="avatar-sm" />
        <h3>u/{chatUser.username}</h3>
      </div>

      <div className="chat-window">
        {messages.length === 0 && <p className="muted chat-empty">Say hi to {chatUser.username}!</p>}
        {messages.map((message) => {
          const isMine = sameId(message.sender, user);
          return (
            <div key={message._id} className={`message-row ${isMine ? 'message-mine' : ''}`}>
              <div className="message-bubble">{message.text}</div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {error && <p className="error-message">{error}</p>}

      <form onSubmit={sendMessage} className="chat-input">
        <input
          placeholder="Message..."
          value={draft}
          maxLength={2000}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className="btn-primary">Send</button>
      </form>
    </div>
  );
}

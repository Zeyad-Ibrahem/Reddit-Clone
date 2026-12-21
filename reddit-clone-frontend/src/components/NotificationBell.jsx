import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { connectSocket } from '../api/socket';
import { useClickOutside } from '../hooks/useClickOutside';
import { BellIcon } from './Icons';

export default function NotificationBell({ token }) {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const currentPath = useRef(location.pathname);
  const bellRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(bellRef, close);

  useEffect(() => {
    currentPath.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    const socket = connectSocket(token);
    socket.on('new_message_notification', (notification) => {
      if (currentPath.current === `/chat/${notification.senderUsername}`) return;
      setNotifications((current) => [{ ...notification, id: crypto.randomUUID() }, ...current]);
    });
    return () => socket.disconnect();
  }, [token]);

  const dismiss = (id) => {
    setNotifications((current) => current.filter((notification) => notification.id !== id));
    setOpen(false);
  };

  return (
    <div className="bell" ref={bellRef}>
      <button className="icon-btn" aria-label="Notifications" onClick={() => setOpen(!open)}>
        <BellIcon />
        {notifications.length > 0 && <span className="bell-badge">{notifications.length}</span>}
      </button>

      {open && (
        <div className="dropdown dropdown-right">
          <div className="dropdown-section">
            <h4 className="dropdown-heading">
              Notifications
              {notifications.length > 0 && <button className="link-btn" onClick={() => setNotifications([])}>Clear all</button>}
            </h4>
            {notifications.length === 0 && <p className="dropdown-empty">No new messages</p>}
            {notifications.map((notification) => (
              <Link
                key={notification.id}
                to={`/chat/${notification.senderUsername}`}
                className="dropdown-item dropdown-item-stacked"
                onClick={() => dismiss(notification.id)}
              >
                <strong>u/{notification.senderUsername} sent you a message</strong>
                <span className="dropdown-preview">{notification.text}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

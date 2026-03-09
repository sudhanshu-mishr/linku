import { NavLink } from 'react-router-dom';
import { Home, MessageCircle, User, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui';
import './layout.css';

export default function AppLayout({ children }) {
  const { user } = useAuth();

  return (
    <div className="app-layout">
      <div className="app-content">{children}</div>
      <nav className="bottom-nav">
        <NavLink to="/discover" className="nav-item">
          {({ isActive }) => (
            <>
              <div className={`nav-item__icon${isActive ? ' active' : ''}`}>
                <Home size={22} />
              </div>
              <span>Discover</span>
            </>
          )}
        </NavLink>

        <NavLink to="/linku" className="nav-item nav-item--linku">
          {({ isActive }) => (
            <>
              <div className={`nav-item__icon nav-item__icon--linku${isActive ? ' active' : ''}`}>
                <Sparkles size={22} />
              </div>
              <span>LinkU</span>
            </>
          )}
        </NavLink>

        <NavLink to="/messages" className="nav-item">
          {({ isActive }) => (
            <>
              <div className={`nav-item__icon${isActive ? ' active' : ''}`}>
                <MessageCircle size={22} />
              </div>
              <span>Messages</span>
            </>
          )}
        </NavLink>

        <NavLink to="/profile/me" className="nav-item">
          {({ isActive }) => (
            <>
              <div className={`nav-item__icon${isActive ? ' active' : ''}`}>
                {user ? (
                  <Avatar src={user.avatar_url} name={user.name} size={26} />
                ) : (
                  <User size={22} />
                )}
              </div>
              <span>Profile</span>
            </>
          )}
        </NavLink>
      </nav>
    </div>
  );
}

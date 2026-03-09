import { NavLink, useNavigate } from 'react-router-dom';
import { Home, MessageCircle, User, Search, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui';
import './layout.css';

export default function AppLayout({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();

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
        <NavLink to="/search" className="nav-item">
          {({ isActive }) => (
            <>
              <div className={`nav-item__icon${isActive ? ' active' : ''}`}>
                <Search size={22} />
              </div>
              <span>Search</span>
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

import { Link, NavLink } from 'react-router-dom';
import { appConfig } from '../../config/app.config.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Navbar() {
  const { user, signOut } = useAuth();

  return (
    <header className="navbar">
      <Link to="/" className="navbar-brand">{appConfig.name}</Link>

      <nav className="navbar-links">
        {user ? (
          <>
            <NavLink to="/discover">Discover</NavLink>
            <NavLink to="/bills/new">Post a bill</NavLink>
            <NavLink to="/bills/mine">My bills</NavLink>
            <NavLink to="/profile">Profile</NavLink>
            <button type="button" onClick={signOut}>Sign out</button>
          </>
        ) : (
          <NavLink to="/login">Sign in</NavLink>
        )}
      </nav>
    </header>
  );
}

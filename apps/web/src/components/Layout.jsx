import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const links = [
  ['/', 'Home'],
  ['/games', 'Games'],
  ['/news', 'News'],
  ['/events', 'Events'],
  ['/join', 'Join Us'],
  ['/contact', 'Contact'],
];

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <>
      <header>
        <Link to="/" className="brand">
          <h1>EVOD GAMING</h1>
        </Link>
        <p>Connect. Compete. Conquer.</p>
        <nav aria-label="Main Navigation">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
              {label}
            </NavLink>
          ))}
          {user && <NavLink to="/account" className={({ isActive }) => (isActive ? 'active' : '')}>Account</NavLink>}
          {isAdmin && <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>Admin</NavLink>}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          {user ? (
            <button type="button" className="ghost-btn" onClick={logout}>Sign out</button>
          ) : (
            <Link to="/login" className="ghost-btn">Log in</Link>
          )}
        </div>
      </header>

      <main><Outlet /></main>

      <footer>
        <p>&copy; 2026 EVOD Gaming. All rights reserved.</p>
        <p className="footer-note">React &middot; Express &middot; Prisma &middot; PostgreSQL</p>
      </footer>
    </>
  );
}

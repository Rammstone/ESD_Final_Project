import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="shell">
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">A</span>
          <span>Academic ERP <span className="brand-sub">Alumni</span></span>
        </Link>
        <div className="topbar-user">
          <span className="who">
            <span className="who-name">{user.name}</span>
            <span className="who-role">{user.role === 'ADMIN' ? 'Outreach admin' : 'Alumnus'}</span>
          </span>
          <button type="button" className="btn btn-sm" onClick={() => logout()}>Sign out</button>
        </div>
      </header>
      <main id="main" className="page">
        <Outlet />
      </main>
    </div>
  );
}

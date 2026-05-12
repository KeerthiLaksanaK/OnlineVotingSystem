import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

const navStyle = ({ isActive }: { isActive: boolean }) => ({
  color: isActive ? '#2d2d3a' : 'var(--muted)',
  fontWeight: isActive ? 600 : 500,
});

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          borderBottom: '1px solid var(--border)',
          background: 'rgba(255,255,255,0.6)',
          backdropFilter: 'blur(10px)',          padding: '0.85rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1.5rem',
          flexWrap: 'wrap',
        }}
      >
        <Link to="/" style={{ fontWeight: 700, color: '#7c5cbf', fontSize: '1.05rem' }}>
          SecureVote
        </Link>
        <nav style={{ display: 'flex', gap: '1.25rem', flex: 1 }}>
          {user?.role !== 'admin' && (
            <NavLink to="/vote" style={navStyle}>Vote</NavLink>
          )}
          <NavLink to="/results" style={navStyle}>Results</NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" style={navStyle}>Admin</NavLink>
          )}
        </nav>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
              {user.name} ({user.role})
            </span>
            <button type="button" className="btn btn-ghost" onClick={() => logout()}>
              Log out
            </button>
          </div>
        )}
      </header>
      <main style={{ flex: 1, padding: '1.5rem', maxWidth: 1100, margin: '0 auto', width: '100%' }}>
        <Outlet />
      </main>
    </div>
  );
}

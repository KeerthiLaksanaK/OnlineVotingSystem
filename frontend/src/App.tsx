import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from '@/components/Layout';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import Vote from '@/pages/Vote';
import Results from '@/pages/Results';
import Admin from '@/pages/Admin';
import { useAuth } from '@/context/AuthContext';

function Private({ children }: { children: React.ReactElement }) {
  const { user, loading } = useAuth();
  if (loading) return <p style={{ padding: 24, color: 'var(--muted)' }}>Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function VoterOnly({ children }: { children: React.ReactElement }) {
  const { user } = useAuth();
  return user?.role === 'admin' ? <Navigate to="/admin" replace /> : children;
}

function DefaultRedirect() {
  const { user } = useAuth();
  return <Navigate to={user?.role === 'admin' ? '/admin' : '/vote'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/"
        element={
          <Private>
            <Layout />
          </Private>
        }
      >
        <Route index element={<DefaultRedirect />} />
        <Route path="vote" element={<VoterOnly><Vote /></VoterOnly>} />
        <Route path="results" element={<Results />} />
        <Route path="admin" element={<Admin />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

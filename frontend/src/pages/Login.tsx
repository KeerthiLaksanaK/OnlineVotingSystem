import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [voterId, setVoterId] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await login(voterId, password);
      navigate('/vote');
    } catch (ex: unknown) {
      const msg =
        ex && typeof ex === 'object' && 'response' in ex
          ? String((ex as { response?: { data?: { message?: string } } }).response?.data?.message)
          : 'Login failed';
      setErr(msg || 'Login failed');
    }
  };

  return (
    <div className="card" style={{ maxWidth: 420, margin: '2rem auto' }}>
      <h1 style={{ marginTop: 0 }}>Sign in</h1>
      <form onSubmit={submit}>
        <div style={{ marginBottom: 12 }}>
          <label className="label" htmlFor="vid">
            Voter ID
          </label>
          <input
            id="vid"
            className="input"
            value={voterId}
            onChange={(e) => setVoterId(e.target.value)}
            autoComplete="username"
            required
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label className="label" htmlFor="pw">
            Password
          </label>
          <input
            id="pw"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>
        {err && <p className="err">{err}</p>}
        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
          Log in
        </button>
      </form>
      <p style={{ marginTop: 16, color: 'var(--muted)', fontSize: '0.9rem' }}>
        No account? <Link to="/register">Register</Link>
      </p>
    </div>
  );
}

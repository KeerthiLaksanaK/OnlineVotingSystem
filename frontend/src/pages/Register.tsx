import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [voterId, setVoterId] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await register(name, voterId, password);
      navigate('/login');
    } catch (ex: unknown) {
      const msg =
        ex && typeof ex === 'object' && 'response' in ex
          ? String((ex as { response?: { data?: { message?: string } } }).response?.data?.message)
          : 'Registration failed';
      setErr(msg || 'Registration failed');
    }
  };

  return (
    <div className="card" style={{ maxWidth: 420, margin: '2rem auto' }}>
      <h1 style={{ marginTop: 0 }}>Register</h1>
      <form onSubmit={submit}>
        <div style={{ marginBottom: 12 }}>
          <label className="label" htmlFor="name">
            Full name
          </label>
          <input
            id="name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label className="label" htmlFor="vid">
            Voter ID (unique)
          </label>
          <input
            id="vid"
            className="input"
            value={voterId}
            onChange={(e) => setVoterId(e.target.value)}
            autoComplete="username"
            required
            minLength={4}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label className="label" htmlFor="pw">
            Password (min 8)
          </label>
          <input
            id="pw"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
        </div>
        {err && <p className="err">{err}</p>}
        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
          Create account
        </button>
      </form>
      <p style={{ marginTop: 16, color: 'var(--muted)', fontSize: '0.9rem' }}>
        <Link to="/login">Back to login</Link>
      </p>
    </div>
  );
}

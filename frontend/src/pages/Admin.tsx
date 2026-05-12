import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useResultsSocket } from '@/hooks/useResultsSocket';

type Election = {
  _id: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

type ResultRow = { id: string; name: string; voteCount: number; percent: number };
type ResultsPayload = {
  election: { id: string; title: string; isActive: boolean };
  totalVotes: number;
  results: ResultRow[];
};

const COLORS = ['#5b8def', '#7fd962', '#c792ea', '#ffcb6b', '#f07178', '#89ddff'];

export default function Admin() {
  const { user, loading } = useAuth();
  const [elections, setElections] = useState<Election[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [electionForCand, setElectionForCand] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [dashElectionId, setDashElectionId] = useState('');
  const [dashData, setDashData] = useState<ResultsPayload | null>(null);
  const [dashCandidateCount, setDashCandidateCount] = useState(0);

  const reload = async () => {
    const { data } = await api.get<Election[]>('/elections');
    setElections(data);
    if (data.length && !electionForCand) setElectionForCand(data[0]._id);
    if (data.length && !dashElectionId) setDashElectionId(data[0]._id);
  };

  const fetchDash = useCallback(async () => {
    if (!dashElectionId) return;
    const [{ data: d }, { data: cands }] = await Promise.all([
      api.get<ResultsPayload>(`/results/${dashElectionId}`),
      api.get<{ _id: string }[]>(`/candidates/election/${dashElectionId}`),
    ]);
    setDashData(d);
    setDashCandidateCount(cands.length);
  }, [dashElectionId]);

  useResultsSocket(dashElectionId || null, fetchDash);

  useEffect(() => {
    if (!dashElectionId) return;
    setDashData(null);
    setDashCandidateCount(0);
    fetchDash().catch(() => {});
  }, [dashElectionId, fetchDash]);

  useEffect(() => {
    if (user?.role !== 'admin' || loading) return;
    reload().catch(() => setErr('Failed to load elections'));
  }, [user, loading]);

  if (!user && !loading) {
    return (
      <div className="card">
        <p>
          <Link to="/login">Sign in</Link> as admin.
        </p>
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <div className="card">
        <p>Admin access only.</p>
      </div>
    );
  }

  const createElection = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.post('/elections', {
        title,
        description,
        startDate: new Date(start).toISOString(),
        endDate: new Date(end).toISOString(),
        isActive: true,
      });
      setMsg('Election created.');
      setTitle('');
      setDescription('');
      await reload();
    } catch (ex: unknown) {
      const m =
        ex && typeof ex === 'object' && 'response' in ex
          ? String((ex as { response?: { data?: { message?: string } } }).response?.data?.message)
          : 'Error';
      setErr(m);
    }
  };

  const addCandidate = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.post('/candidates', { name: candidateName, electionId: electionForCand });
      setMsg('Candidate added.');
      setCandidateName('');
    } catch (ex: unknown) {
      const m =
        ex && typeof ex === 'object' && 'response' in ex
          ? String((ex as { response?: { data?: { message?: string } } }).response?.data?.message)
          : 'Error';
      setErr(m);
    }
  };

  const toggle = async (id: string, isActive: boolean) => {
    setErr('');
    try {
      await api.patch(`/elections/${id}`, { isActive: !isActive });
      await reload();
    } catch (ex: unknown) {
      const m =
        ex && typeof ex === 'object' && 'response' in ex
          ? String((ex as { response?: { data?: { message?: string } } }).response?.data?.message)
          : 'Error';
      setErr(m);
    }
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Admin</h1>
      <p style={{ color: 'var(--muted)' }}>
        Create elections and candidates. Deactivate elections to close voting; expired elections are
        auto-deactivated by the server.
      </p>

      <div className="card" style={{ marginTop: 20 }}>
        <h2 style={{ marginTop: 0 }}>New election</h2>
        <form onSubmit={createElection}>
          <div style={{ marginBottom: 12 }}>
            <label className="label">Title</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label className="label">Description</label>
            <textarea
              className="input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <label className="label">Start</label>
              <input
                type="datetime-local"
                className="input"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                required
              />
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <label className="label">End</label>
              <input
                type="datetime-local"
                className="input"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }}>
            Create
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h2 style={{ marginTop: 0 }}>Add candidate</h2>
        <form onSubmit={addCandidate}>
          <div style={{ marginBottom: 12 }}>
            <label className="label">Election</label>
            <select
              className="input"
              value={electionForCand}
              onChange={(e) => setElectionForCand(e.target.value)}
            >
              {elections.map((el) => (
                <option key={el._id} value={el._id}>
                  {el.title}
                </option>
              ))}
            </select>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label className="label">Candidate name</label>
            <input
              className="input"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Add candidate
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h2 style={{ marginTop: 0 }}>Elections</h2>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {elections.map((el) => (
            <li
              key={el._id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 0',
                borderBottom: '1px solid var(--border)',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <strong>{el.title}</strong>
                <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
                  {el.isActive ? 'Active' : 'Inactive'} · {new Date(el.startDate).toLocaleString()} –{' '}
                  {new Date(el.endDate).toLocaleString()}
                </div>
              </div>
              <button type="button" className="btn btn-ghost" onClick={() => toggle(el._id, el.isActive)}>
                {el.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h2 style={{ marginTop: 0 }}>Results dashboard</h2>
        <div style={{ marginBottom: 16 }}>
          <label className="label">Election</label>
          <select
            className="input"
            value={dashElectionId}
            onChange={(e) => setDashElectionId(e.target.value)}
            style={{ maxWidth: 480 }}
          >
            {elections.map((el) => (
              <option key={el._id} value={el._id}>{el.title}</option>
            ))}
          </select>
        </div>

        {dashData && (
          <>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 20 }}>
              <div style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '16px 24px',
                minWidth: 140,
              }}>
                <div style={{ color: 'var(--muted)', fontSize: '0.8rem', marginBottom: 4 }}>Total Votes</div>
                <div style={{ fontSize: '2rem', fontWeight: 700 }}>{dashData.totalVotes}</div>
              </div>
              <div style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '16px 24px',
                minWidth: 140,
              }}>
                <div style={{ color: 'var(--muted)', fontSize: '0.8rem', marginBottom: 4 }}>Candidates</div>
                <div style={{ fontSize: '2rem', fontWeight: 700 }}>{dashCandidateCount}</div>
              </div>
              <div style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '16px 24px',
                minWidth: 140,
              }}>
                <div style={{ color: 'var(--muted)', fontSize: '0.8rem', marginBottom: 4 }}>Status</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: dashData.election.isActive ? '#7fd962' : '#f07178' }}>
                  {dashData.election.isActive ? 'Active' : 'Closed'}
                </div>
              </div>
              {dashData.totalVotes > 0 && (
                <div style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '16px 24px',
                  minWidth: 140,
                }}>
                  <div style={{ color: 'var(--muted)', fontSize: '0.8rem', marginBottom: 4 }}>Leading</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700 }}>
                    {dashData.results[0]?.name}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashData.results.map((r) => ({ name: r.name, votes: r.voteCount }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d3142" />
                    <XAxis dataKey="name" tick={{ fill: '#8b909e', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#8b909e', fontSize: 12 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: '#fff', border: '1px solid var(--border)' }} labelStyle={{ color: '#2d2d3a' }} />
                    <Bar dataKey="votes" radius={[6, 6, 0, 0]} name="Votes">
                      {dashData.results.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dashData.results.map((r) => ({ name: r.name, votes: r.voteCount }))}
                      dataKey="votes"
                      nameKey="name"
                      cx="50%" cy="50%"
                      outerRadius={90}
                      label={({ name, percent }) => `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`}
                    >
                      {dashData.results.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#fff', border: '1px solid var(--border)' }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 20, fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted)' }}>
                  <th style={{ textAlign: 'left', padding: '8px 0' }}>Candidate</th>
                  <th style={{ textAlign: 'right', padding: '8px 0' }}>Votes</th>
                  <th style={{ textAlign: 'right', padding: '8px 0' }}>%</th>
                </tr>
              </thead>
              <tbody>
                {dashData.results.map((r, i) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '8px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[i % COLORS.length], display: 'inline-block' }} />
                      {r.name}
                    </td>
                    <td style={{ textAlign: 'right', padding: '8px 0', fontWeight: 600 }}>{r.voteCount}</td>
                    <td style={{ textAlign: 'right', padding: '8px 0', color: 'var(--muted)' }}>{(r.percent * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {!dashData && dashElectionId && (
          <p style={{ color: 'var(--muted)' }}>No votes cast yet.</p>
        )}
      </div>

      {msg && <p style={{ color: 'var(--success)', marginTop: 16 }}>{msg}</p>}
      {err && <p className="err" style={{ marginTop: 16 }}>{err}</p>}
    </div>
  );
}

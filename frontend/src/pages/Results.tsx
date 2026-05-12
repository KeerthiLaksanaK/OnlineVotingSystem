import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useResultsSocket } from '@/hooks/useResultsSocket';

type ResultRow = { id: string; name: string; voteCount: number; percent: number };

type ResultsPayload = {
  election: { id: string; title: string; isActive: boolean };
  totalVotes: number;
  results: ResultRow[];
};

const COLORS = ['#5b8def', '#7fd962', '#c792ea', '#ffcb6b', '#f07178', '#89ddff'];

export default function Results() {
  const { user, loading } = useAuth();
  const [elections, setElections] = useState<{ _id: string; title: string }[]>([]);
  const [electionId, setElectionId] = useState('');
  const [data, setData] = useState<ResultsPayload | null>(null);
  const [err, setErr] = useState('');

  const fetchResults = useCallback(async () => {
    if (!electionId) return;
    const { data: d } = await api.get<ResultsPayload>(`/results/${electionId}`);
    setData(d);
  }, [electionId]);

  useResultsSocket(electionId || null, fetchResults);

  useEffect(() => {
    if (!user || loading) return;
    api
      .get<{ _id: string; title: string }[]>('/elections')
      .then(({ data: list }) => {
        setElections(list);
        setElectionId((prev) => prev || list[0]?._id || '');
      })
      .catch(() => setErr('Could not load elections'));
  }, [user, loading]);

  useEffect(() => {
    if (!electionId) return;
    fetchResults().catch(() => setErr('Could not load results'));
  }, [electionId, fetchResults]);

  if (!user && !loading) {
    return (
      <div className="card">
        <p>
          <Link to="/login">Sign in</Link> to view live results.
        </p>
      </div>
    );
  }

  const chartData =
    data?.results.map((r) => ({
      name: r.name,
      votes: r.voteCount,
      percent: r.percent,
    })) ?? [];

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Live results</h1>
      <p style={{ color: 'var(--muted)' }}>
        Charts update over WebSockets when votes are cast. Totals are aggregates only —
        no voter identity in ballots.
      </p>

      <div className="card" style={{ marginTop: 20 }}>
        <label className="label" htmlFor="rel">
          Election
        </label>
        <select
          id="rel"
          className="input"
          value={electionId}
          onChange={(e) => setElectionId(e.target.value)}
          style={{ maxWidth: 480, marginBottom: 20 }}
        >
          {elections.map((e) => (
            <option key={e._id} value={e._id}>
              {e.title}
            </option>
          ))}
        </select>

        {data && (
          <>
            <h2 style={{ marginTop: 0 }}>{data.election.title}</h2>
            <p style={{ color: 'var(--muted)' }}>
              Total votes: <strong>{data.totalVotes}</strong>
            </p>

            <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
              <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d3142" />
                    <XAxis dataKey="name" tick={{ fill: '#8b909e', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#8b909e', fontSize: 12 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ background: '#fff', border: '1px solid var(--border)' }}
                      labelStyle={{ color: '#2d2d3a' }}
                    />
                    <Bar dataKey="votes" fill="#7c5cbf" radius={[6, 6, 0, 0]} name="Votes" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="votes"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={({ name, percent }) =>
                        `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`
                      }
                    >
                      {chartData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: '#fff', border: '1px solid var(--border)' }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
        {err && <p className="err">{err}</p>}
      </div>
    </div>
  );
}

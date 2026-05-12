import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';

type Election = {
  _id: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

type Candidate = {
  _id: string;
  name: string;
  electionId: string;
};

export default function Vote() {
  const { user, loading, refreshUser } = useAuth();
  const [elections, setElections] = useState<Election[]>([]);
  const [electionId, setElectionId] = useState('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [voteToken, setVoteToken] = useState<string | null>(null);
  const [selected, setSelected] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadElections = useCallback(async () => {
    const { data } = await api.get<Election[]>('/elections');
    setElections(data);
    setElectionId((prev) => prev || (data[0]?._id ?? ''));
  }, []);

  useEffect(() => {
    if (!user || loading) return;
    loadElections().catch(() => setErr('Could not load elections'));
  }, [user, loading, loadElections]);

  useEffect(() => {
    if (!electionId || !user) return;
    setCandidates([]);
    setVoteToken(null);
    setSelected('');
    api
      .get<Candidate[]>(`/candidates/election/${electionId}`)
      .then(({ data }) => setCandidates(data))
      .catch(() => setErr('Could not load candidates'));
  }, [electionId, user]);

  if (!user && !loading) {
    return (
      <div className="card">
        <p>Please <Link to="/login">sign in</Link> to vote.</p>
      </div>
    );
  }

  const voted = user?.votedElections?.includes(electionId);

  const prepare = async () => {
    setErr('');
    setMsg('');
    try {
      const { data } = await api.post<{ voteIntentToken: string }>('/votes/prepare', {
        electionId,
      });
      setVoteToken(data.voteIntentToken);
      setMsg('Vote session ready. Select a candidate and confirm.');
    } catch (ex: unknown) {
      const m =
        ex && typeof ex === 'object' && 'response' in ex
          ? String((ex as { response?: { data?: { message?: string } } }).response?.data?.message)
          : 'Prepare failed';
      setErr(m);
    }
  };

  const cast = async () => {
    if (!voteToken || !selected) return;
    setErr('');
    setMsg('');
    try {
      await api.post('/votes/cast', {
        electionId,
        candidateId: selected,
        voteIntentToken: voteToken,
      });
      setMsg('Your vote was recorded anonymously. Thank you.');
      setVoteToken(null);
      setSelected('');
      await refreshUser();
    } catch (ex: unknown) {
      const m =
        ex && typeof ex === 'object' && 'response' in ex
          ? String((ex as { response?: { data?: { message?: string } } }).response?.data?.message)
          : 'Could not cast vote';
      setErr(m);
    }
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Cast your vote</h1>
      <p style={{ color: 'var(--muted)', maxWidth: 640 }}>
        Ballots are stored without your voter ID. You receive a one-time server token before
        submitting so only this client session can finalize the vote inside a database transaction.
      </p>

      <div className="card" style={{ marginTop: 20 }}>
        <label className="label" htmlFor="el">
          Election
        </label>
        <select
          id="el"
          className="input"
          value={electionId}
          onChange={(e) => setElectionId(e.target.value)}
          style={{ maxWidth: 480 }}
        >
          {elections.map((e) => (
            <option key={e._id} value={e._id}>
              {e.title} {!e.isActive ? '(inactive)' : ''}
            </option>
          ))}
        </select>

        {voted && (
          <p style={{ color: 'var(--success)', marginTop: 12 }}>
            You have already voted in this election.
          </p>
        )}

        {!voted && (
          <>
            <h3 style={{ marginTop: 24 }}>Candidates</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {candidates.map((c) => (
                <li key={c._id} style={{ marginBottom: 10 }}>
                  <label style={{ display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="cand"
                      checked={selected === c._id}
                      onChange={() => setSelected(c._id)}
                      disabled={!voteToken}
                    />
                    <span>{c.name}</span>
                  </label>
                </li>
              ))}
            </ul>

            <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-ghost" onClick={prepare} disabled={!!voted}>
                {voteToken ? 'Refresh vote session' : 'Prepare secure vote'}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={cast}
                disabled={!voteToken || !selected}
              >
                Submit vote
              </button>
            </div>
          </>
        )}

        {msg && <p style={{ color: 'var(--success)', marginTop: 16 }}>{msg}</p>}
        {err && <p className="err" style={{ marginTop: 16 }}>{err}</p>}
      </div>
    </div>
  );
}

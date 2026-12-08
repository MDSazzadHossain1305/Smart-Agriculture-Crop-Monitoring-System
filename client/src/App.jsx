import React, { useEffect, useState } from 'react';
import { NavLink, Routes, Route, Navigate } from 'react-router-dom';
import { api, getToken, setToken } from './shared/api';
import { Notice } from './shared/ui';

// Every feature file at modules/<member>/<feature>.jsx adds its page to the menu automatically.
const modules = import.meta.glob('./modules/*/*.jsx', { eager: true });
const pages = Object.values(modules)
  .flatMap((m) => m.pages || [])
  .sort((a, b) => a.order - b.order);

function Access({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setErr('');
    if (register && password !== confirm) {
      setErr('Passwords do not match');
      return;
    }
    setBusy(true);
    try {
      const d = await api('/auth/' + (register ? 'register' : 'login'), 'POST', { name, email, password });
      setToken(d.token);
      onLogin(d.user);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="access">
      <section className="hero">
        <span className="brand-mark">K</span>
        <p className="eyebrow">SMART AGRICULTURE • SE331</p>
        <h1>
          Grow smarter.
          <br />
          Harvest better.
        </h1>
        <p>Fields, crops, weather and farm decisions in one connected workspace.</p>
        <div className="hero-lines">
          <span>01 / Know your land</span>
          <span>02 / Monitor crop health</span>
          <span>03 / Track every harvest</span>
        </div>
        <small>Krishi360 · Group 04 · Daffodil International University</small>
      </section>
      <section className="access-form">
        <div className="panel login">
          <p className="eyebrow">WELCOME TO KRISHI360</p>
          <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
          <p className="muted">Use any email address. No email verification required.</p>
          <Notice error={err} />
          <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
            {register && (
              <label>
                Your name
                <input required value={name} onChange={(e) => setName(e.target.value)} />
              </label>
            )}
            <label>
              Email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
              Password
              <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {register && (
              <label>
                Confirm password
                <input type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </label>
            )}
            <button disabled={busy} className="primary full">
              {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <button className="link" onClick={() => { setRegister(!register); setErr(''); }}>
            {register ? 'Already have an account? Sign in' : 'New here? Create an account'}
          </button>
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (getToken())
      api('/auth/me')
        .then(setUser)
        .catch(() => setToken(null))
        .finally(() => setLoading(false));
  }, []);

  if (loading) return <main className="center">Loading Krishi360…</main>;
  if (!user) return <Access onLogin={setUser} />;

  const landing = pages.find((p) => p.path === '/dashboard')?.path || pages[0]?.path || '/missing';

  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <span className="brand-mark">K</span>
          <div>
            <b>Krishi360</b>
            <small>SMART AGRICULTURE</small>
          </div>
        </div>
        <p className="eyebrow nav-label">YOUR WORKSPACE</p>
        <nav>
          {pages.map((p) => (
            <NavLink key={p.path} to={p.path}>
              <span>{p.icon}</span>
              {p.title}
            </NavLink>
          ))}
        </nav>
        <button onClick={() => { setToken(null); setUser(null); }}>Sign out</button>
      </aside>
      <main className="workspace">
        <div className="top">
          <span>
            {user.farmName} · {user.location}
          </span>
          <span>{user.name}</span>
        </div>
        <Routes>
          {pages.map((p) => (
            <Route key={p.path} path={p.path} element={<p.Component user={user} onUser={setUser} />} />
          ))}
          <Route path="/" element={<Navigate to={landing} replace />} />
          <Route path="*" element={pages.length ? <Navigate to={landing} replace /> : <p>No member modules installed.</p>} />
        </Routes>
        <footer>Krishi360 · SE331 Capstone · Group 04</footer>
      </main>
    </div>
  );
}

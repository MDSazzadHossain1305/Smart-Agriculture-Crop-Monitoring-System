import React, { useEffect, useState } from 'react';
import { api, today, money } from './api';

export function useData(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const reload = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api(path));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(path)
      .then((x) => { if (active) setData(x); })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [path]);
  return { data, error, loading, reload };
}

export function Heading({ title, subtitle, children }) {
  return (
    <header className="page-head">
      <div>
        <p className="eyebrow">FARM MANAGEMENT / KRISHI360</p>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
      </div>
      {children}
    </header>
  );
}

export function Notice({ error }) {
  return error ? <p className="error" role="alert">{error}</p> : null;
}

export function Metric({ label, value, detail }) {
  return (
    <div className="panel metric">
      <p className="muted">{label}</p>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}

export function Bars({ title, values, format = (n) => n }) {
  const max = Math.max(1, ...values.map((x) => Math.abs(x.value)));
  return (
    <section className="panel">
      <h2>{title}</h2>
      {values.length ? (
        values.map((x) => (
          <div className="bar-row" key={x.label}>
            <span>{x.label}</span>
            <div className="bar-track"><i style={{ width: `${(Math.abs(x.value) / max) * 100}%` }} /></div>
            <b>{format(x.value)}</b>
          </div>
        ))
      ) : (
        <p className="muted">No records yet.</p>
      )}
    </section>
  );
}

export const group = (rows, label, value) =>
  Object.entries(
    rows.reduce((acc, r) => {
      const k = label(r) || 'Unspecified';
      acc[k] = (acc[k] || 0) + Number(value(r) || 0);
      return acc;
    }, Object.create(null))
  ).map(([label, value]) => ({ label, value }));

export const field = (key, label, type = 'text', extra = {}) => ({ key, label, type, ...extra });
export const selectField = (key, label, options) => field(key, label, 'select', { options });
export const refField = (key, label, path, optional = false) => field(key, label, 'ref', { path, optional });

export function RecordPage({ title, subtitle, path, fields, columns = fields.filter((f) => f.type !== 'image').slice(0, 6), summary, extra }) {
  const { data, error, loading, reload } = useData(path);
  const [refs, setRefs] = useState({});
  const [refsError, setRefsError] = useState('');
  const [draft, setDraft] = useState(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState(null);

  const refPaths = [...new Set(fields.filter((f) => f.type === 'ref').map((f) => f.path))].join(',');
  useEffect(() => {
    let live = true;
    setRefsError('');
    Promise.all(refPaths.split(',').filter(Boolean).map(async (p) => [p, await api(p)]))
      .then((items) => { if (live) setRefs(Object.fromEntries(items)); })
      .catch((e) => { if (live) setRefsError(e.message); });
    return () => { live = false; };
  }, [refPaths]);

  const initial = () =>
    Object.fromEntries(
      fields.map((f) => [f.key, f.default ?? (f.type === 'date' ? today() : f.type === 'number' ? '' : f.type === 'select' ? f.options[0] : '')])
    );
  const start = (row) => {
    setErr('');
    setDraft(row ? { ...initial(), ...row } : initial());
  };
  const valueOf = (row, f) => (f.type === 'ref' ? (refs[f.path] || []).find((x) => x._id === row[f.key])?.name || '—' : row[f.key] ?? '—');
  const rows = (data || []).filter(
    (r) => fields.some((f) => String(valueOf(r, f)).toLowerCase().includes(q.toLowerCase())) && (!filter || fields.some((f) => f.type === 'select' && r[f.key] === filter))
  );
  const opts = [...new Set(fields.filter((f) => f.type === 'select').flatMap((f) => f.options))];

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const body = Object.fromEntries(fields.map((f) => [f.key, f.type === 'number' ? Number(draft[f.key]) : draft[f.key] ?? '']));
      await api(path + (draft._id ? '/' + draft._id : ''), draft._id ? 'PUT' : 'POST', body);
      setDraft(null);
      await reload();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function del() {
    setBusy(true);
    setErr('');
    try {
      await api(path + '/' + remove._id, 'DELETE');
      setRemove(null);
      await reload();
    } catch (e) {
      setErr(e.message);
      setRemove(null);
    } finally {
      setBusy(false);
    }
  }
  function readImage(file, key) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 900000) {
      setErr('Use JPEG, PNG or WebP under 900 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setDraft((d) => (d ? { ...d, [key]: reader.result } : d));
    reader.readAsDataURL(file);
  }

  const control = (f) => {
    const set = (v) => setDraft({ ...draft, [f.key]: v });
    if (f.type === 'select' || f.type === 'ref') {
      const options = f.type === 'ref' ? (refs[f.path] || []).map((x) => ({ value: x._id, label: x.name })) : f.options.map((x) => ({ value: x, label: x }));
      return (
        <select required={!f.optional} value={draft[f.key] || ''} onChange={(e) => set(e.target.value)}>
          {f.type === 'ref' && <option value="">{f.optional ? 'None' : 'Select a record'}</option>}
          {options.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
        </select>
      );
    }
    if (f.type === 'image')
      return (
        <>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => readImage(e.target.files[0], f.key)} />
          {draft[f.key] && (
            <>
              <img className="thumb" src={draft[f.key]} alt="Preview" />
              <button type="button" onClick={() => set('')}>Remove image</button>
            </>
          )}
        </>
      );
    if (f.type === 'textarea') return <textarea required={!f.optional} value={draft[f.key]} onChange={(e) => set(e.target.value)} />;
    return (
      <input required={!f.optional} type={f.type} step={f.type === 'number' ? 'any' : undefined} min={f.min} max={f.max} value={draft[f.key]} onChange={(e) => set(e.target.value)} />
    );
  };

  return (
    <>
      <Heading title={title} subtitle={subtitle}>
        <button className="primary" onClick={() => start(null)}>+ Add record</button>
      </Heading>
      <Notice error={error || refsError || (!draft && err)} />
      {summary?.(data || [], refs)}
      <section className="panel">
        <div className="toolbar">
          <input aria-label="Search records" placeholder="Search records…" value={q} onChange={(e) => setQ(e.target.value)} />
          {opts.length > 0 && (
            <select aria-label="Filter records" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All statuses / types</option>
              {opts.map((x) => <option key={x}>{x}</option>)}
            </select>
          )}
          <span className="muted">{rows.length} records</span>
        </div>
        {loading ? (
          <p>Loading…</p>
        ) : rows.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {columns.map((f) => <th key={f.key}>{f.label}</th>)}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row._id}>
                    {columns.map((f) => (
                      <td key={f.key}>
                        {f.type === 'image' ? (row[f.key] ? <img className="thumb" src={row[f.key]} alt="Crop report" /> : '—') : String(valueOf(row, f))}
                      </td>
                    ))}
                    <td>
                      <div className="actions">
                        <button onClick={() => start(row)}>View / edit</button>
                        <button className="danger" onClick={() => setRemove(row)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">No matching records. Add your first record to get started.</div>
        )}
      </section>
      {extra?.(rows, refs, reload)}
      {draft && (
        <div className="overlay">
          <form className="modal panel" onSubmit={save}>
            <div className="toolbar">
              <h2>{draft._id ? 'Edit' : 'New'} record</h2>
              <button type="button" onClick={() => setDraft(null)}>Close ×</button>
            </div>
            <Notice error={err} />
            <div className="form-grid">
              {fields.map((f) => (
                <label key={f.key}>
                  {f.label}
                  {control(f)}
                </label>
              ))}
            </div>
            <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save record'}</button>
          </form>
        </div>
      )}
      {remove && (
        <div className="overlay">
          <section className="panel modal">
            <h2>Delete this record?</h2>
            <p>This action cannot be undone.</p>
            <div className="actions">
              <button onClick={() => setRemove(null)}>Cancel</button>
              <button className="danger" disabled={busy} onClick={del}>Confirm delete</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export function ProfileForm({ user, onUser }) {
  const [draft, setDraft] = useState({ name: user.name, farmName: user.farmName, location: user.location, landSize: user.landSize });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  return (
    <form
      className="panel"
      onSubmit={async (e) => {
        e.preventDefault();
        setError('');
        setMsg('');
        try {
          const u = await api('/auth/profile', 'PUT', { ...draft, landSize: Number(draft.landSize) });
          onUser(u);
          setMsg('Profile saved');
        } catch (e) {
          setError(e.message);
        }
      }}
    >
      <h2>Farm profile</h2>
      <Notice error={error} />
      {msg && <p role="status">{msg}</p>}
      <div className="form-grid">
        {[['name', 'Your name'], ['farmName', 'Farm name'], ['location', 'Farm city / district'], ['landSize', 'Land size (acres)']].map(([k, l]) => (
          <label key={k}>
            {l}
            <input required type={k === 'landSize' ? 'number' : 'text'} min={k === 'landSize' ? 0 : undefined} step="any" value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <p className="muted">Account: {user.demo ? 'Temporary demo' : user.email}</p>
      <button className="primary">Save profile</button>
    </form>
  );
}

export function PasswordForm({ user }) {
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  if (user.demo) return null;
  return (
    <form
      className="panel"
      onSubmit={async (e) => {
        e.preventDefault();
        setError('');
        setMsg('');
        try {
          await api('/auth/password', 'PUT', { currentPassword, newPassword });
          setCurrent('');
          setNew('');
          setMsg('Password updated');
        } catch (e) {
          setError(e.message);
        }
      }}
    >
      <h2>Change password</h2>
      <Notice error={error} />
      {msg && <p role="status">{msg}</p>}
      <label>
        Current password
        <input required type="password" value={currentPassword} onChange={(e) => setCurrent(e.target.value)} />
      </label>
      <label>
        New password
        <input required type="password" minLength={8} value={newPassword} onChange={(e) => setNew(e.target.value)} />
      </label>
      <button className="primary">Update password</button>
    </form>
  );
}

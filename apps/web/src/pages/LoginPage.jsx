import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Notice from '../components/Notice.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from || '/account';

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(identifier, password);
      navigate(user.role === 'ADMIN' ? '/admin' : destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="intro">
        <h2>Welcome Back</h2>
        <p>Sign in to manage your favorites, event registrations, and profile.</p>
      </section>
      <section className="form-section">
        <form className="stacked-form" onSubmit={submit}>
          <label htmlFor="identifier">Email or username:</label>
          <input id="identifier" value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="username" required />

          <label htmlFor="password">Password:</label>
          <input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />

          <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Log in'}</button>
        </form>
        <Notice type="error" message={error} />
        <p className="form-footer">New here? <Link to="/join">Create an account</Link></p>
        <div className="demo-credentials">
          <h3>Demo accounts (local seed data)</h3>
          <p>Member: <code>member@evodgaming.com</code> / <code>Member123!</code></p>
          <p>Admin: <code>admin@evodgaming.com</code> / <code>Admin123!</code></p>
        </div>
      </section>
    </>
  );
}

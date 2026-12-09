import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api/client.js';
import { useFetch } from '../api/useFetch.js';
import Notice from '../components/Notice.jsx';
import { formatDate } from '../components/Cards.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const interestOptions = ['competitive', 'casual', 'streaming', 'development'];

export default function AccountPage() {
  const { user, isAdmin, refreshUser } = useAuth();
  const location = useLocation();
  const favorites = useFetch('/favorites');
  const registrations = useFetch('/events/mine');
  const [form, setForm] = useState({ username: '', email: '', favoriteGame: '', interests: [], currentPassword: '', newPassword: '' });
  const [message, setMessage] = useState(location.state?.welcome ? 'Welcome to EVOD Gaming! Your account is ready.' : '');
  const [type, setType] = useState('success');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      username: user.username,
      email: user.email,
      favoriteGame: user.favoriteGame || '',
      interests: (user.interests || '').split(',').filter(Boolean),
      currentPassword: '',
      newPassword: '',
    });
  }, [user]);

  const toggleInterest = (value) => setForm((current) => ({
    ...current,
    interests: current.interests.includes(value)
      ? current.interests.filter((item) => item !== value)
      : [...current.interests, value],
  }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const payload = {
        username: form.username,
        email: form.email,
        favoriteGame: form.favoriteGame,
        interests: form.interests,
      };
      if (form.newPassword) {
        payload.currentPassword = form.currentPassword;
        payload.newPassword = form.newPassword;
      }
      const result = await api.patch('/auth/me', payload);
      await refreshUser();
      setForm((current) => ({ ...current, currentPassword: '', newPassword: '' }));
      setMessage(result.message);
      setType('success');
    } catch (error) {
      setMessage(error.message);
      setType('error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="intro">
        <h2>Your EVOD Account</h2>
        <p>Signed in as <strong>{user?.username}</strong> · {user?.role}</p>
        {isAdmin && <p><Link to="/admin" className="inline-link">Open the admin dashboard →</Link></p>}
      </section>

      <Notice message={message} type={type} />

      <section className="account-grid">
        <div>
          <h2>Profile</h2>
          <form className="stacked-form" onSubmit={submit}>
            <label htmlFor="accountUsername">Username:</label>
            <input id="accountUsername" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} required />

            <label htmlFor="accountEmail">Email:</label>
            <input id="accountEmail" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />

            <label htmlFor="accountGame">Favorite game:</label>
            <input id="accountGame" value={form.favoriteGame} onChange={(event) => setForm({ ...form, favoriteGame: event.target.value })} />

            <fieldset className="checkbox-group">
              <legend>Gaming interests:</legend>
              {interestOptions.map((value) => (
                <label key={value} className="inline-label">
                  <input type="checkbox" checked={form.interests.includes(value)} onChange={() => toggleInterest(value)} /> {value}
                </label>
              ))}
            </fieldset>

            <label htmlFor="currentPassword">Current password (only to change it):</label>
            <input id="currentPassword" type="password" value={form.currentPassword} onChange={(event) => setForm({ ...form, currentPassword: event.target.value })} />

            <label htmlFor="newPassword">New password:</label>
            <input id="newPassword" type="password" minLength="8" value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} />

            <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save Profile'}</button>
          </form>
        </div>

        <div>
          <h2>My Favorites</h2>
          {favorites.loading && <p>Loading…</p>}
          {favorites.data?.games?.length ? (
            <ul className="account-list">
              {favorites.data.games.map((game) => <li key={game.id}><Link to="/games">{game.name}</Link> <span>{game.genre}</span></li>)}
            </ul>
          ) : <p>No favorites yet. <Link to="/games">Explore games →</Link></p>}

          <h2>My Events</h2>
          {registrations.loading && <p>Loading…</p>}
          {registrations.data?.items?.length ? (
            <ul className="account-list">
              {registrations.data.items.map((event) => (
                <li key={event.id}><Link to="/events">{event.title}</Link> <span>{formatDate(event.eventDate)}</span></li>
              ))}
            </ul>
          ) : <p>No event registrations yet. <Link to="/events">See upcoming events →</Link></p>}
        </div>
      </section>
    </>
  );
}

import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Notice from '../components/Notice.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const initial = {
  username: '', email: '', password: '', confirmPassword: '', favoriteGame: '', eventRegistration: '',
  interests: [], terms: false,
};

export default function JoinPage() {
  const [params] = useSearchParams();
  const [form, setForm] = useState({ ...initial, eventRegistration: params.get('event') || '' });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('error');
  const [busy, setBusy] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const toggleInterest = (value) => setForm((current) => ({
    ...current,
    interests: current.interests.includes(value)
      ? current.interests.filter((item) => item !== value)
      : [...current.interests, value],
  }));

  const validate = () => {
    if (!form.username.trim()) return 'Please enter your username.';
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(form.username.trim())) return 'Username must be 3–30 letters, numbers or underscores.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return 'Please enter a valid email address.';
    if (form.password.length < 8) return 'Password must contain at least 8 characters.';
    if (form.password !== form.confirmPassword) return 'Passwords do not match.';
    if (!form.favoriteGame) return 'Please select your favorite game.';
    if (!form.terms) return 'You must agree to the terms and conditions.';
    return '';
  };

  const submit = async (event) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setMessage(problem);
      setMessageType('error');
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      await register({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        favoriteGame: form.favoriteGame,
        interests: form.interests,
        event: form.eventRegistration || undefined,
      });
      navigate('/account', { state: { welcome: true } });
    } catch (error) {
      setMessage(error.message);
      setMessageType('error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="intro">
        <h2>Join the EVOD Community</h2>
        <p>Join the EVOD community and connect with gamers who share your passion for gaming.</p>
      </section>

      <section className="form-section">
        <form id="joinForm" className="stacked-form" noValidate onSubmit={submit}>
          <label htmlFor="username">Username:</label>
          <input id="username" name="username" value={form.username} onChange={(event) => setField('username', event.target.value)} required />

          <label htmlFor="email">Email:</label>
          <input id="email" name="email" type="email" value={form.email} onChange={(event) => setField('email', event.target.value)} required />

          <label htmlFor="password">Password:</label>
          <input id="password" name="password" type="password" minLength="8" value={form.password} onChange={(event) => setField('password', event.target.value)} required />

          <label htmlFor="confirmPassword">Confirm Password:</label>
          <input id="confirmPassword" name="confirmPassword" type="password" minLength="8" value={form.confirmPassword} onChange={(event) => setField('confirmPassword', event.target.value)} required />

          <label htmlFor="favoriteGame">Favorite Game:</label>
          <select id="favoriteGame" name="favoriteGame" value={form.favoriteGame} onChange={(event) => setField('favoriteGame', event.target.value)} required>
            <option value="">Select a game</option>
            <option value="minecraft">Minecraft</option>
            <option value="valorant">Valorant</option>
            <option value="apex-legends">Apex Legends</option>
            <option value="gta">GTA V</option>
            <option value="other">Other</option>
          </select>

          <label htmlFor="eventRegistration">Event Registration:</label>
          <select id="eventRegistration" name="eventRegistration" value={form.eventRegistration} onChange={(event) => setField('eventRegistration', event.target.value)}>
            <option value="">No event selected</option>
            <option value="valorant-championship">EVOD Valorant Championship</option>
            <option value="minecraft-build-challenge">Minecraft Build Challenge</option>
            <option value="fc26-tournament">EVOD FC 26 Tournament</option>
          </select>

          <fieldset className="checkbox-group">
            <legend>Gaming Interests:</legend>
            {[['competitive', 'Competitive Gaming'], ['casual', 'Casual Gaming'], ['streaming', 'Streaming'], ['development', 'Game Development']].map(([value, label]) => (
              <label key={value} className="inline-label">
                <input type="checkbox" checked={form.interests.includes(value)} onChange={() => toggleInterest(value)} /> {label}
              </label>
            ))}
          </fieldset>

          <label className="inline-label">
            <input type="checkbox" checked={form.terms} onChange={(event) => setField('terms', event.target.checked)} required />
            I agree to the Terms and Conditions
          </label>

          <button type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create Account'}</button>
        </form>
        <Notice message={message} type={messageType} />
        <p className="form-footer">Already a member? <Link to="/login">Log in</Link></p>
      </section>
    </>
  );
}

import { useState } from 'react';
import { api } from '../api/client.js';
import Notice from '../components/Notice.jsx';

const initial = { name: '', email: '', subject: '', message: '' };

export default function ContactPage() {
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState('');
  const [type, setType] = useState('success');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !/^\S+@\S+\.\S+$/.test(form.email) || !form.subject || form.message.trim().length < 5) {
      setMessage('Please complete every field with valid information.');
      setType('error');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const result = await api.post('/contact', form);
      setMessage(result.message);
      setType('success');
      setForm(initial);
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
        <h2>Contact Us</h2>
        <p>Have questions, suggestions, or feedback? We'd love to hear from you. Get in touch with us!</p>
      </section>
      <section className="form-section">
        <form id="contactForm" className="stacked-form" noValidate onSubmit={submit}>
          <label htmlFor="name">Your Name:</label>
          <input id="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />

          <label htmlFor="contactEmail">Your Email:</label>
          <input id="contactEmail" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />

          <label htmlFor="subject">Subject:</label>
          <select id="subject" value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} required>
            <option value="">Choose a subject</option>
            <option value="support">Technical Support</option>
            <option value="question">General Question</option>
            <option value="suggestion">Suggestion</option>
            <option value="partnership">Partnership</option>
          </select>

          <label htmlFor="message">Your Message:</label>
          <textarea id="message" rows="6" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Write your message here..." required />

          <button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send Message'}</button>
        </form>
        <Notice message={message} type={type} />
      </section>
    </>
  );
}

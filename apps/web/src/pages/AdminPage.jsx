import { useState } from 'react';
import { api } from '../api/client.js';
import { useFetch } from '../api/useFetch.js';
import Notice from '../components/Notice.jsx';

const gameFields = [
  { name: 'name', label: 'Name', type: 'text', required: true },
  { name: 'slug', label: 'Slug (optional — generated from name)', type: 'text' },
  { name: 'description', label: 'Description', type: 'textarea', required: true },
  { name: 'genre', label: 'Genre', type: 'select', options: ['FPS', 'Action', 'Sandbox', 'RPG', 'Sports'], required: true },
  { name: 'imageUrl', label: 'Image (upload a file or keep an existing URL)', type: 'image' },
];

const newsFields = [
  { name: 'title', label: 'Title', type: 'text', required: true },
  { name: 'slug', label: 'Slug (optional)', type: 'text' },
  { name: 'summary', label: 'Summary', type: 'textarea', required: true },
  { name: 'content', label: 'Full article (optional)', type: 'textarea' },
  { name: 'category', label: 'Category', type: 'select', options: ['community', 'updates', 'esports', 'gaming'], required: true },
  { name: 'imageUrl', label: 'Image (upload a file or keep an existing URL)', type: 'image' },
  { name: 'publishedAt', label: 'Published at', type: 'datetime-local' },
];

const eventFields = [
  { name: 'title', label: 'Title', type: 'text', required: true },
  { name: 'slug', label: 'Slug (optional)', type: 'text' },
  { name: 'description', label: 'Description', type: 'textarea', required: true },
  { name: 'category', label: 'Category', type: 'text', required: true },
  { name: 'imageUrl', label: 'Image (upload a file or keep an existing URL)', type: 'image' },
  { name: 'eventDate', label: 'Event date', type: 'datetime-local', required: true },
  { name: 'time', label: 'Time (display)', type: 'text' },
  { name: 'game', label: 'Game', type: 'text' },
];

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const empty = (fields) => Object.fromEntries(fields.map((field) => [field.name, '']));
const displayValue = (value, field) => {
  if (value === null || value === undefined) return '';
  if (field.type === 'datetime-local') return String(value).slice(0, 16);
  return String(value);
};

function CrudPanel({ title, endpoint, fields, itemLabel }) {
  const [reloadKey, setReloadKey] = useState(0);
  const { data, loading, error } = useFetch(endpoint, [endpoint, reloadKey]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => empty(fields));
  const [message, setMessage] = useState('');
  const [type, setType] = useState('success');

  const reset = () => {
    setEditingId(null);
    setForm(empty(fields));
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm(Object.fromEntries(fields.map((field) => [field.name, displayValue(item[field.name], field)])));
    setMessage('');
  };

  const rebuild = () => setReloadKey((key) => key + 1);

  const handleImage = (fieldName, file) => {
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setMessage('Images must be smaller than 2 MB.');
      setType('error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({ ...current, [fieldName]: String(reader.result) }));
      setMessage(`${file.name} is ready to save with the form.`);
      setType('success');
    };
    reader.onerror = () => {
      setMessage('Could not read that image. Try another file.');
      setType('error');
    };
    reader.readAsDataURL(file);
  };

  const submit = async (event) => {
    event.preventDefault();
    const payload = {};
    for (const field of fields) {
      let value = form[field.name];
      if (field.type === 'datetime-local' && value) value = new Date(value).toISOString();
      if (value !== '' && value !== undefined) payload[field.name] = value;
    }
    try {
      if (editingId) await api.patch(`${endpoint}/${editingId}`, payload);
      else await api.post(endpoint, payload);
      setMessage(editingId ? `${title.slice(0, -1)} updated.` : `${title.slice(0, -1)} created.`);
      setType('success');
      reset();
      rebuild();
    } catch (err) {
      setMessage(err.message);
      setType('error');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this item? This cannot be undone.')) return;
    try {
      await api.del(`${endpoint}/${id}`);
      setMessage('Item deleted.');
      setType('success');
      if (editingId === id) reset();
      rebuild();
    } catch (err) {
      setMessage(err.message);
      setType('error');
    }
  };

  return (
    <section className="admin-panel">
      <h2>{title}</h2>
      <Notice message={message} type={type} />
      {loading && <p>Loading…</p>}
      {error && <Notice type="error" message={error} />}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>Item</th><th>Details</th><th>Actions</th></tr></thead>
          <tbody>
            {(data?.items || []).map((item) => (
              <tr key={item.id}>
                <td>
                  <div className="admin-item">
                    {item.imageUrl && <img className="admin-thumb" src={item.imageUrl} alt="" />}
                    <strong>{itemLabel(item)}</strong>
                  </div>
                </td>
                <td>{item.genre || item.category || ''}</td>
                <td className="table-actions">
                  <button type="button" className="small-btn" onClick={() => startEdit(item)}>Edit</button>
                  <button type="button" className="small-btn danger" onClick={() => remove(item.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>{editingId ? `Edit ${itemLabel(data?.items?.find((item) => item.id === editingId) || {})}` : `Add ${title.slice(0, -1).toLowerCase()}`}</h3>
      <form className="stacked-form admin-form" onSubmit={submit}>
        {fields.map((field) => (
          <div key={field.name} className="admin-field">
            <label htmlFor={`${endpoint}-${field.name}`}>{field.label}:</label>
            {field.type === 'image' ? (
              <div className="image-field">
                <input
                  id={`${endpoint}-${field.name}`}
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp"
                  onChange={(event) => handleImage(field.name, event.target.files?.[0])}
                />
                {form[field.name] && (
                  <div className="image-preview-row">
                    <img className="image-preview" src={form[field.name]} alt="Selected preview" />
                    <button type="button" className="small-btn" onClick={() => setForm({ ...form, [field.name]: '' })}>Remove image</button>
                  </div>
                )}
                <small>Max 2 MB. The image is saved with the item and survives redeploys.</small>
              </div>
            ) : field.type === 'textarea' ? (
              <textarea id={`${endpoint}-${field.name}`} rows="3" value={form[field.name] || ''} required={field.required} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} />
            ) : field.type === 'select' ? (
              <select id={`${endpoint}-${field.name}`} value={form[field.name] || ''} required={field.required} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}>
                <option value="">Select…</option>
                {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            ) : (
              <input id={`${endpoint}-${field.name}`} type={field.type === 'datetime-local' ? 'datetime-local' : 'text'} value={form[field.name] || ''} required={field.required} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} />
            )}
          </div>
        ))}
        <div className="table-actions">
          <button type="submit">{editingId ? 'Save Changes' : 'Create'}</button>
          {editingId && <button type="button" className="ghost-btn" onClick={reset}>Cancel</button>}
        </div>
      </form>
    </section>
  );
}

function MessagesPanel() {
  const [reloadKey, setReloadKey] = useState(0);
  const { data, loading, error } = useFetch('/contact', [reloadKey]);
  const [message, setMessage] = useState('');
  const [type, setType] = useState('success');

  const setStatus = async (id, status) => {
    try {
      await api.patch(`/contact/${id}`, { status });
      setMessage('Status updated.');
      setType('success');
      setReloadKey((key) => key + 1);
    } catch (err) {
      setMessage(err.message);
      setType('error');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    await api.del(`/contact/${id}`);
    setReloadKey((key) => key + 1);
  };

  return (
    <section className="admin-panel">
      <h2>Contact Messages</h2>
      <Notice message={message} type={type} />
      {loading && <p>Loading…</p>}
      {error && <Notice type="error" message={error} />}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>From</th><th>Subject</th><th>Message</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {(data?.messages || []).map((item) => (
              <tr key={item.id}>
                <td>{item.name}<br /><small>{item.email}</small></td>
                <td>{item.subject}</td>
                <td className="message-cell">{item.message}</td>
                <td>
                  <select value={item.status} onChange={(event) => setStatus(item.id, event.target.value)}>
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </td>
                <td><button type="button" className="small-btn danger" onClick={() => remove(item.id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function AdminPage() {
  return (
    <>
      <section className="intro">
        <h2>Admin Dashboard</h2>
        <p>Manage the games, news, events and messages shown across EVOD Gaming.</p>
      </section>
      <CrudPanel title="Games" endpoint="/games" fields={gameFields} itemLabel={(item) => item.name} />
      <CrudPanel title="News" endpoint="/news" fields={newsFields} itemLabel={(item) => item.title} />
      <CrudPanel title="Events" endpoint="/events" fields={eventFields} itemLabel={(item) => item.title} />
      <MessagesPanel />
    </>
  );
}

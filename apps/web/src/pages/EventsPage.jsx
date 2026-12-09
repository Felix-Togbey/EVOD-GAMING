import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useFetch } from '../api/useFetch.js';
import { EventCard } from '../components/Cards.jsx';
import Loader from '../components/Loader.jsx';
import Notice from '../components/Notice.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function EventsPage() {
  const { data, loading, error } = useFetch('/events?upcoming=true&limit=50');
  const { user } = useAuth();
  const [registered, setRegistered] = useState(new Set());
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  useEffect(() => {
    if (!user) {
      setRegistered(new Set());
      return;
    }
    api.get('/events/mine')
      .then((result) => setRegistered(new Set(result.items.map((event) => event.slug))))
      .catch(() => {});
  }, [user]);

  const toggleRegistration = async (event) => {
    setMessage('');
    const isRegistered = registered.has(event.slug);
    try {
      if (isRegistered) {
        await api.del(`/events/${event.slug}/register`);
        setRegistered((current) => {
          const next = new Set(current);
          next.delete(event.slug);
          return next;
        });
        setMessage(`Registration for ${event.title} cancelled.`);
      } else {
        await api.post(`/events/${event.slug}/register`);
        setRegistered((current) => new Set([...current, event.slug]));
        setMessage(`You are registered for ${event.title}!`);
      }
      setMessageType('success');
    } catch (err) {
      setMessage(err.message);
      setMessageType('error');
    }
  };

  return (
    <>
      <section className="intro">
        <h2>Upcoming Gaming Events</h2>
        <p>Discover exciting tournaments and participate in events featuring your favorite games.</p>
      </section>

      <Notice message={message} type={messageType} />
      {loading && <Loader />}
      {error && <Notice type="error" message={error} />}

      <section className="events-section">
        <h2>Featured Events</h2>
        <div className="events-grid">
          {(data?.items || []).map((event) => (
            <EventCard key={event.id} event={event}>
              {user ? (
                <button type="button" className={`event-btn ${registered.has(event.slug) ? 'registered' : ''}`} onClick={() => toggleRegistration(event)}>
                  {registered.has(event.slug) ? '✓ Registered — Cancel' : 'Register Now'}
                </button>
              ) : (
                <Link to={`/join?event=${event.slug}`} className="event-btn">Register Now</Link>
              )}
              <p className="attendee-count">{event._count?.registrations || 0} registered</p>
            </EventCard>
          ))}
        </div>
      </section>
    </>
  );
}

import { Link } from 'react-router-dom';
import { useFetch } from '../api/useFetch.js';
import { EventCard, GameCard, NewsCard } from '../components/Cards.jsx';
import Loader from '../components/Loader.jsx';
import Notice from '../components/Notice.jsx';
import { labelFor } from '../utils/labels.js';

function withLabel(article) {
  return { ...article, categoryLabel: labelFor(article.category) };
}

export default function HomePage() {
  const games = useFetch('/games?limit=3');
  const news = useFetch('/news?limit=3');
  const events = useFetch('/events?limit=2&upcoming=true');
  const loading = games.loading || news.loading || events.loading;
  const error = games.error || news.error || events.error;

  return (
    <>
      <section className="hero">
        <h2>Welcome to EVOD Gaming</h2>
        <p>The ultimate community for PC gamers. Discover games, explore gaming news, and participate in exciting events.</p>
        <Link to="/games" className="hero-btn">Explore Games</Link>
      </section>

      {loading && <Loader />}
      {error && <Notice type="error" message={error} />}

      <section className="features">
        <h2>Why Join EVOD?</h2>
        <div className="feature-container">
          <div className="feature-card"><h3>Connect with Gamers</h3><p>Meet other PC gamers, share experiences, and build new friendships.</p></div>
          <div className="feature-card"><h3>Discover New Games</h3><p>Explore different games and find your next favorite gaming experience.</p></div>
          <div className="feature-card"><h3>Compete in Events</h3><p>Participate in exciting tournaments and challenge other players.</p></div>
        </div>
      </section>

      <section className="featured-games">
        <h2>Featured Games</h2>
        <div className="games-container">
          {games.data?.items?.map((game) => <GameCard key={game.id} game={game} />)}
        </div>
        <Link to="/games" className="hero-btn">View All Games</Link>
      </section>

      <section className="latest-news">
        <h2>Latest Gaming News</h2>
        <div className="news-container">
          {news.data?.items?.map((article) => <NewsCard key={article.id} article={withLabel(article)} />)}
        </div>
        <Link to="/news" className="hero-btn">Read More News</Link>
      </section>

      <section className="upcoming-events">
        <h2>Upcoming Events</h2>
        <div className="events-container">
          {events.data?.items?.map((event) => (
            <EventCard key={event.id} event={event}>
              <span>{formatShortDate(event.eventDate)}</span>
            </EventCard>
          ))}
        </div>
        <Link to="/events" className="hero-btn">View All Events</Link>
      </section>

      <section className="join-cta">
        <h2>Become Part of EVOD Gaming</h2>
        <p>Ready to connect with other gamers, discover new games, and participate in exciting tournaments? Join our community today!</p>
        <Link to="/join" className="hero-btn">Join the Community</Link>
      </section>
    </>
  );
}

function formatShortDate(value) {
  return value ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
}

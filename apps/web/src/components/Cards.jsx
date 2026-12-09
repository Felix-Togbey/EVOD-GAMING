import { Link } from 'react-router-dom';

export function formatDate(value, options = { year: 'numeric', month: 'long', day: 'numeric' }) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-US', options);
}

export function GameCard({ game, children }) {
  return (
    <article className="game-card">
      {game.imageUrl && <div className="game-image"><img src={game.imageUrl} alt={game.name} loading="lazy" /></div>}
      <h3>{game.name}</h3>
      <p>{game.description}</p>
      <span>{game.genre}</span>
      {children}
    </article>
  );
}

export function NewsCard({ article, featured = false }) {
  return (
    <article className={featured ? 'featured-news' : 'news-card'}>
      {article.imageUrl && <img className={featured ? 'featured-image' : 'news-image'} src={article.imageUrl} alt="" loading="lazy" />}
      <span className="news-category">{article.categoryLabel}</span>
      <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
      <h3>{article.title}</h3>
      <p>{article.summary}</p>
      <Link to={`/news/${article.slug}`}>Read More</Link>
    </article>
  );
}

export function EventCard({ event, children }) {
  return (
    <article className="event-card">
      {event.imageUrl && <img src={event.imageUrl} alt="" loading="lazy" />}
      <div className="event-content">
        <span className="event-category">{event.category}</span>
        <h3>{event.title}</h3>
        <p>{event.description}</p>
        <div className="event-details">
          <p><strong>Date:</strong> {formatDate(event.eventDate)}</p>
          {event.time && <p><strong>Time:</strong> {event.time}</p>}
          {event.game && <p><strong>Game:</strong> {event.game}</p>}
        </div>
        {children}
      </div>
    </article>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { useFetch } from '../api/useFetch.js';
import { GameCard } from '../components/Cards.jsx';
import Loader from '../components/Loader.jsx';
import Notice from '../components/Notice.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const genres = ['all', 'fps', 'action', 'sandbox', 'rpg', 'sports'];
const localKey = 'evod-favorites';

const readLocal = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(localKey) || '[]'));
  } catch {
    return new Set();
  }
};

export default function GamesPage() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/games?limit=50');
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('all');
  const [sort, setSort] = useState('default');
  const [favorites, setFavorites] = useState(readLocal);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!user) {
      setFavorites(readLocal());
      return;
    }
    api.get('/favorites')
      .then((result) => setFavorites(new Set(result.gameIds)))
      .catch(() => setFavorites(readLocal()));
  }, [user]);

  const visibleGames = useMemo(() => {
    let items = data?.items || [];
    const term = search.trim().toLowerCase();
    if (term) {
      items = items.filter((game) =>
        [game.name, game.description, game.genre].join(' ').toLowerCase().includes(term));
    }
    if (genre !== 'all') {
      items = items.filter((game) => game.genre.toLowerCase() === genre);
    }
    if (sort === 'az') items = [...items].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'za') items = [...items].sort((a, b) => b.name.localeCompare(a.name));
    return items;
  }, [data, search, genre, sort]);

  const toggleFavorite = async (game) => {
    setActionError('');
    const wasFavorite = favorites.has(game.id);
    const next = new Set(favorites);
    if (wasFavorite) next.delete(game.id); else next.add(game.id);
    setFavorites(next);

    try {
      if (user) {
        if (wasFavorite) await api.del(`/favorites/${game.id}`);
        else await api.post(`/favorites/${game.id}`);
      } else {
        localStorage.setItem(localKey, JSON.stringify([...next]));
      }
    } catch (err) {
      setFavorites(favorites);
      setActionError(err.message);
    }
  };

  return (
    <>
      <section className="games-intro">
        <h2>Explore Games</h2>
        <p>Discover your next favorite PC game. Explore different genres and find games that match your interests.</p>
      </section>

      <section className="game-controls">
        <h2>Find Your Game</h2>
        <input type="text" id="gameSearch" placeholder="Search for a game..." aria-label="Search games" value={search} onChange={(event) => setSearch(event.target.value)} />
        <div className="genre-filters">
          {genres.map((item) => (
            <button key={item} type="button" className={`filter-btn ${genre === item ? 'active' : ''}`} onClick={() => setGenre(item)}>
              {item === 'all' ? 'All' : item.toUpperCase()}
            </button>
          ))}
        </div>
        <p id="favoritesCount" aria-live="polite">Favorites: {favorites.size}{user ? '' : ' (saved on this device)'}</p>
        <div className="sort-controls">
          <label htmlFor="gameSort">Sort by:</label>
          <select id="gameSort" value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="default">Default</option>
            <option value="az">Name: A - Z</option>
            <option value="za">Name: Z - A</option>
          </select>
        </div>
        <Notice type="error" message={actionError} />
      </section>

      <section className="game-catalog">
        <h2>Explore Our Games</h2>
        {loading && <Loader />}
        {error && <Notice type="error" message={error} />}
        {!loading && visibleGames.length === 0 && <Notice message="No games match your filters." />}
        <div className="games-grid">
          {visibleGames.map((game) => {
            const favorited = favorites.has(game.id);
            return (
              <GameCard key={game.id} game={game}>
                <button type="button" className={`favorite-btn ${favorited ? 'favorited' : ''}`} onClick={() => toggleFavorite(game)}>
                  {favorited ? '♥ Remove from Favorites' : '♡ Add to Favorites'}
                </button>
              </GameCard>
            );
          })}
        </div>
      </section>
    </>
  );
}

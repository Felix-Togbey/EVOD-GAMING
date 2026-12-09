import { useMemo, useState } from 'react';
import { useFetch } from '../api/useFetch.js';
import { NewsCard } from '../components/Cards.jsx';
import Loader from '../components/Loader.jsx';
import Notice from '../components/Notice.jsx';
import { labelFor } from '../utils/labels.js';

const categories = [
  ['all', 'All'],
  ['community', 'Community News'],
  ['updates', 'Game Updates'],
  ['esports', 'Esports'],
  ['gaming', 'Gaming News'],
];

export default function NewsPage() {
  const { data, loading, error } = useFetch('/news?limit=50');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');

  const articles = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.items || []).filter((article) => {
      const matchesCategory = category === 'all' || article.category === category;
      const matchesSearch = !term || [article.title, article.summary, article.category].join(' ').toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [data, category, search]);

  const [featured, ...rest] = articles;
  const decorated = (article) => ({ ...article, categoryLabel: labelFor(article.category) });

  return (
    <>
      <section className="intro">
        <h2>Latest Gaming News</h2>
        <p>Discover the latest information, updates, and announcements from the gaming world.</p>
      </section>

      {loading && <Loader />}
      {error && <Notice type="error" message={error} />}

      {featured && (
        <section className="news-filters">
          <div className="featured-wrapper"><NewsCard article={decorated(featured)} featured /></div>
        </section>
      )}

      <section className="news-filters">
        {categories.map(([value, label]) => (
          <button key={value} type="button" className={`news-filter ${category === value ? 'active' : ''}`} onClick={() => setCategory(value)}>
            {label}
          </button>
        ))}
      </section>

      <section className="news-search">
        <input type="text" id="newsSearch" placeholder="Search gaming news..." aria-label="Search gaming news" value={search} onChange={(event) => setSearch(event.target.value)} />
      </section>

      <section className="news-grid">
        <h2>More Gaming News</h2>
        {!loading && rest.length === 0 && <Notice message="No news articles match your filters." />}
        <div className="news-cards-grid">
          {rest.map((article) => <NewsCard key={article.id} article={decorated(article)} />)}
        </div>
      </section>
    </>
  );
}

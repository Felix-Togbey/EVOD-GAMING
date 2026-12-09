import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../api/useFetch.js';
import Loader from '../components/Loader.jsx';
import Notice from '../components/Notice.jsx';
import { formatDate } from '../components/Cards.jsx';
import { labelFor } from '../utils/labels.js';

export default function ArticlePage() {
  const { slug } = useParams();
  const { data, loading, error } = useFetch(`/news/${slug}`, [slug]);
  const article = data?.article;

  return (
    <section className="article-page">
      <Link to="/news" className="back-link">← Back to all news</Link>
      {loading && <Loader />}
      {error && <Notice type="error" message={error} />}
      {article && (
        <>
          {article.imageUrl && <img className="featured-image" src={article.imageUrl} alt="" />}
          <span className="news-category">{labelFor(article.category)}</span>
          <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
          <h2>{article.title}</h2>
          <p className="article-summary">{article.summary}</p>
          {article.content && <p className="article-content">{article.content}</p>}
        </>
      )}
    </section>
  );
}

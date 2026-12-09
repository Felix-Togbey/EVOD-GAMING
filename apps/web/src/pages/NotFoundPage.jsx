import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="intro">
      <h2>404 — Page Not Found</h2>
      <p>This part of the EVOD universe does not exist (yet).</p>
      <Link to="/" className="hero-btn">Back to Home</Link>
    </section>
  );
}

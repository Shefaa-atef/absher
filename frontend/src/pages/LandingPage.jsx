import { Link } from 'react-router-dom';
import { appConfig } from '../config/app.config.js';

export default function LandingPage() {
  return (
    <section className="page">
      <h1>{appConfig.name}</h1>
      <p>{appConfig.tagline}</p>
      <p>Swipe left to pass. Swipe right to pay a stranger's bill.</p>
      <Link to="/discover">Start swiping</Link>
    </section>
  );
}

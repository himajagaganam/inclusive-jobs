import { MapPin, Search } from 'lucide-react';
import { useNavigate } from 'react-router';

export default function JobSearch() {
  const navigate = useNavigate();
  function search(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const key of ['q', 'location']) {
      const value = fields.get(key).trim();
      if (value) params.set(key, value);
    }
    navigate({ pathname: '/jobs', search: params.toString() });
  }

  return (
    <form className="hero-search" onSubmit={search} role="search" aria-label="Find a job">
      <label className="search-field">
        <Search size={21} aria-hidden="true" />
        <span>Job title or skill<input name="q" placeholder="e.g. design or SQL" /></span>
      </label>
      <label className="search-field">
        <MapPin size={21} aria-hidden="true" />
        <span>Location<input name="location" placeholder="e.g. Bengaluru" /></span>
      </label>
      <button className="button button-primary" type="submit"><Search size={17} aria-hidden="true" />Search jobs</button>
    </form>
  );
}

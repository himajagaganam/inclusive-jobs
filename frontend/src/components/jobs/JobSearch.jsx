import { useTranslation } from 'react-i18next';
import { MapPin, Search } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useState } from 'react';
import { VoiceSearch } from './VoiceControls.jsx';

export default function JobSearch() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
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
    <><form className="hero-search" onSubmit={search} role="search" aria-label={t("Find a job")}>
      <label className="search-field">
        <Search size={21} aria-hidden="true" />
        <span>{t("Job title or skill")}<input name="q" value={keyword} onChange={event => setKeyword(event.target.value)} placeholder={t("e.g. tailoring or hospitality")} /></span>
      </label>
      <label className="search-field">
        <MapPin size={21} aria-hidden="true" />
        <span>{t("Location")}<input name="location" placeholder={t("e.g. Bengaluru")} /></span>
      </label>
      <button className="button button-primary" type="submit"><Search size={17} aria-hidden="true" />{t("Search jobs")}</button>
    </form><VoiceSearch onTranscript={setKeyword} /></>
  );
}

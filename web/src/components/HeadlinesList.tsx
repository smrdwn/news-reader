import { useEffect, useMemo, useState } from "react";
import type { Article } from "../lib/newsapi";

const fallbackSvg =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='800'>" +
      "<defs>" +
      "<linearGradient id='g' x1='0' x2='1' y1='0' y2='1'>" +
      "<stop offset='0' stop-color='#4a4a4a'/>" +
      "<stop offset='1' stop-color='#2a2a2a'/>" +
      "</linearGradient>" +
      "</defs>" +
      "<rect width='1200' height='800' fill='url(#g)'/>" +
      "<text x='50%' y='50%' fill='#d8d8d8' font-size='40' font-family='Sora, sans-serif' text-anchor='middle' dy='.3em'>" +
      "No Image" +
      "</text>" +
      "</svg>"
  );

type HeadlinesListProps = {
  article: Article | null;
  loading: boolean;
  error: string | null;
  isFavorite: boolean;
  onToggleFavorite: () => void;
};

export default function HeadlinesList({
  article,
  loading,
  error,
  isFavorite,
  onToggleFavorite
}: HeadlinesListProps) {
  const initialImage = useMemo(() => {
    return article?.image_url || "/placeholder.png";
  }, [article]);
  const [imageSrc, setImageSrc] = useState(initialImage);

  useEffect(() => {
    setImageSrc(initialImage);
  }, [initialImage]);

  if (loading) {
    return (
      <div className="card card--loading" role="status" aria-live="polite">
        <div className="loading-sheen" />
        <div className="loading-lines" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card card--error" role="alert">
        <h2>Unable to load news</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="card card--empty" role="status">
        <h2>No articles yet</h2>
        <p>Try another category or search term.</p>
      </div>
    );
  }

  return (
    <article className="card card--featured" aria-live="polite">
      <img
        className="card__image"
        src={imageSrc}
        alt={article.title}
        onError={() => setImageSrc(fallbackSvg)}
      />
      <div className="card__overlay">
        <div className="card__meta">
          <span>{article.source || "Unknown source"}</span>
          {article.published_at ? (
            <span>{new Date(article.published_at).toLocaleDateString()}</span>
          ) : null}
        </div>
        <h1>{article.title}</h1>
        <p>{article.description || "No summary available."}</p>
        <div className="card__actions">
          {article.url ? (
            <a
              className="btn btn--primary"
              href={article.url}
              target="_blank"
              rel="noreferrer"
            >
              View Full Article
            </a>
          ) : null}
          <button className="btn btn--ghost" onClick={onToggleFavorite}>
            {isFavorite ? "Remove Favorite" : "Save to Favorites"}
          </button>
        </div>
      </div>
    </article>
  );
}

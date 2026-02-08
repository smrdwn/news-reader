import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import HeadlinesList from "./components/HeadlinesList";
import { ApiError, fetchNews, type Article } from "./lib/newsapi";

const CATEGORIES = [
  "tech",
  "general",
  "science",
  "sports",
  "business",
  "health",
  "entertainment",
  "politics",
  "food",
  "travel"
];

const PAGE_SIZE = 3;
const FAVORITES_KEY = "newsReaderFavorites";

type ViewMode = "live" | "favorites";

type CachedPages = Map<string, Map<number, Article[]>>;

type LiveState = {
  page: number;
  index: number;
};

export default function App() {
  const [category, setCategory] = useState("tech");
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [index, setIndex] = useState(0);
  const [items, setItems] = useState<Article[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Article[]>([]);
  const [view, setView] = useState<ViewMode>("live");
  const [showFilters, setShowFilters] = useState(false);

  const cacheRef = useRef<CachedPages>(new Map());
  const pendingRef = useRef<string | null>(null);
  const liveStateRef = useRef<LiveState>({ page: 1, index: 0 });

  const queryKey = useMemo(() => {
    return search ? `search:${search}` : `category:${category}`;
  }, [search, category]);

  const displayItems = useMemo(() => {
    if (view === "favorites") {
      const start = (page - 1) * PAGE_SIZE;
      return favorites.slice(start, start + PAGE_SIZE);
    }
    return items;
  }, [favorites, items, page, view]);

  const totalFavoritesPages = Math.max(1, Math.ceil(favorites.length / PAGE_SIZE));

  useEffect(() => {
    const stored = localStorage.getItem(FAVORITES_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Article[];
        setFavorites(parsed);
      } catch (_error) {
        setFavorites([]);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  function submitSearch(event?: FormEvent<HTMLFormElement>) {
    if (event) {
      event.preventDefault();
    }
    setSearch(searchDraft.trim());
  }

  useEffect(() => {
    if (view !== "live") {
      return;
    }
    setPage(1);
    setIndex(0);
    setItems(null);
    setError(null);
  }, [queryKey, view]);

  useEffect(() => {
    if (view !== "live") {
      return;
    }

    const cached = getCachedPage(cacheRef.current, queryKey, page);
    if (cached) {
      setItems(cached);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setItems(null);
    setError(null);

    const requestKey = `${queryKey}|${page}`;
    pendingRef.current = requestKey;

    fetchNews({ page, search, category })
      .then((data) => {
        if (pendingRef.current !== requestKey) {
          return;
        }
        const nextItems = data.data || [];
        setCachedPage(cacheRef.current, queryKey, page, nextItems);
        setItems(nextItems);
        setLoading(false);
      })
      .catch((err) => {
        if (pendingRef.current !== requestKey) {
          return;
        }
        setItems([]);
        setLoading(false);
        setError(mapError(err));
      });
  }, [page, queryKey, view, search, category]);

  useEffect(() => {
    if (view !== "live" || !items) {
      return;
    }

    if (index === 1) {
      prefetchPage(page + 1);
    }

    if (index === 0 && page > 1) {
      prefetchPage(page - 1);
    }
  }, [index, page, queryKey, items, view, search, category]);

  useEffect(() => {
    if (view === "favorites") {
      liveStateRef.current = { page, index };
      setPage(1);
      setIndex(0);
      setLoading(false);
      setError(null);
      return;
    }

    const { page: livePage, index: liveIndex } = liveStateRef.current;
    setPage(livePage);
    setIndex(liveIndex);
  }, [view]);

  const activeArticle = displayItems ? displayItems[index] : null;
  const isFavorite = !!activeArticle && favorites.some((fav) => fav.uuid === activeArticle.uuid || fav.url === activeArticle.url);

  const canGoPrev = view === "favorites" ? page > 1 || index > 0 : page > 1 || index > 0;
  const canGoNext = view === "favorites"
    ? (page - 1) * PAGE_SIZE + index + 1 < favorites.length
    : !!items && (index < items.length - 1 || items.length === PAGE_SIZE || hasCachedPage(cacheRef.current, queryKey, page + 1));

  function toggleFavorite() {
    if (!activeArticle) {
      return;
    }

    setFavorites((prev) => {
      const exists = prev.some((fav) => fav.uuid === activeArticle.uuid || fav.url === activeArticle.url);
      if (exists) {
        return prev.filter((fav) => fav.uuid !== activeArticle.uuid && fav.url !== activeArticle.url);
      }
      return [activeArticle, ...prev];
    });
  }

  function setPageWithCache(nextPage: number, nextIndex: number) {
    if (view === "favorites") {
      setPage(nextPage);
      setIndex(nextIndex);
      return;
    }

    const cached = getCachedPage(cacheRef.current, queryKey, nextPage);
    if (cached) {
      setItems(cached);
      setLoading(false);
      setError(null);
    } else {
      setItems(null);
      setLoading(true);
    }

    setPage(nextPage);
    setIndex(nextIndex);
  }

  function goPrev() {
    if (index > 0) {
      setIndex((value) => Math.max(0, value - 1));
      return;
    }

    if (page > 1) {
      const prevPage = page - 1;
      const prevItems = view === "favorites" ? getFavoritesPage(favorites, prevPage) : null;
      const prevIndex = view === "favorites" ? Math.max(0, prevItems.length - 1) : PAGE_SIZE - 1;
      setPageWithCache(prevPage, prevIndex);
    }
  }

  function goNext() {
    if (displayItems && index < displayItems.length - 1) {
      setIndex((value) => Math.min(displayItems.length - 1, value + 1));
      return;
    }

    const nextPage = page + 1;
    setPageWithCache(nextPage, 0);
  }

  function prefetchPage(targetPage: number) {
    if (targetPage < 1) {
      return;
    }

    if (hasCachedPage(cacheRef.current, queryKey, targetPage)) {
      return;
    }

    fetchNews({ page: targetPage, search, category })
      .then((data) => {
        setCachedPage(cacheRef.current, queryKey, targetPage, data.data || []);
      })
      .catch(() => {
        return;
      });
  }

  function switchToFavorites() {
    setView("favorites");
  }

  function switchToLive() {
    setView("live");
  }

  function handleCategoryChange(nextCategory: string) {
    setCategory(nextCategory);
    setSearchDraft("");
    setSearch("");
  }

  function mapError(err: unknown) {
    if (err instanceof ApiError) {
      if (err.status === 429) {
        return "Daily request limit reached. Please try again tomorrow.";
      }
      if (err.status === 401 || err.status === 403) {
        return "TheNewsApi authentication failed. Check your token.";
      }
    }
    return "Something went wrong. Please try again.";
  }

  const absoluteNumbers = displayItems
    ? displayItems.map((_article, idx) => (page - 1) * PAGE_SIZE + idx + 1)
    : [];

  return (
    <div className="app">
      <aside className={`sidebar ${showFilters ? "sidebar--open" : ""}`}>
        <div className="sidebar__header">
          <h2>News Reader</h2>
          <button className="btn btn--ghost mobile-only" onClick={() => setShowFilters((value) => !value)}>
            {showFilters ? "Hide Filters" : "Show Filters"}
          </button>
        </div>
        <div className="sidebar__section">
          <label htmlFor="search" className="label">
            Search
          </label>
          <form className="search-row" onSubmit={submitSearch}>
            <input
              id="search"
              type="search"
              placeholder="Search headlines"
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              disabled={view === "favorites"}
            />
            <button className="btn btn--primary" type="submit" disabled={view === "favorites"}>
              Search
            </button>
          </form>
        </div>
        <div className="sidebar__section">
          <p className="label">Categories</p>
          <div className="category-list" role="list">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                className={`category-chip ${category === item ? "active" : ""}`}
                onClick={() => handleCategoryChange(item)}
                disabled={view === "favorites"}
                role="listitem"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <div className="sidebar__footer">
          {view === "favorites" ? (
            <button className="btn btn--primary" onClick={switchToLive}>
              Back to Live News
            </button>
          ) : (
            <button className="btn btn--primary" onClick={switchToFavorites}>
              Favorites ({favorites.length})
            </button>
          )}
        </div>
      </aside>

      <main className="content">
        <div className="content__topbar mobile-only">
          <button className="btn btn--ghost" onClick={() => setShowFilters((value) => !value)}>
            {showFilters ? "Hide Filters" : "Show Filters"}
          </button>
        </div>
        <section className="featured">
          <HeadlinesList
            article={activeArticle || null}
            loading={view === "live" ? loading : false}
            error={view === "live" ? error : null}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
          />
        </section>
        <div className="content__footer">
          <nav className="pager" aria-label="Article pagination">
            <button className="pager__btn" onClick={() => setPageWithCache(1, 0)} disabled={!canGoPrev}>
              &laquo;
            </button>
            <button className="pager__btn" onClick={goPrev} disabled={!canGoPrev}>
              &lsaquo;
            </button>
            <div className="pager__dots">
              {absoluteNumbers.map((number, idx) => (
                <button
                  key={`${number}-${idx}`}
                  className={`pager__dot ${idx === index ? "active" : ""}`}
                  onClick={() => setIndex(idx)}
                >
                  {number}
                </button>
              ))}
            </div>
            <button className="pager__btn" onClick={goNext} disabled={!canGoNext}>
              &rsaquo;
            </button>
          </nav>
          {view === "favorites" && favorites.length === 0 ? (
            <p className="favorites-empty">No favorites yet. Save a story to see it here.</p>
          ) : null}
          {view === "favorites" ? (
            <p className="favorites-meta">
              Page {page} of {totalFavoritesPages}
            </p>
          ) : null}
        </div>
      </main>
    </div>
  );
}

function getCachedPage(cache: CachedPages, key: string, page: number) {
  return cache.get(key)?.get(page) || null;
}

function setCachedPage(cache: CachedPages, key: string, page: number, items: Article[]) {
  if (!cache.has(key)) {
    cache.set(key, new Map());
  }
  cache.get(key)?.set(page, items);
}

function hasCachedPage(cache: CachedPages, key: string, page: number) {
  return cache.get(key)?.has(page) || false;
}

function getFavoritesPage(favorites: Article[], page: number) {
  const start = (page - 1) * PAGE_SIZE;
  return favorites.slice(start, start + PAGE_SIZE);
}

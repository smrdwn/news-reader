export type Article = {
  uuid?: string;
  title: string;
  description?: string;
  image_url?: string;
  url?: string;
  published_at?: string;
  source?: string;
  categories?: string[];
};

export type NewsApiResponse = {
  data: Article[];
  meta?: {
    found?: number;
    returned?: number;
    page?: number;
  };
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type FetchParams = {
  page: number;
  search: string;
  category: string;
};

export async function fetchNews(params: FetchParams): Promise<NewsApiResponse> {
  const query = new URLSearchParams();
  query.set("language", "en");
  query.set("limit", "3");
  query.set("page", String(params.page));

  if (params.search) {
    query.set("search", params.search);
  } else {
    query.set("categories", params.category);
  }

  const url = `/.netlify/functions/news-all?${query.toString()}`;
  console.log(`[news-reader] GET ${url}`);

  const response = await fetch(url);
  if (!response.ok) {
    const message = await response.text();
    throw new ApiError(message || "Request failed", response.status);
  }

  return response.json();
}

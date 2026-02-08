const ALLOWED_CATEGORIES = new Set([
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
]);

exports.handler = async (event) => {
  const token = process.env.THENEWSAPI_TOKEN;
  if (!token) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Missing THENEWSAPI_TOKEN" })
    };
  }

  const params = event.queryStringParameters || {};
  const page = Number.parseInt(params.page, 10) || 1;
  const search = typeof params.search === "string" ? params.search.trim() : "";
  const categoriesRaw = typeof params.categories === "string" ? params.categories.trim() : "";

  const query = new URLSearchParams();
  query.set("api_token", token);
  query.set("language", "en");
  query.set("limit", "3");
  query.set("page", String(page));

  if (search) {
    query.set("search", search);
  } else {
    const category = ALLOWED_CATEGORIES.has(categoriesRaw) ? categoriesRaw : "tech";
    query.set("categories", category);
  }

  const apiUrl = `https://api.thenewsapi.com/v1/news/all?${query.toString()}`;

  try {
    const response = await fetch(apiUrl);
    const body = await response.text();

    return {
      statusCode: response.status,
      headers: {
        "content-type": response.headers.get("content-type") || "application/json"
      },
      body
    };
  } catch (_error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Upstream request failed" })
    };
  }
};

const express = require("express");
const fetch = require("node-fetch");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5177;
const TOKEN = process.env.THENEWSAPI_TOKEN;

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

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/news/all", async (req, res) => {
  if (!TOKEN) {
    return res.status(500).json({ message: "Missing THENEWSAPI_TOKEN" });
  }

  const page = Number.parseInt(req.query.page, 10) || 1;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const categoriesRaw = typeof req.query.categories === "string" ? req.query.categories.trim() : "";

  const params = new URLSearchParams();
  params.set("api_token", TOKEN);
  params.set("language", "en");
  params.set("limit", "3");
  params.set("page", String(page));

  if (search) {
    params.set("search", search);
  } else {
    const category = ALLOWED_CATEGORIES.has(categoriesRaw) ? categoriesRaw : "tech";
    params.set("categories", category);
  }

  const apiUrl = `https://api.thenewsapi.com/v1/news/all?${params.toString()}`;

  try {
    const response = await fetch(apiUrl);
    const payload = await response.text();

    if (!response.ok) {
      const status = response.status;
      return res.status(status).send(payload);
    }

    res.status(200).send(payload);
  } catch (_error) {
    res.status(500).json({ message: "Upstream request failed" });
  }
});

app.listen(PORT, () => {
  console.log(`News proxy listening on http://localhost:${PORT}`);
});

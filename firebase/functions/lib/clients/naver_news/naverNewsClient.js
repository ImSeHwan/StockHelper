"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchNaverNews = fetchNaverNews;
const appError_1 = require("../../core/errors/appError");
function stripHtmlTags(value) {
    return value.replace(/<[^>]*>/g, "").trim();
}
async function fetchNaverNews(input) {
    const url = new URL("https://openapi.naver.com/v1/search/news.json");
    url.searchParams.set("query", input.query);
    url.searchParams.set("display", String(input.display ?? 10));
    url.searchParams.set("start", String(input.start ?? 1));
    url.searchParams.set("sort", input.sort ?? "date");
    const response = await fetch(url, {
        headers: {
            "X-Naver-Client-Id": input.clientId,
            "X-Naver-Client-Secret": input.clientSecret,
        },
    });
    if (!response.ok) {
        throw new appError_1.AppError("Failed to fetch news from Naver API.", "NAVER_NEWS_FETCH_FAILED", 502);
    }
    const json = (await response.json());
    return json.items.map((item) => ({
        title: stripHtmlTags(item.title),
        description: stripHtmlTags(item.description),
        url: normalizeArticleUrl(item.originallink),
        source: "naver_news",
        publishedAt: new Date(item.pubDate).toISOString(),
    }));
}
function normalizeArticleUrl(url) {
    try {
        const parsed = new URL(url);
        if (parsed.protocol === "http:") {
            parsed.protocol = "https:";
        }
        return parsed.toString();
    }
    catch {
        return url;
    }
}

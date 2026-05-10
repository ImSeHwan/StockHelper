"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchStocksFromProvider = searchStocksFromProvider;
const SAMPLE_STOCKS = [
    { symbol: "005930", name: "삼성전자", market: "KOSPI" },
    { symbol: "000660", name: "SK하이닉스", market: "KOSPI" },
    { symbol: "035420", name: "NAVER", market: "KOSPI" },
    { symbol: "005380", name: "현대차", market: "KOSPI" },
    { symbol: "035720", name: "카카오", market: "KOSPI" },
    { symbol: "068270", name: "셀트리온", market: "KOSPI" },
    { symbol: "105560", name: "KB금융", market: "KOSPI" },
    { symbol: "207940", name: "삼성바이오로직스", market: "KOSPI" },
    { symbol: "066570", name: "LG전자", market: "KOSPI" },
    { symbol: "051910", name: "LG화학", market: "KOSPI" },
];
async function searchStocksFromProvider(query) {
    const trimmed = query.trim();
    return SAMPLE_STOCKS.filter((item) => item.name.includes(trimmed) || item.symbol.includes(trimmed)).slice(0, 10);
}

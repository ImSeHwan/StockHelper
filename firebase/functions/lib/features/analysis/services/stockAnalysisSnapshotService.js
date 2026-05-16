"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildAndSaveStockAnalysisSnapshot = buildAndSaveStockAnalysisSnapshot;
exports.getOrBuildStockAnalysisSnapshot = getOrBuildStockAnalysisSnapshot;
const env_1 = require("../../../config/env");
const logger_1 = require("../../../core/logger/logger");
const kisClient_1 = require("../../../clients/kis/kisClient");
const stockAnalysisSnapshotRepository_1 = require("../data/stockAnalysisSnapshotRepository");
const KIS_ENDPOINTS = {
    investorTradeByStockDaily: {
        title: "종목별 투자자매매동향(일별)",
        path: "/uapi/domestic-stock/v1/quotations/investor-trade-by-stock-daily",
        trId: "FHPTJ04160001",
    },
    foreignBrokerPurchaseTrend: {
        title: "종목별 외국계 순매수추이",
        path: "/uapi/domestic-stock/v1/quotations/frgnmem-pchs-trend",
        trId: "FHKST644400C0",
    },
    programTradeByStock: {
        title: "종목별 프로그램매매추이(체결)",
        path: "/uapi/domestic-stock/v1/quotations/program-trade-by-stock",
        trId: "FHPPG04650101",
    },
    programTradeByStockDaily: {
        title: "종목별 프로그램매매추이(일별)",
        path: "/uapi/domestic-stock/v1/quotations/program-trade-by-stock-daily",
        trId: "FHPPG04650200",
    },
};
async function buildAndSaveStockAnalysisSnapshot(input) {
    const stockSymbol = input.stockSymbol.trim();
    const stockName = input.stockName.trim();
    const market = input.market?.trim() || "domestic";
    if (!stockSymbol || !stockName) {
        throw new Error("stockSymbol and stockName are required.");
    }
    const fetchedAt = new Date().toISOString();
    const [investorTradeByStockDaily, foreignBrokerPurchaseTrend, programTradeByStock, programTradeByStockDaily] = await Promise.all([
        fetchStockTrendSection(KIS_ENDPOINTS.investorTradeByStockDaily, stockSymbol),
        fetchStockTrendSection(KIS_ENDPOINTS.foreignBrokerPurchaseTrend, stockSymbol),
        fetchStockTrendSection(KIS_ENDPOINTS.programTradeByStock, stockSymbol),
        fetchStockTrendSection(KIS_ENDPOINTS.programTradeByStockDaily, stockSymbol),
    ]);
    const snapshot = {
        stockSymbol,
        stockName,
        market,
        fetchedAt,
        updatedAt: fetchedAt,
        supplyTrend: {
            investorTradeByStockDaily,
            foreignBrokerPurchaseTrend,
        },
        programTrade: {
            programTradeByStock,
            programTradeByStockDaily,
        },
    };
    await (0, stockAnalysisSnapshotRepository_1.saveStockAnalysisSnapshot)(snapshot);
    logger_1.logger.info("Saved stock analysis snapshot", {
        stockSymbol,
        market,
    });
    return snapshot;
}
async function getOrBuildStockAnalysisSnapshot(input) {
    const stockSymbol = input.stockSymbol.trim();
    const market = input.market?.trim() || "domestic";
    const cached = await (0, stockAnalysisSnapshotRepository_1.getStockAnalysisSnapshot)(market, stockSymbol);
    if (cached) {
        return cached;
    }
    return buildAndSaveStockAnalysisSnapshot(input);
}
async function fetchStockTrendSection(endpoint, stockSymbol) {
    try {
        const today = toKstDateString(new Date());
        const response = await (0, kisClient_1.fetchDomesticKisJson)({
            appKey: env_1.KIS_APP_KEY.value(),
            appSecret: env_1.KIS_APP_SECRET.value(),
            path: endpoint.path,
            trId: endpoint.trId,
            query: buildTrendQuery(endpoint, stockSymbol, today),
        });
        const rows = normalizeTrendRows(response);
        const latestRow = rows[0] ?? null;
        return {
            title: endpoint.title,
            trId: endpoint.trId,
            path: endpoint.path,
            fetchedAt: new Date().toISOString(),
            summary: buildTrendSummary(endpoint.title, latestRow),
            latestDate: latestRow?.date ?? null,
            rows,
        };
    }
    catch (error) {
        logger_1.logger.warn("Failed to fetch stock analysis section", {
            stockSymbol,
            title: endpoint.title,
            error: error instanceof Error ? error.message : "unknown",
        });
        return null;
    }
}
function buildTrendQuery(endpoint, stockSymbol, today) {
    if (endpoint.path.endsWith("/investor-trade-by-stock-daily")) {
        return {
            FID_COND_MRKT_DIV_CODE: "J",
            FID_INPUT_ISCD: stockSymbol,
            FID_INPUT_DATE_1: today,
            FID_ORG_ADJ_PRC: "",
            FID_ETC_CLS_CODE: "",
        };
    }
    if (endpoint.path.endsWith("/frgnmem-pchs-trend")) {
        return {
            FID_COND_MRKT_DIV_CODE: "J",
            FID_INPUT_ISCD: stockSymbol,
            FID_INPUT_ISCD_2: "99999",
        };
    }
    if (endpoint.path.endsWith("/program-trade-by-stock-daily")) {
        return {
            FID_COND_MRKT_DIV_CODE: "J",
            FID_INPUT_ISCD: stockSymbol,
            FID_INPUT_DATE_1: today,
        };
    }
    return {
        FID_COND_MRKT_DIV_CODE: "J",
        FID_INPUT_ISCD: stockSymbol,
    };
}
function normalizeTrendRows(response) {
    const candidates = [response.output1, response.output2, response.output];
    const rows = [];
    for (const candidate of candidates) {
        rows.push(...normalizeRows(candidate));
    }
    return rows
        .map((row) => ({
        ...row,
        date: row.date ?? null,
    }))
        .sort((left, right) => compareTrendDate(left.date, right.date))
        .slice(0, 5);
}
function normalizeRows(value) {
    if (Array.isArray(value)) {
        return value.flatMap((item) => normalizeRows(item));
    }
    if (value && typeof value === "object") {
        const raw = value;
        const date = pickString(raw, [
            "stck_bsop_date",
            "bsop_date",
            "trd_dd",
            "date",
            "stck_bsop_strt_date",
        ]);
        const metrics = [];
        const foreignNetBuy = pickNumber(raw, [
            "frgn_ntby_qty",
            "foreign_ntby_qty",
            "frgn_net_buy_qty",
            "frgn_buy_qty",
            "foreign_buy_qty",
        ]);
        if (foreignNetBuy !== null) {
            metrics.push({ label: "외국인", value: formatSignedQuantity(foreignNetBuy) });
        }
        const institutionNetBuy = pickNumber(raw, [
            "orgn_ntby_qty",
            "institution_ntby_qty",
            "orgn_net_buy_qty",
            "inst_ntby_qty",
            "inst_buy_qty",
        ]);
        if (institutionNetBuy !== null) {
            metrics.push({ label: "기관", value: formatSignedQuantity(institutionNetBuy) });
        }
        const personalNetBuy = pickNumber(raw, [
            "prsn_ntby_qty",
            "personal_ntby_qty",
            "prsn_net_buy_qty",
            "person_ntby_qty",
        ]);
        if (personalNetBuy !== null) {
            metrics.push({ label: "개인", value: formatSignedQuantity(personalNetBuy) });
        }
        const programNetBuy = pickNumber(raw, [
            "prgm_ntby_qty",
            "program_ntby_qty",
            "prg_ntby_qty",
            "prog_ntby_qty",
            "pbmn_ntby_qty",
            "prgm_buy_qty",
            "whol_smtn_ntby_qty",
            "glob_ntby_qty",
        ]);
        if (programNetBuy !== null) {
            metrics.push({ label: "프로그램", value: formatSignedQuantity(programNetBuy) });
        }
        const programNetBuyAmount = pickNumber(raw, [
            "prgm_ntby_amt",
            "program_ntby_amt",
            "prg_ntby_amt",
            "pbmn_ntby_amt",
            "prgm_buy_amt",
            "whol_smtn_ntby_tr_pbmn",
        ]);
        if (programNetBuyAmount !== null) {
            metrics.push({ label: "프로그램 금액", value: formatCurrency(programNetBuyAmount) });
        }
        if (metrics.length === 0 && Object.keys(raw).length === 0) {
            return [];
        }
        return [
            {
                date,
                metrics,
                raw,
            },
        ];
    }
    return [];
}
function toKstDateString(date) {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    })
        .format(date)
        .replaceAll("-", "");
}
function buildTrendSummary(title, row) {
    if (!row) {
        return `${title} 데이터를 확인할 수 없습니다.`;
    }
    if (row.metrics.length === 0) {
        return row.date ? `${row.date} 기준 데이터가 수집되었습니다.` : "데이터를 수집했습니다.";
    }
    return row.metrics
        .map((metric) => `${metric.label} ${metric.value}`)
        .join(" / ");
}
function pickString(source, keys) {
    for (const key of keys) {
        const value = source[key];
        if (typeof value === "string" && value.trim().length > 0) {
            return value.trim();
        }
    }
    return null;
}
function pickNumber(source, keys) {
    for (const key of keys) {
        const value = source[key];
        const parsed = normalizeNumber(value);
        if (parsed !== null) {
            return parsed;
        }
    }
    return null;
}
function normalizeNumber(value) {
    if (typeof value === "number" && Number.isFinite(value)) {
        return value;
    }
    if (typeof value !== "string") {
        return null;
    }
    const normalized = value.trim().replaceAll(",", "");
    if (!normalized || normalized === "-" || normalized === "--") {
        return null;
    }
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
}
function compareTrendDate(left, right) {
    if (!left && !right) {
        return 0;
    }
    if (!left) {
        return 1;
    }
    if (!right) {
        return -1;
    }
    return right.localeCompare(left);
}
function formatSignedQuantity(value) {
    const sign = value > 0 ? "+" : value < 0 ? "-" : "";
    return `${sign}${formatInteger(Math.abs(value))}주`;
}
function formatCurrency(value) {
    return `${formatInteger(Math.abs(value))}원`;
}
function formatInteger(value) {
    return Math.round(value)
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

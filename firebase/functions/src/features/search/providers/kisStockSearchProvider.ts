import AdmZip from "adm-zip";
import iconv from "iconv-lite";

import { StockSearchItem } from "../domain/stockSearchItem";

const KIS_MASTER_URLS = [
  {
    market: "KOSPI",
    url: "https://new.real.download.dws.co.kr/common/master/kospi_code.mst.zip",
  },
  {
    market: "KOSDAQ",
    url: "https://new.real.download.dws.co.kr/common/master/kosdaq_code.mst.zip",
  },
] as const;

const MASTER_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface MasterCache {
  fetchedAt: number;
  items: StockSearchItem[];
}

let masterCache: MasterCache | null = null;
let inflightMasterLoad: Promise<StockSearchItem[]> | null = null;

export async function searchStocksFromProvider(query: string): Promise<StockSearchItem[]> {
  const trimmed = query.trim();
  const normalized = trimmed.toLowerCase();

  const items = await getMasterItems();
  return items
    .map((item) => ({
      item,
      rank: getSearchRank(item, normalized),
    }))
    .filter(
      (entry): entry is { item: StockSearchItem; rank: number } => entry.rank !== null,
    )
    .sort((left, right) => {
      if (left.rank !== right.rank) {
        return left.rank - right.rank;
      }

      if (left.item.name.length !== right.item.name.length) {
        return left.item.name.length - right.item.name.length;
      }

      return left.item.symbol.localeCompare(right.item.symbol);
    })
    .map((entry) => entry.item)
    .slice(0, 20);
}

export async function listStocksFromProvider(options?: {
  market?: StockSearchItem["market"];
}): Promise<StockSearchItem[]> {
  const items = await getMasterItems();
  if (!options?.market) {
    return items;
  }

  return items.filter((item) => item.market === options.market);
}

function getSearchRank(item: StockSearchItem, normalizedQuery: string): number | null {
  const symbol = item.symbol.toLowerCase();
  const name = item.name.toLowerCase();

  if (symbol === normalizedQuery) {
    return 0;
  }

  if (name === normalizedQuery) {
    return 1;
  }

  if (symbol.startsWith(normalizedQuery)) {
    return 2;
  }

  if (name.startsWith(normalizedQuery)) {
    return 3;
  }

  if (symbol.includes(normalizedQuery)) {
    return 4;
  }

  if (name.includes(normalizedQuery)) {
    return 5;
  }

  return null;
}

async function getMasterItems(): Promise<StockSearchItem[]> {
  const now = Date.now();
  if (masterCache && now - masterCache.fetchedAt < MASTER_CACHE_TTL_MS) {
    return masterCache.items;
  }

  if (inflightMasterLoad) {
    return inflightMasterLoad;
  }

  inflightMasterLoad = loadMasterItems();

  try {
    const items = await inflightMasterLoad;
    masterCache = {
      fetchedAt: now,
      items,
    };
    return items;
  } finally {
    inflightMasterLoad = null;
  }
}

async function loadMasterItems(): Promise<StockSearchItem[]> {
  const resultSets = await Promise.all(
    KIS_MASTER_URLS.map(async ({ market, url }) => parseMasterZip(url, market)),
  );

  return resultSets.flat();
}

async function parseMasterZip(
  url: string,
  market: StockSearchItem["market"],
): Promise<StockSearchItem[]> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download KIS master file: ${url} (${response.status})`);
  }

  const zipBytes = Buffer.from(await response.arrayBuffer());
  const zip = new AdmZip(zipBytes);
  const entries = zip.getEntries();
  const masterEntry = entries.find((entry) => entry.entryName.endsWith(".mst"));

  if (!masterEntry) {
    throw new Error(`Missing .mst entry in KIS master zip: ${url}`);
  }

  const content = iconv.decode(masterEntry.getData(), "cp949");
  return parseMasterContent(content, market);
}

function parseMasterContent(
  content: string,
  market: StockSearchItem["market"],
): StockSearchItem[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 228)
    .map((line) => {
      const base = line.slice(0, line.length - 228);
      const symbol = base.slice(0, 9).trim();
      const name = base.slice(21).trim();

      return {
        symbol,
        name,
        market,
      };
    })
    .filter((item) => item.symbol.length > 0 && item.name.length > 0);
}

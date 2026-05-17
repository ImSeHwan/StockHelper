"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALERT_COOLDOWN_MS = void 0;
exports.deriveLowestPrice = deriveLowestPrice;
exports.deriveHighestPrice = deriveHighestPrice;
exports.canTriggerRiseAgain = canTriggerRiseAgain;
exports.getDropAlertContext = getDropAlertContext;
exports.resolveDropReferencePrice = resolveDropReferencePrice;
exports.hasMeaningfulQuoteChange = hasMeaningfulQuoteChange;
exports.normalizeOptionalNumber = normalizeOptionalNumber;
exports.nextAlertState = nextAlertState;
exports.buildPriceAlertNotificationBody = buildPriceAlertNotificationBody;
exports.formatPrice = formatPrice;
exports.trimPercent = trimPercent;
exports.ALERT_COOLDOWN_MS = 24 * 60 * 60 * 1000;
function deriveLowestPrice(existingLowest, currentPrice) {
    if (existingLowest === null || existingLowest <= 0) {
        return currentPrice;
    }
    return Math.min(existingLowest, currentPrice);
}
function deriveHighestPrice(averagePurchasePrice, existingHighest, currentPrice) {
    if (averagePurchasePrice === null) {
        return existingHighest;
    }
    if (existingHighest === null || existingHighest <= 0) {
        return currentPrice;
    }
    return Math.max(existingHighest, currentPrice);
}
function canTriggerRiseAgain(lastTriggeredAt, lastReferencePrice, currentReferencePrice, now = Date.now()) {
    if (!lastTriggeredAt) {
        return true;
    }
    if (lastReferencePrice !== null &&
        currentReferencePrice !== null &&
        currentReferencePrice > lastReferencePrice) {
        return true;
    }
    const lastTriggeredMs = Date.parse(lastTriggeredAt);
    if (Number.isNaN(lastTriggeredMs)) {
        return true;
    }
    return now - lastTriggeredMs >= exports.ALERT_COOLDOWN_MS;
}
function getDropAlertContext(input) {
    const referencePrice = resolveDropReferencePrice(input.highestPriceSinceOwned, input.lastDropAlertReferencePrice);
    if (referencePrice === null || referencePrice <= 0) {
        return {
            referencePrice,
            isAdditional: false,
            shouldTrigger: false,
        };
    }
    return {
        referencePrice,
        isAdditional: input.lastDropAlertReferencePrice !== null &&
            referencePrice === input.lastDropAlertReferencePrice,
        shouldTrigger: input.currentPrice <= referencePrice * (1 - input.dropThresholdPercent / 100),
    };
}
function resolveDropReferencePrice(highestPriceSinceOwned, lastDropAlertReferencePrice) {
    if (highestPriceSinceOwned !== null && highestPriceSinceOwned > 0) {
        if (lastDropAlertReferencePrice === null ||
            lastDropAlertReferencePrice <= 0 ||
            highestPriceSinceOwned > lastDropAlertReferencePrice) {
            return highestPriceSinceOwned;
        }
    }
    return normalizeOptionalNumber(lastDropAlertReferencePrice);
}
function hasMeaningfulQuoteChange(previous, next) {
    if (!next) {
        return false;
    }
    if (!previous) {
        return true;
    }
    return previous.currentPrice !== next.currentPrice;
}
function normalizeOptionalNumber(value) {
    return value ?? null;
}
function nextAlertState(input) {
    return {
        lowestPriceSinceAdded: input.nextLowest,
        highestPriceSinceOwned: input.nextHighest,
        lastRiseAlertTriggeredAt: input.shouldTriggerRise
            ? input.quote.asOf
            : input.item.lastRiseAlertTriggeredAt,
        lastRiseAlertReferencePrice: input.shouldTriggerRise
            ? input.nextLowest
            : normalizeOptionalNumber(input.item.lastRiseAlertReferencePrice),
        lastDropAlertTriggeredAt: input.shouldTriggerDrop
            ? input.quote.asOf
            : input.item.lastDropAlertTriggeredAt,
        lastDropAlertReferencePrice: input.shouldTriggerDrop
            ? input.quote.currentPrice
            : normalizeOptionalNumber(input.item.lastDropAlertReferencePrice),
    };
}
function buildPriceAlertNotificationBody(input) {
    const stockLabel = `${input.stockName}(${input.stockSymbol})`;
    const currentPriceText = formatPrice(input.triggerPrice);
    if (input.referencePrice === null || input.referencePrice <= 0) {
        return `${stockLabel} 현재가 ${currentPriceText}입니다.`;
    }
    const referencePriceText = formatPrice(input.referencePrice);
    const changeAmountText = formatPrice(Math.max(0, input.referencePrice - input.triggerPrice));
    const changePercentText = trimPercent(Math.max(0, ((input.referencePrice - input.triggerPrice) / input.referencePrice) * 100));
    if (input.direction === "rise") {
        return (`${stockLabel} 등록 후 최저가 ${referencePriceText} 대비 ` +
            `${trimPercent(input.thresholdPercent)}% 이상 상승해 현재 ${currentPriceText}입니다.`);
    }
    if (input.isAdditional) {
        return (`${stockLabel} 직전 알림 기준가 ${referencePriceText} 대비 ` +
            `${changePercentText}%(${changeAmountText}) 추가 하락해 현재 ${currentPriceText}입니다.`);
    }
    return (`${stockLabel} 보유 후 최고가 ${referencePriceText} 대비 ` +
        `${changePercentText}%(${changeAmountText}) 하락해 현재 ${currentPriceText}입니다.`);
}
function formatPrice(value) {
    return `${Math.round(value).toLocaleString("ko-KR")}원`;
}
function trimPercent(value) {
    const fixed = value.toFixed(2);
    return fixed.replace(/\.?0+$/, "");
}

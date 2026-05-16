export interface EvaluateAlertInput {
  currentPrice: number;
  lowestPriceSinceAdded?: number | null;
  highestPriceSinceOwned?: number | null;
  averagePurchasePrice?: number | null;
  riseThresholdPercent: number;
  dropThresholdPercent: number;
}

export interface EvaluateAlertResult {
  shouldTriggerRise: boolean;
  shouldTriggerDrop: boolean;
}

export function evaluateAlert(input: EvaluateAlertInput): EvaluateAlertResult {
  const riseBase = input.lowestPriceSinceAdded ?? null;
  const dropBase = input.highestPriceSinceOwned ?? null;

  const shouldTriggerRise =
    (input.averagePurchasePrice === null ||
      input.averagePurchasePrice === undefined) &&
    riseBase !== null &&
    riseBase > 0 &&
    input.currentPrice >= riseBase * (1 + input.riseThresholdPercent / 100);

  const shouldTriggerDrop =
    input.averagePurchasePrice !== null &&
    input.averagePurchasePrice !== undefined &&
    dropBase !== null &&
    dropBase > 0 &&
    input.currentPrice <= dropBase * (1 - input.dropThresholdPercent / 100);

  return {
    shouldTriggerRise,
    shouldTriggerDrop,
  };
}

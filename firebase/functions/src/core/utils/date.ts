export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

export function isExpired(expiresAt: Date, now = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

const KST_TIME_ZONE = "Asia/Seoul";

export interface DomesticTradingSessionState {
  active: boolean;
  reason: "session" | "weekend" | "off_hours";
  sessionName?: "pre_market" | "regular" | "after_hours";
  kstDate: string;
}

export function getDomesticTradingSessionState(
  now = new Date(),
): DomesticTradingSessionState {
  const parts = getKstParts(now);
  const kstDate = `${parts.year}-${parts.month}-${parts.day}`;
  const dayOfWeek = Number(parts.weekday);

  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return {
      active: false,
      reason: "weekend",
      kstDate,
    };
  }

  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  if (minutes >= 450 && minutes < 540) {
    return {
      active: true,
      reason: "session",
      sessionName: "pre_market",
      kstDate,
    };
  }

  if (minutes >= 540 && minutes < 930) {
    return {
      active: true,
      reason: "session",
      sessionName: "regular",
      kstDate,
    };
  }

  if (minutes >= 940 && minutes < 1080) {
    return {
      active: true,
      reason: "session",
      sessionName: "after_hours",
      kstDate,
    };
  }

  return {
    active: false,
    reason: "off_hours",
    kstDate,
  };
}

function getKstParts(now: Date): Record<string, string> {
  return Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: KST_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, normalizeWeekday(part.value)]),
  );
}

function normalizeWeekday(value: string): string {
  switch (value) {
    case "Sun":
      return "0";
    case "Mon":
      return "1";
    case "Tue":
      return "2";
    case "Wed":
      return "3";
    case "Thu":
      return "4";
    case "Fri":
      return "5";
    case "Sat":
      return "6";
    default:
      return value;
  }
}

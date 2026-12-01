export const MIN_SPEED_KMH = 0;
export const MAX_SPEED_KMH = 300;
export const MIN_HEADING_DEG = 0;
export const MAX_HEADING_DEG = 360;

const COMPASS_8_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

function sanitizeBoundedMetric(raw: unknown, min: number, max: number): number | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'boolean' || typeof raw === 'object' || typeof raw === 'symbol') {
    return null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
    return parsed === 0 ? 0 : parsed;
  }
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < min || raw > max) return null;
    return raw === 0 ? 0 : raw;
  }
  return null;
}

export function sanitizeTelemetrySpeed(raw: unknown): number | null {
  return sanitizeBoundedMetric(raw, MIN_SPEED_KMH, MAX_SPEED_KMH);
}

export function sanitizeTelemetryHeading(raw: unknown): number | null {
  return sanitizeBoundedMetric(raw, MIN_HEADING_DEG, MAX_HEADING_DEG);
}

export function getCompassDirection(heading: number): string {
  const normalized = ((heading % 360) + 360) % 360;
  const idx = Math.round(normalized / 45) % COMPASS_8_POINTS.length;
  return COMPASS_8_POINTS[idx];
}

export function formatSpeedKmH(rawSpeed: unknown, isOffline = false): string {
  if (isOffline) return 'Unavailable';
  const speed = sanitizeTelemetrySpeed(rawSpeed);
  if (speed === null) return 'Unavailable';
  const formatted = Number.isInteger(speed)
    ? String(speed)
    : Number(speed.toFixed(1)).toString();
  return `${formatted} km/h`;
}

export function formatHeadingDisplay(rawHeading: unknown, isOffline = false): string {
  if (isOffline) return 'Unavailable';
  const heading = sanitizeTelemetryHeading(rawHeading);
  if (heading === null) return 'Unavailable';
  const formattedDeg = Number.isInteger(heading)
    ? String(heading)
    : Number(heading.toFixed(1)).toString();
  return `${formattedDeg}° ${getCompassDirection(heading)}`;
}

export function formatTelemetryMotionLine(
  speed: unknown,
  heading: unknown,
  isOffline: boolean
): string {
  if (isOffline) {
    return 'Offline · Speed & heading unavailable';
  }
  const cleanSpeed = sanitizeTelemetrySpeed(speed);
  const cleanHeading = sanitizeTelemetryHeading(heading);
  if (cleanSpeed === null && cleanHeading === null) {
    return 'Telemetry unavailable';
  }
  const speedText =
    cleanSpeed !== null ? formatSpeedKmH(cleanSpeed) : 'Speed N/A';
  const headingText =
    cleanHeading !== null ? formatHeadingDisplay(cleanHeading) : 'Heading N/A';
  return `${speedText} · ${headingText}`;
}

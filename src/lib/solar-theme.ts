export type ColorTheme = 'light' | 'dark';
export type ThemeMode = 'auto' | ColorTheme;

export interface SunLocation {
  latitude: number;
  longitude: number;
}

export const THEME_STORAGE_KEY = 'elexvx-docs-theme';

// Used when geolocation permission is not already granted. Elexvx operates from Nanjing.
export const DEFAULT_SUN_LOCATION: SunLocation = {
  latitude: 32.0603,
  longitude: 118.7969,
};

const MS_PER_DAY = 86_400_000;
const GEOLOCATION_TIMEOUT_MS = 2_000;

export const SOLAR_THEME_CONFIG = {
  sunZenith: 90.8333,
  hoursInDay: 24,
  minutesInHour: 60,
  degreesInCircle: 360,
  msPerHour: 3_600_000,
  msPerDay: MS_PER_DAY,
  civilDaylightStartHour: 6,
  civilDaylightEndHour: 18,
} as const;

export type SolarThemeConfig = typeof SOLAR_THEME_CONFIG;

// Keep self-contained without outer helpers so THEME_INIT_SCRIPT serializes cleanly via .toString().
export function resolveSolarThemeWithConfig(
  date: Date,
  location: SunLocation,
  config: SolarThemeConfig,
): ColorTheme {
  const radians = Math.PI / 180;
  const longitudeHour = location.longitude / 15;
  const solarDate = new Date(date.getTime() + longitudeHour * config.msPerHour);
  const start = Date.UTC(solarDate.getUTCFullYear(), 0, 0);
  const current = Date.UTC(
    solarDate.getUTCFullYear(),
    solarDate.getUTCMonth(),
    solarDate.getUTCDate(),
  );
  const ordinalDay = Math.floor((current - start) / config.msPerDay);

  let sunriseUtc: number | undefined;
  let sunsetUtc: number | undefined;

  for (const rising of [true, false]) {
    const approximateTime = ordinalDay + ((rising ? 6 : 18) - longitudeHour) / config.hoursInDay;
    const meanAnomaly = 0.9856 * approximateTime - 3.289;
    const rawTrueLongitude =
      meanAnomaly +
      1.916 * Math.sin(meanAnomaly * radians) +
      0.02 * Math.sin(2 * meanAnomaly * radians) +
      282.634;
    const trueLongitude =
      ((rawTrueLongitude % config.degreesInCircle) + config.degreesInCircle) %
      config.degreesInCircle;
    const rawRightAscension = Math.atan(0.91764 * Math.tan(trueLongitude * radians)) / radians;
    const rightAscension =
      ((rawRightAscension % config.degreesInCircle) + config.degreesInCircle) %
      config.degreesInCircle;
    const longitudeQuadrant = Math.floor(trueLongitude / 90) * 90;
    const rightAscensionQuadrant = Math.floor(rightAscension / 90) * 90;
    const adjustedRightAscension =
      (rightAscension + longitudeQuadrant - rightAscensionQuadrant) / 15;
    const sineDeclination = 0.39782 * Math.sin(trueLongitude * radians);
    const cosineDeclination = Math.cos(Math.asin(sineDeclination));
    const cosineHourAngle =
      (Math.cos(config.sunZenith * radians) -
        sineDeclination * Math.sin(location.latitude * radians)) /
      (cosineDeclination * Math.cos(location.latitude * radians));

    if (cosineHourAngle > 1 || cosineHourAngle < -1) continue;

    const hourAngle = rising
      ? config.degreesInCircle - Math.acos(cosineHourAngle) / radians
      : Math.acos(cosineHourAngle) / radians;
    const localMeanTime =
      hourAngle / 15 + adjustedRightAscension - 0.06571 * approximateTime - 6.622;
    const rawSolarHour = localMeanTime - longitudeHour;
    const solarHour = ((rawSolarHour % config.hoursInDay) + config.hoursInDay) % config.hoursInDay;
    if (rising) sunriseUtc = solarHour;
    else sunsetUtc = solarHour;
  }

  if (sunriseUtc === undefined || sunsetUtc === undefined) {
    const hour = date.getHours();
    return hour >= config.civilDaylightStartHour && hour < config.civilDaylightEndHour
      ? 'light'
      : 'dark';
  }

  const rawCurrentSolarHour =
    date.getUTCHours() + date.getUTCMinutes() / config.minutesInHour + longitudeHour;
  const currentSolarHour =
    ((rawCurrentSolarHour % config.hoursInDay) + config.hoursInDay) % config.hoursInDay;
  const sunriseSolarHour =
    (((sunriseUtc + longitudeHour) % config.hoursInDay) + config.hoursInDay) % config.hoursInDay;
  const sunsetSolarHour =
    (((sunsetUtc + longitudeHour) % config.hoursInDay) + config.hoursInDay) % config.hoursInDay;
  const isDaylight =
    sunriseSolarHour < sunsetSolarHour
      ? currentSolarHour >= sunriseSolarHour && currentSolarHour < sunsetSolarHour
      : currentSolarHour >= sunriseSolarHour || currentSolarHour < sunsetSolarHour;

  return isDaylight ? 'light' : 'dark';
}

export function getSolarTheme(
  date = new Date(),
  location: SunLocation = DEFAULT_SUN_LOCATION,
): ColorTheme {
  return resolveSolarThemeWithConfig(date, location, SOLAR_THEME_CONFIG);
}

/**
 * Cycles through: automatic -> manual opposite of solar -> manual solar -> automatic,
 * matching Elexvx-Business-Web so users can always override or restore sunrise/sunset switching.
 */
export function getNextThemeMode(currentMode: ThemeMode, solarTheme: ColorTheme): ThemeMode {
  if (currentMode === 'auto') {
    return solarTheme === 'dark' ? 'light' : 'dark';
  }
  if (currentMode !== solarTheme) {
    return solarTheme;
  }
  return 'auto';
}

export function isSunLocation(value: SunLocation | null | undefined): value is SunLocation {
  return Boolean(
    value &&
      Number.isFinite(value.latitude) &&
      Number.isFinite(value.longitude) &&
      value.latitude >= -90 &&
      value.latitude <= 90 &&
      value.longitude >= -180 &&
      value.longitude <= 180,
  );
}

export async function getGrantedSunLocation(): Promise<SunLocation | undefined> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.geolocation ||
    !navigator.permissions?.query
  ) {
    return undefined;
  }

  try {
    const permission = await navigator.permissions.query({ name: 'geolocation' });
    if (permission.state !== 'granted') return undefined;
  } catch {
    return undefined;
  }

  return new Promise(resolve => {
    navigator.geolocation.getCurrentPosition(
      position => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        resolve(isSunLocation(location) ? location : undefined);
      },
      () => resolve(undefined),
      { enableHighAccuracy: false, maximumAge: MS_PER_DAY, timeout: GEOLOCATION_TIMEOUT_MS },
    );
  });
}

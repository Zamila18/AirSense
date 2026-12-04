// The air where the person lives, anywhere in Bangladesh (owner, 4 Dec 2026). The sample forecasts
// (forecast.json) are written for Mohammadpur, whose AQI today is 140. For any other place they are
// scaled by that place's AQI against 140, so the shape of the day stays and the numbers fit the
// place. Sample data only: no real forecast is made.
import aqiData from "@/data/aqi.json";
import { placeByName } from "@/lib/locations";

export interface LocalAir {
  /** English name of the place the numbers are for */
  area: string;
  /** Today's AQI there */
  aqi: number;
  /** That AQI against the sample forecast's own (1 for Mohammadpur) */
  ratio: number;
  /** A sample forecast number, scaled to the place */
  scale: (n: number) => number;
}

export function localAir(homeArea: string | null | undefined): LocalAir {
  const place = placeByName(homeArea);
  const base = aqiData.today.aqi;
  const aqi = place?.aqi ?? base;
  const ratio = aqi / base;
  return { area: place?.name ?? aqiData.today.area, aqi, ratio, scale: (n) => Math.round(n * ratio) };
}

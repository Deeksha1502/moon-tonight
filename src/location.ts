// Where the sky is calculated from. This is the only place a place is named; change it here.
export interface Location {
  name: string;
  /** Degrees north of the equator. */
  lat: number;
  /** Degrees east of Greenwich. */
  lon: number;
  /** IANA time zone, for reference. Times on the page are shown in IST (see time.ts). */
  tz: string;
}

export const LOCATION: Location = {
  name: "Bangalore",
  lat: 12.9716,
  lon: 77.5946,
  tz: "Asia/Kolkata",
};

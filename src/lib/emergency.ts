// Links for the Urgent help screen. They open the phone's own dialler, messages or map app, so
// nothing is sent until the person sends it, and the screen never claims that help is on its way.

/** Bangladesh's national emergency number */
export const EMERGENCY_NUMBER = "999";

/** Opens the map app with hospitals around the phone's own location. No key, and AirSense never sees the location. */
export const HOSPITALS_NEAR_ME = "https://www.google.com/maps/search/?api=1&query=hospital";

/**
 * A phone number as typed → a form the dialler accepts, or null if it can't be one.
 * Bangla digits, spaces, dashes, dots and brackets are fine: "০১৭০০-০০০০০০" → "01700000000".
 */
export function dialable(raw: string | null | undefined): string | null {
  const plain = (raw ?? "")
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - "০".charCodeAt(0)))
    .replace(/[\s().-]/g, "");
  return /^\+?\d{3,15}$/.test(plain) ? plain : null;
}

export const callLink = (number: string) => `tel:${number}`;

/** "?&body=" is the form both Android and iPhone message apps read. */
export const textLink = (number: string, message: string) => `sms:${number}?&body=${encodeURIComponent(message)}`;

// Build-time configuration. These are intentionally constants so a PoC operator
// can change them in one place without touching feature code.

// Aptabase (or any analytics) app key. Leave empty to fully disable analytics —
// the app must work identically whether or not this is set.
export const ANALYTICS_APP_KEY = '';
// Self-hosted Aptabase instances set this; hosted SaaS can leave it undefined.
export const ANALYTICS_HOST: string | undefined = undefined;

// Feedback link shown in Settings. Use a mailto: or a form URL.
export const FEEDBACK_URL = 'mailto:feedback@example.com?subject=KindNote%20Feedback';

// Default time for the optional daily reminder (24h local time).
export const DEFAULT_REMINDER_HOUR = 21;
export const DEFAULT_REMINDER_MINUTE = 0;

export const APP_NAME = 'KindNote';

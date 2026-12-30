import { ANALYTICS_APP_KEY } from '@/config';

// Privacy-respecting, anonymous analytics — abstracted to this one file so the
// rest of the app just calls `track('entry_created')`. No personal note text,
// person names, or content is ever passed in; only coarse event names and
// small enum-like props.
//
// By design the app works fully with NO analytics provider configured.
// To enable Aptabase (recommended for mobile):
//   1) `npx expo install @aptabase/react-native`
//   2) set ANALYTICS_APP_KEY in src/config.ts
//   3) implement the two marked integration points below.

export type AnalyticsEvent =
  | 'entry_created'
  | 'entry_edited'
  | 'entry_deleted'
  | 'reflection_viewed'
  | 'app_opened'
  | 'reminder_enabled'
  | 'data_exported'
  | 'data_imported';

type Props = Record<string, string | number | boolean>;

const enabled = ANALYTICS_APP_KEY.length > 0;

export function initAnalytics(): void {
  if (!enabled) return;
  // INTEGRATION POINT: init your provider here, e.g.
  //   Aptabase.init(ANALYTICS_APP_KEY, { host: ANALYTICS_HOST });
}

export function track(event: AnalyticsEvent, props?: Props): void {
  if (!enabled) {
    if (__DEV__) console.log('[analytics:noop]', event, props ?? {});
    return;
  }
  // INTEGRATION POINT: forward to your provider here, e.g.
  //   Aptabase.trackEvent(event, props);
}

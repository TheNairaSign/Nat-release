export type AnalyticsProps = Record<string, string | number | boolean | null | undefined>;

export interface Analytics {
  /** Something done on the screen now open (e.g. "where_search"). */
  track(event: string, props?: AnalyticsProps): void;
  /** A screen was opened; later events belong to it. */
  screen(path: string): void;
  identify(userId: string | null): void;
}

/** What a "Continue with Google" attempt came to. */
export type GoogleSignInResult =
  /** Google's ID token, for the server to check (`POST /auth/social`). */
  | { type: 'success'; idToken: string; firstName?: string; lastName?: string }
  /** They closed Google's sheet: nothing to say. */
  | { type: 'cancelled' }
  /**
   * `setup`: this app isn't registered with Google yet (its Android package and signing
   * certificate, or its iOS client); `unavailable`: no Google Play services; `failed`:
   * anything else.
   */
  | { type: 'error'; reason: 'setup' | 'unavailable' | 'failed' };

export interface GoogleSignIn {
  /**
   * False when this build has no Google client id, so the button isn't shown (web shows
   * it only when VITE_GOOGLE_CLIENT_ID is set: nothing half-works before the keys are in).
   */
  readonly available: boolean;
  signIn(): Promise<GoogleSignInResult>;
}

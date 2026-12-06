export type Screen =
  | 'onboard'
  | 'feed'
  | 'discover'
  | 'search'
  | 'detail'
  | 'booking'
  | 'checkout'
  | 'rentals'
  | 'rental'
  | 'boards'
  | 'board'
  | 'profile'
  | 'closet'
  | 'list'
  | 'messages'
  | 'notifs'
  | 'reviews'
  | 'claim'
  | 'payouts'
  | 'settings'
  | 'blocked'
  | 'fees'
  | 'safety'
  | 'guidelines'
  | 'wallet'
  | 'payments'
  | 'identity'
  | 'certification'
  | 'security'
  | 'referral'
  | 'promote'
  | 'preferences'
  | 'bundles'
  | 'vacation'
  | 'help'
  | 'admin'
  | 'set.profile'
  | 'set.account'
  | 'set.payments'
  | 'set.shipping'
  | 'set.security'
  | 'set.push'
  | 'set.email'
  | 'set.language'
  | 'set.theme'
  | 'set.privacy'
  | 'set.decisions'
  | 'set.business'
  | 'set.mutes'
  | 'set.restricts'
  | 'set.words'
  | 'set.bin'
  | 'post'
  | 'user'
  | 'map'
  | 'compose'
  | 'tryon'
  | 'verify'
  | 'camera'
  | 'follows'
  | 'activity'
  | 'story'
  | 'highlight'
  | 'pro'
  | 'planner';

/**
 * 0 welcome · 'auth' credentials · 'otp' e-mail code · 1 guidelines gate
 * · 2 permission priming. Two-step verification is handled by ui/Mfa.tsx.
 */
export type ObStep = 0 | 1 | 2 | 'auth' | 'otp' | 'business';

export type Theme = 'dark' | 'light';
/** What the member picked in Settings; 'system' follows the phone. */
export type ThemeMode = 'system' | Theme;
export type Lang = 'fr' | 'en' | 'es';
export type AuthMode = 'signup' | 'login';
export type Delivery = 'ship' | 'meet';
export type FeedTab = 'near' | 'foryou' | 'follow';
export type RentalTab = 'renting' | 'lending';
export type OfferStatus = 'pending' | 'accepted' | 'declined';
export type PermKey = 'camera' | 'microphone' | 'photos' | 'location';

/** Shared shape for identity checks and certification requests. */
export type ReviewStatus = 'none' | 'pending' | 'verified' | 'rejected';

export type Flags = Record<string, boolean>;

export interface MediaItem {
  /** Local file URI returned by the image picker. */
  uri: string;
  kind: 'image' | 'video';
  name: string;
  /**
   * Where the file came from and what the picker said about it. Sent to
   * moderation as a signal; the phone reports it, so it is never proof.
   */
  source?: 'camera' | 'library';
  width?: number;
  height?: number;
  durationMs?: number;
  fileSize?: number;
  exif?: { make?: string; model?: string; software?: string };
}

/** What the listing form holds besides its photos (see `listDraft`). */
export interface ListDraft {
  /** Who typed it: a draft is only restored for the same account. Null in demo mode. */
  ownerId: string | null;
  title: string;
  description: string;
  brand: string;
  retail: string;
  categoryId: string | null;
  parcel: 's' | 'm' | 'l' | null;
  fit: number;
  occasion: string;
  sizes: string[];
  price: number;
  lenderCleans: boolean;
  cleaningFee: number;
  rules: string[];
}

export interface AppState {
  screen: Screen;
  obStep: ObStep;
  agreed: boolean;
  permOn: Record<PermKey, boolean>;
  signedIn: boolean;
  feedTab: FeedTab;

  authMode: AuthMode | null;
  /** Which screen of the step-by-step sign-up is showing: username, e-mail, password. */
  signupStep: 0 | 1 | 2;
  /** True while a member goes through the e-mail sign-up, so later steps count from it. */
  emailFlow: boolean;
  /** Chosen at the first sign-up step: a person or a shop (028). */
  signupAccount: 'personal' | 'business';
  /** Demo only: my shop, checked on the phone. For real it is on the profile. */
  business: { name: string; siret: string; verified: boolean } | null;
  username: string;
  email: string;
  pw: string;
  authErr: string | null;

  /** Code the demo "sends" by e-mail, and what the user typed back. */
  otpSent: string;
  otpInput: string;
  otpErr: boolean;
  emailVerified: boolean;


  certificationStatus: ReviewStatus;
  /** Accounts this user vouches for — their profiles show a certified mark. */
  certifies: Flags;

  activeId: string;
  size: string;
  occasion: string;
  liked: Flags;
  wish: Flags;

  delivery: Delivery;
  /** ISO dates (YYYY-MM-DD), start and end inclusive. */
  dates: [string, string];
  rulesAccepted: boolean;
  /** Explicit consent to keep the payment method for off-session charges. */
  payConsent: boolean;
  rentalTab: RentalTab;
  /** The rental opened on the rental / claim screens. */
  activeRentalId: string | null;
  thread: string | null;

  listStep: number;
  listCat: string;
  listPrice: number;
  /** The lender cleans the piece themselves and charges for it. */
  listLenderCleans: boolean;
  listCleaningFee: number;
  listRules: string[];
  listRuleDraft: string;
  acceptOffers: boolean;
  minOffer: number;
  offerStatus: OfferStatus;

  filters: boolean;
  confirmed: boolean;
  follow: boolean;
  instant: boolean;
  local: boolean;
  vacation: boolean;
  bundlesOn: boolean;
  bundlePct: number;

  idea: string;
  sortIdx: number;
  category: string;
  board: string | null;

  offer: boolean;
  offerIdx: number;
  /** A per-day price the lender accepted in messages; booking that piece uses it. */
  agreedOffer: { listingId: string; perDay: number; offerId?: string } | null;
  favs: Flags;
  pinSaves: Flags;

  themeMode: ThemeMode;
  textLg: boolean;
  lang: Lang;
  /** True once the member picked a language in Settings; until then the app follows the phone. */
  langChosen: boolean;

  report: boolean;
  reportReason: number;
  reportSent: boolean;
  blocked: Flags;

  deleteStep: 0 | 1 | 2;
  claimStep: number;
  claimKind: number;
  stars: number;
  ratingTags: Flags;

  /** Uploaded photos and videos, keyed by the slot they fill. */
  media: Record<string, MediaItem>;

  // ── Social layer ──
  /** Post opened on the post screen. */
  activePostId: string | null;
  /** Member opened on the profile screen. */
  profileId: string | null;
  /** Explorer's challenge filter; null shows everything. */
  challenge: string | null;
  /** Post whose comments sheet is open. */
  commentsFor: string | null;
  /** Thing being saved to a board. */
  saveTarget: { kind: 'post' | 'listing'; id: string } | null;
  /** A short message shown over the app for a moment: a confirmation, or an error. */
  notice: { text: string; error?: boolean } | null;
  /**
   * The listing form as it was left (e.g. to verify an identity), restored on
   * return. Photos live in `media`. Cleared on close and on publish.
   */
  listDraft: ListDraft | null;
  /** Photos taken on the camera screen, waiting for the post composer. */
  captured: MediaItem[] | null;
  /** Follower / following list being shown. */
  followList: { memberId: string; kind: 'followers' | 'following' } | null;
  /** Whose stories the story viewer opened on. */
  storyAuthorId: string | null;
  /** Highlight opened in the viewer, and whose profile to go back to. */
  highlight: { memberId: string; id: string } | null;
  /** Where to go back to after the Pro page. */
  proFrom: Screen | null;
  /** What "Signaler" was opened on, beyond listings. */
  socialReport: { kind: 'post' | 'comment' | 'member' | 'message'; id: string; memberId: string } | null;
  /** Listing the try-on screen dresses you in. */
  tryOnListingId: string | null;
  /** Where to send the member once their identity is verified. */
  afterVerify: Screen | null;

  /** Screens to go back to, oldest first. See `store.tsx` for the rules. */
  history: NavEntry[];
}

/** The keys a screen reads on arrival: what "back" restores. */
export const NAV_KEYS = [
  'screen',
  'profileId',
  'activeId',
  'activePostId',
  'activeRentalId',
  'storyAuthorId',
  'followList',
  'highlight',
  'board',
  'thread',
  'tryOnListingId',
  'proFrom',
  'afterVerify',
  'challenge',
] as const satisfies readonly (keyof AppState)[];

/** A screen and the context it was showing, kept in the back history. */
export type NavEntry = Pick<AppState, (typeof NAV_KEYS)[number]>;

/** Canvas-level props that were editor-configurable on the design doc. */
export interface AppConfig {
  theme: Theme;
  currency: '€' | '$' | '£';
  instantBook: boolean;
  showTabLabels: boolean;
  demoEmptyStates: boolean;
}

import { listExpiryLine } from '../grocery/expiry';

/**
 * The resource network for people (Nov 25 meeting, experimental): friends share food that's
 * about to expire, and things from SnapDivert, and save them for each other. Server:
 * /api/friends.
 */

export type FriendPerson = { id: string; name: string; photo: string | null };

export type FriendRequest = { id: string; person: FriendPerson };

export type FriendsOverview = {
  /** Given to friends, who enter it to add this person. */
  code: string;
  friends: FriendPerson[];
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
};

export type FriendShare = {
  id: string;
  kind: 'food' | 'thing';
  name: string;
  quantity: number;
  expiresOn: string | null;
  condition: 'good' | 'repair' | 'broken' | null;
  note: string;
  status: 'open' | 'saved' | 'withdrawn';
  owner: FriendPerson;
  mine: boolean;
  savedBy: FriendPerson | null;
  savedByMe: boolean;
  createdAt: string;
};

/** What asking someone by email did. */
export type FriendAskResult = 'friends' | 'requested' | 'invited';

const str = (value: unknown) => (typeof value === 'string' ? value : '');

export function parsePerson(raw: unknown): FriendPerson | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const id = str(row.id);
  if (!id) return null;
  return { id, name: str(row.name) || 'A friend', photo: str(row.photo) || null };
}

function parseRequest(raw: unknown): FriendRequest | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const person = parsePerson(row.person);
  return str(row.id) && person ? { id: str(row.id), person } : null;
}

const list = <T>(raw: unknown, parse: (row: unknown) => T | null): T[] =>
  Array.isArray(raw) ? raw.flatMap((row) => parse(row) ?? []) : [];

export function parseOverview(raw: unknown): FriendsOverview {
  const row = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    code: str(row.code),
    friends: list(row.friends, parsePerson),
    incoming: list(row.incoming, parseRequest),
    outgoing: list(row.outgoing, parseRequest),
  };
}

const CONDITIONS = ['good', 'repair', 'broken'] as const;

export function parseShare(raw: unknown): FriendShare | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const owner = parsePerson(row.owner);
  if (!str(row.id) || !str(row.name) || !owner) return null;
  const condition = CONDITIONS.find((c) => c === row.condition) ?? null;
  const status = row.status === 'saved' || row.status === 'withdrawn' ? row.status : 'open';
  return {
    id: str(row.id),
    kind: row.kind === 'thing' ? 'thing' : 'food',
    name: str(row.name),
    quantity: typeof row.quantity === 'number' && row.quantity > 0 ? row.quantity : 1,
    expiresOn: str(row.expiresOn) || null,
    condition,
    note: str(row.note),
    status,
    owner,
    mine: row.mine === true,
    savedBy: parsePerson(row.savedBy),
    savedByMe: row.savedByMe === true,
    createdAt: str(row.createdAt),
  };
}

export const parseShares = (raw: unknown) => list(raw, parseShare);

const CONDITION_TEXT = { good: 'in good condition', repair: 'needs a repair', broken: "can't be fixed" } as const;

/** "expires tomorrow" for food, "in good condition" for things. */
export function shareDetail(share: FriendShare, today = new Date()): string {
  if (share.kind === 'food') return listExpiryLine(share.expiresOn, null, today);
  return share.condition ? CONDITION_TEXT[share.condition] : 'to give away';
}

/** The share's name with how many, as people say it: "3 × limes". */
export const shareTitle = (share: FriendShare) =>
  share.quantity > 1 ? `${share.quantity} × ${share.name}` : share.name;

/** Splits friends' shares into food (soonest first, as the server sends) and things. */
export function shareSections(shares: FriendShare[]) {
  return {
    food: shares.filter((s) => s.kind === 'food'),
    things: shares.filter((s) => s.kind === 'thing'),
  };
}

/** Friend codes as typed: capitals, no spaces or dashes. */
export const normalizeFriendCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** What the share sheet sends when inviting a friend. */
export function inviteMessage(code: string): string {
  return (
    `Let's save food and things from the bin together on NatCycle. ` +
    `Get the app at https://natcycle.app, then go to Profile → Friends → Add a friend and enter my code: ${code}`
  );
}

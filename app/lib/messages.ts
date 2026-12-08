// ============================================================================
//  MESSAGES: types, demo conversations and date helpers of the messaging page.
//  The backend has no messaging (backlog: "Nécessité de modifier le back-end"):
//  the conversations are saved in localStorage (see useConversations.ts).
//  In mock mode, a new account starts with the demo conversations below;
//  with the real backend, with none (the user writes to a host with "Contacter l’hôte").
//  \u00a0 in the texts: non-breaking space before ? ! : (French typography: never alone on a line)
// ============================================================================

/** The other person of a conversation (a host) */
export interface Contact {
  id: number;
  name: string;
  picture: string | null;
}

/** One message of a conversation */
export interface ChatMessage {
  id: string;
  /** true: sent by the logged-in user (red bubble on the right) */
  fromMe: boolean;
  text: string;
  /** ISO date, e.g. "2026-11-30T14:04:00.000Z" */
  sentAt: string;
}

/** A conversation with one host */
export interface Conversation {
  /** "host-3": one conversation per host */
  id: string;
  contact: Contact;
  /** the oldest first */
  messages: ChatMessage[];
  /** when the user last opened it (ISO date), null = never */
  readAt: string | null;
}

/**
 * Id of the conversation with a host
 *
 * @param contactId - id of the host
 * @returns "host-`<id>`", e.g. "host-3"
 */
export function conversationId(contactId: number) {
  return `host-${contactId}`;
}

/**
 * Unread: the last message comes from the host and arrived after the last opening
 *
 * @param conversation - the conversation
 * @returns true when its red dot must be shown
 */
export function isUnread(conversation: Conversation) {
  const last = conversation.messages.at(-1);
  return Boolean(last && !last.fromMe && (!conversation.readAt || last.sentAt > conversation.readAt));
}

/**
 * The conversations, the one with the most recent message first
 *
 * @param conversations - the conversations (not changed)
 * @returns a new list, sorted
 */
export function sortConversations(conversations: Conversation[]) {
  const lastDate = (conversation: Conversation) => conversation.messages.at(-1)?.sentAt ?? "";
  return [...conversations].sort((a, b) => lastDate(b).localeCompare(lastDate(a)));
}

/**
 * A unique id for a new message (Date.now + random: enough for a list in one browser)
 *
 * @returns the id
 */
export function newMessageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// ----------------------------------------------------------------------------
//  Dates (in French, in the time zone of the browser)
// ----------------------------------------------------------------------------

const TIME = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
const DAY_MONTH = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit" });
const FULL_DATE = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "long", year: "numeric" });

/**
 * "14:04"
 *
 * @param iso - ISO date
 * @returns hours and minutes, on 2 digits
 */
export function formatTime(iso: string) {
  return TIME.format(new Date(iso));
}

/**
 * Same day (in the time zone of the browser)
 *
 * @param a - first date
 * @param b - second date
 * @returns true when both are on the same day
 */
export function isSameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString();
}

/**
 * Date of the last message in the list: "14:04" today, "Hier", or "28/11"
 *
 * @param iso - ISO date of the message
 * @param now - date of today (given by the tests)
 * @returns the date to show
 */
export function formatListDate(iso: string, now = new Date()) {
  const date = new Date(iso);
  if (isSameDay(date, now)) return formatTime(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) return "Hier";
  return DAY_MONTH.format(date);
}

/**
 * Separator between 2 days of a conversation: "03 Septembre 2025" (capital letter, like the mockup)
 *
 * @param iso - ISO date of the message
 * @returns the day, e.g. "03 Septembre 2025"
 */
export function formatDay(iso: string) {
  return FULL_DATE.format(new Date(iso)).replace(/ (\p{L})/u, (_, letter: string) => ` ${letter.toUpperCase()}`);
}

// ----------------------------------------------------------------------------
//  Demo conversations (the first time a user opens the messaging page)
// ----------------------------------------------------------------------------

const S3 = "https://s3-eu-west-1.amazonaws.com/course.oc-static.com/projects/front-end-kasa-project";

/** Hosts of the demo data (same ids, names and photos as in mock-data.ts and the backend seed) */
const HOSTS: Record<string, Contact> = {
  nathalie: { id: 1, name: "Nathalie Jean", picture: `${S3}/profile-picture-12.jpg` },
  della: { id: 2, name: "Della Case", picture: `${S3}/profile-picture-1.jpg` },
  franck: { id: 3, name: "Franck Maher", picture: `${S3}/profile-picture-2.jpg` },
  hugo: { id: 5, name: "Hugo Perrier", picture: `${S3}/profile-picture-4.jpg` },
  adrien: { id: 7, name: "Adrien Chiran", picture: `${S3}/profile-picture-6.jpg` },
};

/**
 * The demo conversations, dated from `now` (today, yesterday, a few days ago)
 *
 * @param now - date of today (given by the tests)
 * @returns 5 conversations, 2 of them unread
 */
export function demoConversations(now = new Date()): Conversation[] {
  // ISO date `daysAgo` days before now, at hours:minutes
  const at = (daysAgo: number, hours: number, minutes: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    date.setHours(hours, minutes, 0, 0);
    return date.toISOString();
  };

  let count = 0;
  const message = (fromMe: boolean, text: string, sentAt: string): ChatMessage => ({
    id: `demo-${++count}`,
    fromMe,
    text,
    sentAt,
  });

  const conversation = (contact: Contact, messages: ChatMessage[], read: boolean): Conversation => ({
    id: conversationId(contact.id),
    contact,
    messages,
    // Read: opened after its last message. Unread: never opened
    readAt: read ? messages.at(-1)!.sentAt : null,
  });

  return [
    conversation(HOSTS.nathalie, [
      message(true, "Bonjour, votre appartement est-il disponible pour le week-end du 12 au 14 octobre\u00a0?", at(3, 10, 12)),
      message(false, "Bonjour\u00a0! Oui, il est libre à ces dates. Vous serez combien\u00a0?", at(3, 11, 4)),
      message(true, "Nous serons deux. Est-il possible d’arriver vers 18\u00a0h\u00a0?", at(3, 11, 20)),
      message(false, "Parfait, 18\u00a0h me convient. Je vous enverrai le code de la boîte à clés la veille.", at(0, 9, 41)),
    ], false),
    conversation(HOSTS.della, [
      message(true, "Bonjour, y a-t-il une place de parking près du logement\u00a0?", at(1, 18, 2)),
      message(false, "Bonjour, oui\u00a0: un parking public se trouve à deux minutes à pied.", at(1, 19, 15)),
    ], false),
    conversation(HOSTS.franck, [
      message(true, "Bonjour, le logement est-il équipé d’une machine à laver\u00a0?", at(5, 14, 30)),
      message(false, "Bonjour, oui, avec la lessive fournie.", at(5, 16, 8)),
      message(true, "Super, merci beaucoup\u00a0!", at(5, 16, 20)),
    ], true),
    conversation(HOSTS.hugo, [
      message(true, "Bonjour, l’appartement est-il accessible en fauteuil roulant\u00a0?", at(9, 9, 5)),
      message(false, "Bonjour, oui\u00a0: l’immeuble a un ascenseur et il n’y a pas de marche dans l’appartement.", at(9, 10, 47)),
    ], true),
    conversation(HOSTS.adrien, [
      message(false, "Merci pour votre séjour\u00a0! N’hésitez pas à laisser un avis.", at(14, 12, 0)),
    ], true),
  ];
}

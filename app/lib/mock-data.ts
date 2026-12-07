/**
 * ============================================================================
 *  MOCK DATA (fake data)
 * ============================================================================
 *  This file mimics the content of the backend's database (data/kasa.sqlite3,
 *  created from its seed data/properties.json):
 *    - the 20 properties, with the SAME ids, slugs, prices and images as in the backend,
 *      so a URL like /property/appartement-cosy works both in mock AND for real
 *    - + 2 demo properties (end of the list), ONLY here: an example of how the backend
 *      makes the slugs unique. Their URLs give a 404 with the real backend
 *    - their 12 hosts (users without email or password: they can't log in)
 *    - no rating and no favorite, like the backend when it starts
 *  + 3 demo accounts to log in (the backend has none: there, sign up with /signin).
 *
 *  👉 You can freely edit, add or delete data here:
 *     it's YOUR playground for testing how the app displays things
 *     (e.g. add ratings to see the comments of a property).
 *
 *  ⚠️ Changes made WHILE the app is running (sign up, new property,
 *     new rating, favorite...) are kept in memory, then lost when
 *     you restart "pnpm dev" or edit a file. That's expected.
 * ============================================================================
 */

import type { Role } from "./types";

// ----------------------------------------------------------------------------
// Mock settings
// ----------------------------------------------------------------------------

/** Password of the demo accounts (owner@kasa.fr, client@kasa.fr, admin@kasa.fr) */
export const MOCK_PASSWORD = "secret123";

/** Simulated delay (in milliseconds) to mimic network response time.
 *  2000 by default, to test your "loading" states. MOCK_DELAY_MS in .env.local (or in the
 *  settings of Vercel) changes it: 0 for instant responses, e.g. on the deployed site and
 *  to measure it with Lighthouse (each page waits this delay for each mock call). */
export const MOCK_DELAY_MS = Number(process.env.MOCK_DELAY_MS ?? 2000);

/** Images of the seed: hosted by OpenClassrooms (allowed in next.config.ts for next/image) */
const s3 = (file: string) =>
  `https://s3-eu-west-1.amazonaws.com/course.oc-static.com/projects/front-end-kasa-project/${file}`;

// ----------------------------------------------------------------------------
// The database "tables" (same columns as in the backend's db.js)
// ----------------------------------------------------------------------------

/** users: password = what the backend checks at login (null: can't log in) */
export interface MockUser {
  id: number;
  name: string;
  email: string | null;
  picture: string | null;
  role: Role;
  password: string | null;
}

/** properties + their pictures, equipments and tags (separate tables in the backend).
 *  rating_avg and ratings_count are stored, like in the backend: they change when a rating is added. */
export interface MockProperty {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover: string | null;
  location: string | null;
  host_id: number;
  price_per_night: number;
  rating_avg: number;
  ratings_count: number;
  pictures: string[];
  equipments: string[];
  tags: string[];
}

/** ratings */
export interface MockRating {
  id: number;
  property_id: string;
  user_id: number;
  score: number;
  comment: string | null;
  /** like SQLite: "2026-11-26 13:56:34" (UTC) */
  created_at: string;
}

/** favorites */
export interface MockFavorite {
  user_id: number;
  property_id: string;
  created_at: string;
}

// ----------------------------------------------------------------------------
// Users
// ----------------------------------------------------------------------------

/** Users of the mock: the 12 hosts of the seed + the demo accounts */
export const users: MockUser[] = [
  // The 12 hosts of the backend's seed (data/properties.json): no email, no password
  { id: 1, name: "Nathalie Jean", email: null, picture: s3("profile-picture-12.jpg"), role: "owner", password: null },
  { id: 2, name: "Della Case", email: null, picture: s3("profile-picture-1.jpg"), role: "owner", password: null },
  { id: 3, name: "Franck Maher", email: null, picture: s3("profile-picture-2.jpg"), role: "owner", password: null },
  { id: 4, name: "Line Rolland", email: null, picture: s3("profile-picture-3.jpg"), role: "owner", password: null },
  { id: 5, name: "Hugo Perrier", email: null, picture: s3("profile-picture-4.jpg"), role: "owner", password: null },
  { id: 6, name: "Sébastien Fournier", email: null, picture: s3("profile-picture-5.jpg"), role: "owner", password: null },
  { id: 7, name: "Adrien Chiran", email: null, picture: s3("profile-picture-6.jpg"), role: "owner", password: null },
  { id: 8, name: "Victor Moran", email: null, picture: s3("profile-picture-7.jpg"), role: "owner", password: null },
  { id: 9, name: "Sarah Devit", email: null, picture: s3("profile-picture-8.jpg"), role: "owner", password: null },
  { id: 10, name: "Karen Guillet", email: null, picture: s3("profile-picture-9.jpg"), role: "owner", password: null },
  { id: 11, name: "Julie Donatella", email: null, picture: s3("profile-picture-10.jpg"), role: "owner", password: null },
  { id: 12, name: "Michel Romy", email: null, picture: s3("profile-picture-11.jpg"), role: "owner", password: null },
  // Demo accounts (not in the backend: there, create your account with /signin)
  { id: 13, name: "Léa Propriétaire", email: "owner@kasa.fr", picture: null, role: "owner", password: MOCK_PASSWORD },
  { id: 14, name: "Hugo Voyageur", email: "client@kasa.fr", picture: null, role: "client", password: MOCK_PASSWORD },
  { id: 15, name: "Admin Kasa", email: "admin@kasa.fr", picture: null, role: "admin", password: MOCK_PASSWORD },
];

// ----------------------------------------------------------------------------
// Properties (in the order of the backend's seed)
// ----------------------------------------------------------------------------

/** Properties of the mock: the seed of the backend (+ the 2 demo properties) */
export const properties: MockProperty[] = [
  {
    id: "c67ab8a7",
    slug: "appartement-cosy",
    title: "Appartement cosy",
    description: "Votre maison loin de chez vous. Que vous veniez de l'autre bout du monde, ou juste de quelques stations de RER, vous vous sentirez chez vous dans notre appartement.",
    cover: s3("accommodation-20-1.jpg"),
    location: "Ile de France - Paris 17e",
    host_id: 1,
    price_per_night: 182,
    rating_avg: 5,
    ratings_count: 0,
    pictures: [s3("accommodation-20-1.jpg"), s3("accommodation-20-2.jpg"), s3("accommodation-20-3.jpg"), s3("accommodation-20-4.jpg"), s3("accommodation-20-5.jpg")],
    equipments: ["Équipements de base", "Micro-Ondes", "Douche italienne", "Frigo", "WIFI"],
    tags: ["Batignolle", "Montmartre"],
  },
  {
    id: "b9123946",
    slug: "magnifique-appartement-proche-canal-saint-martin",
    title: "Magnifique appartement proche Canal Saint Martin",
    description: "Profitez du charme de la vie parisienne dans un magnifique appartement. A 3 minutes à pied du Canl Saint Martin, vous serez proche des transports, mais également de nombreux commerces. L'appartement est tout équipé, et possède également un parking pour ceux qui souhaitent se déplacer en voiture.",
    cover: s3("accommodation-1-1.jpg"),
    location: "Ile de France - Paris 10e",
    host_id: 2,
    price_per_night: 269,
    rating_avg: 4,
    ratings_count: 0,
    pictures: [s3("accommodation-1-1.jpg"), s3("accommodation-1-2.jpg"), s3("accommodation-1-3.jpg"), s3("accommodation-1-4.jpg"), s3("accommodation-1-5.jpg"), s3("accommodation-1-6.jpg")],
    equipments: ["Parking", "Sèche Cheveux", "Machine à laver", "Wi-fi", "Cuisine équipée", "Télévision"],
    tags: ["Canal Saint Martin", "République", "Appartement"],
  },
  {
    id: "46d188c5",
    slug: "studio-de-charme-buttes-chaumont",
    title: "Studio de charme - Buttes Chaumont",
    description: "À seulement deux pas des Buttes Chaumont, venez découvrir Paris dans ce studio tout équipé. Entièrement équipé pour votre confort et élégamment décoré, il vous permettra de vivre comme un Parisien le temps de votre séjour.",
    cover: s3("accommodation-2-1.jpg"),
    location: "Ile de France - Paris 20e",
    host_id: 3,
    price_per_night: 46,
    rating_avg: 3,
    ratings_count: 0,
    pictures: [s3("accommodation-2-1.jpg"), s3("accommodation-2-2.jpg"), s3("accommodation-2-3.jpg"), s3("accommodation-2-4.jpg")],
    equipments: ["Wi-fi", "Cuisine équipée", "Télévision", "Sèche Cheveux"],
    tags: ["Buttes Chaumont", "Laumière", "Studio"],
  },
  {
    id: "7af00cd6",
    slug: "nid-douillet-au-coeur-du-11eme",
    title: "Nid douillet au coeur du 11ème",
    description: "Venez découvrir Paris en séjournant dans ce nid douillet au coeur du 11ème. La vue sur le parc résidentiel saura vous reposer de vos longues journées de tourisme dans la capitale française. Et pour les plus fêtards d'entre vous, la rue Jean Pierre Timbaud vous permettra de découvrir la night-life parisienne à seulement 5 minutes de l'appartement.",
    cover: s3("accommodation-3-1.jpg"),
    location: "Ile de France - Paris 11e",
    host_id: 2,
    price_per_night: 262,
    rating_avg: 3,
    ratings_count: 0,
    pictures: [s3("accommodation-3-1.jpg"), s3("accommodation-3-2.jpg"), s3("accommodation-3-3.jpg"), s3("accommodation-3-4.jpg")],
    equipments: ["Micro-Ondes", "Wi-fi", "Chambre Séparée", "Climatisation", "Télévision"],
    tags: ["Parmentier", "Marais", "Parc", "Night Life"],
  },
  {
    id: "0979876d",
    slug: "appartement-de-standing-10e",
    title: "Appartement de Standing - 10e",
    description: "Ce loft entièrement rénové, et équipé de meubles de luxe saura vous séduire. Idéalement situé dans le 10ème arrondissement, vous déplacer dans Paris sera un véritable jeu d'enfant.",
    cover: s3("accommodation-4-1.jpg"),
    location: "Ile de France - Paris 10e",
    host_id: 3,
    price_per_night: 133,
    rating_avg: 5,
    ratings_count: 0,
    pictures: [s3("accommodation-4-1.jpg"), s3("accommodation-4-2.jpg"), s3("accommodation-4-3.jpg"), s3("accommodation-4-4.jpg"), s3("accommodation-4-5.jpg"), s3("accommodation-4-6.jpg")],
    equipments: ["Frigo Américain", "Sèche Cheveux", "Wi-fi", "Chambre Séparée", "Parking"],
    tags: ["Goncourt", "Proche commerces"],
  },
  {
    id: "f72a452f",
    slug: "studio-d-artiste",
    title: "Studio d'artiste",
    description: "Venez vous imprégner de la culture parisienne dans cet ancien studio d'artiste décoré avec goût, au coeur de Montmartre.",
    cover: s3("accommodation-5-1.jpg"),
    location: "Ile de France - Paris 18e",
    host_id: 4,
    price_per_night: 162,
    rating_avg: 5,
    ratings_count: 0,
    pictures: [s3("accommodation-5-1.jpg"), s3("accommodation-5-2.jpg"), s3("accommodation-5-3.jpg"), s3("accommodation-5-4.jpg"), s3("accommodation-5-5.jpg")],
    equipments: ["Chambre Séparée", "Parking"],
    tags: ["Montmartre", "Culture", "Charme"],
  },
  {
    id: "b4c67936",
    slug: "cheap-studio-18eme",
    title: "Cheap - Studio 18ème",
    description: "Ce Studio entièrement fonctionnel sera votre parfait pied à terre pour toutes vos excursions parisiennes. Idéalement situé près des lignes 2 et 4, vous accéderez très rapidement à tous les points touristiques de Paris.",
    cover: s3("accommodation-6-1.jpg"),
    location: "Ile de France - Paris 18e",
    host_id: 5,
    price_per_night: 55,
    rating_avg: 3,
    ratings_count: 0,
    pictures: [s3("accommodation-6-1.jpg"), s3("accommodation-6-2.jpg"), s3("accommodation-6-3.jpg"), s3("accommodation-6-4.jpg")],
    equipments: ["Salle de bains", "Frigo", "Wi-fi", "Sèche Cheveux", "Bureau", "Parking"],
    tags: ["Transports", "Cheap", "18ème"],
  },
  {
    id: "bc6f7112",
    slug: "superbe-appartement-proche-tour-eiffel",
    title: "Superbe appartement proche Tour Eiffel",
    description: "Ce superbe appartement vous surprendra par son charme. Entièrement refait à neuf, il est équipé avec goût. La taille des pièces vous fera douter que vous êtes à Paris. Mais il vous suffit de sortir pour voir que vous êtes au coeur des plus belles attractions de Paris : le Louvre, la Tour Eiffel, le Grand Palais sont à deux pas. À vous de venir découvrir Paris !",
    cover: s3("accommodation-7-1.jpg"),
    location: "Ile de France - Paris 6e",
    host_id: 6,
    price_per_night: 281,
    rating_avg: 5,
    ratings_count: 0,
    pictures: [s3("accommodation-7-1.jpg"), s3("accommodation-7-2.jpg"), s3("accommodation-7-3.jpg"), s3("accommodation-7-4.jpg"), s3("accommodation-7-5.jpg"), s3("accommodation-7-6.jpg")],
    equipments: ["Wi-fi", "Sèche Cheveux", "Machine à laver", "Parking", "Lit King Size", "Ascenseur"],
    tags: ["Luxe", "Tour Eiffel", "T3", "6ème"],
  },
  {
    id: "cb2f9222",
    slug: "suite-familiale",
    title: "Suite familiale",
    description: "Paris vous tend les bras ! En famille ou entre amis, venez découvrir la ville de l'amour dans un appartement de goût. Vous pourrez profiter de tous les commerces seulement à quelques minutes de l'appartement. Sa proximité avec la gare Montparnasse en fait également un choix idéal pour celles et ceux qui doivent prendre un train.",
    cover: s3("accommodation-8-1.jpg"),
    location: "Ile de France - Paris 14e",
    host_id: 7,
    price_per_night: 217,
    rating_avg: 4,
    ratings_count: 0,
    pictures: [s3("accommodation-8-1.jpg"), s3("accommodation-8-2.jpg"), s3("accommodation-8-3.jpg"), s3("accommodation-8-4.jpg"), s3("accommodation-8-5.jpg")],
    equipments: ["Climatisation", "Machine à laver", "Sèche Cheveux", "Wi-fi", "Parking"],
    tags: ["Montparnasse", "Commerces", "Famille"],
  },
  {
    id: "d60ca600",
    slug: "appartement-moderne-sur-parc",
    title: "Appartement moderne sur parc",
    description: "Respirer en plein coeur de Paris ? C'est possible ! Avec vue sur un parc résidentiel, vous pourrez ouvrir les fenêtres sans avoir à souffrir du bruit des voitures et de la pollution. Au contraire, vous pourrez écouter les oiseaux. Notre appartement est également idéalement situé au coeur du 11ème arrondissement. Proche des lignes 3 et 2, vous pourrez découvrir Paris sans effort !",
    cover: s3("accommodation-9-1.jpg"),
    location: "Ile de France - Paris 11e",
    host_id: 7,
    price_per_night: 103,
    rating_avg: 3,
    ratings_count: 0,
    pictures: [s3("accommodation-9-1.jpg"), s3("accommodation-9-2.jpg"), s3("accommodation-9-3.jpg"), s3("accommodation-9-4.jpg")],
    equipments: ["Vue Parc", "Chauffage", "Sèche linge", "Sèche Cheveux", "Wi-fi", "Ascenseur"],
    tags: ["Père Lachaise", "11e", "Metro 3", "Metro 2"],
  },
  {
    id: "2cf259e1",
    slug: "charmant-studio-marais",
    title: "Charmant Studio Marais",
    description: "Situé en plein coeur du Marais, notre studio est idéal pour les touristes en quête de découverte. Sa cuisine toute équipée est particulièrement pratique.",
    cover: s3("accommodation-10-1.jpg"),
    location: "Ile de France - Paris 11e",
    host_id: 8,
    price_per_night: 122,
    rating_avg: 4,
    ratings_count: 0,
    pictures: [s3("accommodation-10-1.jpg"), s3("accommodation-10-2.jpg"), s3("accommodation-10-3.jpg"), s3("accommodation-10-4.jpg")],
    equipments: ["Clic-clac", "Four", "Sèche Cheveux", "Wi-fi"],
    tags: ["Marais", "Studio", "Parc"],
  },
  {
    id: "5323c29b",
    slug: "studio-fonctionnel-republique",
    title: "Studio fonctionnel République",
    description: "Idéalement situé à 2 pas de la place de la République, ce studio particulièrement fonctionnel est parfait pour découvrir Paris. Proche de tous les points d'intérêts grâce aux 5 lignes de métro qui sont à 5 minutes, vous pourrez rentabiliser votre temps passé à la capitale.",
    cover: s3("accommodation-11-3.jpg"),
    location: "Ile de France - Paris 3e",
    host_id: 9,
    price_per_night: 196,
    rating_avg: 3,
    ratings_count: 0,
    pictures: [s3("accommodation-11-3.jpg"), s3("accommodation-11-2.jpg"), s3("accommodation-11-4.jpg"), s3("accommodation-11-5.jpg")],
    equipments: ["Rangements", "Lit", "Sèche Cheveux", "Wi-fi", "TV", "Bouilloire"],
    tags: ["Marais", "République", "Studio", "Proche Métros", "Commerces"],
  },
  {
    id: "af6d2d48",
    slug: "bungalow-dans-la-foret",
    title: "Bungalow dans la forêt",
    description: "Quittez Paris pour vous mettre au vert. À seulement 30 minutes de la Gare du Nord, venez découvrir la forêt d'Ecouen directement depuis la fenêtre de votre bungalow. Entièrement équipé, ce logement saura vous accueillir dans le confort, tout en vous permettant de vous concentrer sur l'essentiel. Le matin, ouvrez les fenêtres, et profitez du chant des oiseaux.",
    cover: s3("accommodation-12-1.jpg"),
    location: "Ile de France - Ecouen",
    host_id: 9,
    price_per_night: 246,
    rating_avg: 5,
    ratings_count: 0,
    pictures: [s3("accommodation-12-1.jpg"), s3("accommodation-12-2.jpg"), s3("accommodation-12-3.jpg"), s3("accommodation-12-4.jpg"), s3("accommodation-12-5.jpg")],
    equipments: ["SDB", "Cuisine équipée", "Toilettes sèches", "Frigo", "Bouilloire"],
    tags: ["Forêt", "Nature", "Musée d'Ecouen"],
  },
  {
    id: "7cbb378e",
    slug: "grande-maison-proche-banlieue",
    title: "Grande Maison proche banlieue",
    description: "Vous chercher un endroit pour fêter un anniversaire entre amis tout en restant proche de Paris ? Ne cherchez plus ! Entièrement équipée, cette maison est l'endroit idéal pour se regrouper.",
    cover: s3("accommodation-13-2.jpg"),
    location: "Ile de France - Arnouville",
    host_id: 10,
    price_per_night: 266,
    rating_avg: 4,
    ratings_count: 0,
    pictures: [s3("accommodation-13-2.jpg"), s3("accommodation-13-3.jpg"), s3("accommodation-13-4.jpg"), s3("accommodation-13-5.jpg"), s3("accommodation-13-6.jpg")],
    equipments: ["SDB", "Cuisine équipée", "Frigo", "Bouilloire", "WIFI", "Télévision", "Cintres", "Équipements de base"],
    tags: ["Forêt", "Nature", "Grande maison"],
  },
  {
    id: "ba55a0cc",
    slug: "maison-t5-le-vesinet",
    title: "Maison T5 - Le Vésinet",
    description: "Maison T5. Idéale pour grands groupes. 45 minutes de Paris Saint-Lazare.",
    cover: s3("accommodation-14-1.jpg"),
    location: "Ile de France - Arnouville",
    host_id: 10,
    price_per_night: 91,
    rating_avg: 3,
    ratings_count: 0,
    pictures: [s3("accommodation-14-1.jpg"), s3("accommodation-14-2.jpg"), s3("accommodation-14-3.jpg"), s3("accommodation-14-4.jpg"), s3("accommodation-14-5.jpg")],
    equipments: ["Bouilloire", "SDB", "Cuisine équipée", "Frigo", "WIFI", "TV", "Cintres", "Four", "Micro-Ondes", "Parking"],
    tags: ["Nature", "Groupe", "Maison"],
  },
  {
    id: "1e181317",
    slug: "loft-de-luxe-a-la-defense",
    title: "Loft de Luxe à la Défense",
    description: "Si vous êtes à la recherche de l'endroit idéal pour poser vos valises entre deux rdvs d'affaire, ne cherchez plus. Notre loft est l'endroit idéal. En plein coeur de la Défense, il dispose également de tous les équipements pour que vous soyez comme chez vous.",
    cover: s3("accommodation-15-1.jpg"),
    location: "Ile de France - La Défense",
    host_id: 11,
    price_per_night: 240,
    rating_avg: 3,
    ratings_count: 0,
    pictures: [s3("accommodation-15-1.jpg"), s3("accommodation-15-2.jpg"), s3("accommodation-15-3.jpg"), s3("accommodation-15-4.jpg"), s3("accommodation-15-5.jpg")],
    equipments: ["Baie vitrée", "Télévision", "Four", "Frigo", "Wi-fi", "Micro-Ondes", "Parking"],
    tags: ["La Défense", "Loft", "Luxe"],
  },
  {
    id: "1e180563",
    slug: "charmant-apt-aux-portes-de-paris",
    title: "Charmant apt aux portes de Paris",
    description: "Ce charmant appartement offre des prestations de luxe, aux portes de Paris. À deux pas de la ligne 3, vous pourrez accéder à toutes les attractions touristiques dont vous avez toujours rêvées.",
    cover: s3("accommodation-16-1.jpg"),
    location: "Ile de France - Levallois",
    host_id: 11,
    price_per_night: 170,
    rating_avg: 4,
    ratings_count: 0,
    pictures: [s3("accommodation-16-1.jpg"), s3("accommodation-16-2.jpg"), s3("accommodation-16-3.jpg"), s3("accommodation-16-4.jpg"), s3("accommodation-16-5.jpg")],
    equipments: ["Télévision", "Four", "Frigo", "Hotte", "Wi-fi", "Micro-Ondes"],
    tags: ["Vue Parc", "Apt de Charme"],
  },
  {
    id: "2139a317",
    slug: "cheap-chambre-paris-20",
    title: "Cheap - Chambre Paris 20",
    description: "Cette chambre dispose de toutes les facilités nécessaires. Proche métro et commerces.",
    cover: s3("accommodation-17-1.jpg"),
    location: "Ile de France - Paris 20e",
    host_id: 5,
    price_per_night: 298,
    rating_avg: 2,
    ratings_count: 0,
    pictures: [s3("accommodation-17-1.jpg")],
    equipments: ["Bouilloire", "Wi-fi", "Micro-Ondes"],
    tags: ["Vue Parc", "Métros"],
  },
  {
    id: "6ff132c6",
    slug: "charmant-studio",
    title: "Charmant studio",
    description: "Ce studio décoré avec goût sera votre nid douillet après une longue journée passée à découvrir Paris.",
    cover: s3("accommodation-18-1.jpg"),
    location: "Ile de France - Paris 13e",
    host_id: 12,
    price_per_night: 250,
    rating_avg: 4,
    ratings_count: 0,
    pictures: [s3("accommodation-18-1.jpg"), s3("accommodation-18-2.jpg"), s3("accommodation-18-3.jpg")],
    equipments: ["Équipements de base", "Four", "Frigo", "Wi-fi", "Micro-Ondes"],
    tags: ["Studio", "Charmant", "13e"],
  },
  {
    id: "cb02d69b",
    slug: "magnifique-appartement-rivoli",
    title: "Magnifique appartement Rivoli",
    description: "Au coeur du quartier historique du Marais, cet appartement est idéal pour un couple à la découverte de Paris. Situé sur la rue de Rivoli, il est à 5 minutes du Louvre.",
    cover: s3("accommodation-19-1.jpg"),
    location: "Ile de France - Paris 13e",
    host_id: 1,
    price_per_night: 105,
    rating_avg: 4,
    ratings_count: 0,
    pictures: [s3("accommodation-19-1.jpg")],
    equipments: ["Wi-fi", "Équipements de base", "Micro-Ondes", "Frigo", "Baignoire"],
    tags: ["Louvre", "Marais", "Rivoli"],
  },

  // --------------------------------------------------------------------------
  // DEMO (not in the backend): 2 properties whose title gives the same slug as
  // "Appartement cosy" (c67ab8a7, the 1st one above).
  // The backend makes the slug from the title (slugify): no accents, lowercase,
  // anything other than a-z / 0-9 becomes "-". If the slug is already taken,
  // it adds -2, then -3... (ensureUniqueSlug; uniqueSlug in mock-api.ts does the same).
  // Their slugs are written here as the backend would give them, if these
  // properties were created after "Appartement cosy", in this order.
  // Photos: borrowed from other properties. Delete these 2 blocks when you no longer need them.
  // --------------------------------------------------------------------------
  {
    id: "de7a0001",
    // "Appartement cosy" → "appartement-cosy": already taken by c67ab8a7 → -2
    slug: "appartement-cosy-2",
    title: "Appartement cosy",
    description: "Même titre que l’appartement cosy de Paris 17e\u00a0: le slug «\u00a0appartement-cosy\u00a0» était déjà pris, ce logement a reçu «\u00a0appartement-cosy-2\u00a0».",
    cover: s3("accommodation-18-1.jpg"),
    location: "Auvergne-Rhône-Alpes - Lyon 2e",
    host_id: 13,
    price_per_night: 95,
    rating_avg: 0,
    ratings_count: 0,
    pictures: [s3("accommodation-18-1.jpg"), s3("accommodation-18-2.jpg"), s3("accommodation-18-3.jpg")],
    equipments: ["Wi-fi", "Frigo", "Micro-Ondes"],
    tags: ["Démo", "Slug"],
  },
  {
    id: "de7a0002",
    // "Appartement Cosy !" → capital letter and "!" removed → "appartement-cosy":
    // taken (c67ab8a7), "appartement-cosy-2" too (de7a0001) → -3
    slug: "appartement-cosy-3",
    title: "Appartement Cosy !",
    description: "Titre presque identique\u00a0: la majuscule et le «\u00a0!\u00a0» disparaissent dans le slug. «\u00a0appartement-cosy\u00a0» et «\u00a0appartement-cosy-2\u00a0» étant pris, ce logement a reçu «\u00a0appartement-cosy-3\u00a0».",
    cover: s3("accommodation-19-1.jpg"),
    location: "Provence-Alpes-Côte d’Azur - Marseille 7e",
    host_id: 13,
    price_per_night: 120,
    rating_avg: 0,
    ratings_count: 0,
    pictures: [s3("accommodation-19-1.jpg")],
    equipments: ["Wi-fi", "Baignoire"],
    tags: ["Démo", "Slug"],
  },
];

// ----------------------------------------------------------------------------
// Ratings and favorites: none, like the backend when it starts
// (example: { id: 1, property_id: "c67ab8a7", user_id: 14, score: 4, comment: "Très bien", created_at: "2026-11-20 10:00:00" })
// ----------------------------------------------------------------------------

/** Ratings given in mock mode (empty at start, kept in memory) */
export const ratings: MockRating[] = [];

/** Favorites of the mock (empty at start, kept in memory) */
export const favorites: MockFavorite[] = [];

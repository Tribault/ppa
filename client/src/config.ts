// App-wide feature switches, set at build time through Vite env variables.

// Catalog mode: the site is browse-only. Booking, the basket, signup and the
// login link are hidden. Admins can still sign in by going to /login directly.
export const CATALOG_MODE = import.meta.env.VITE_CATALOG_MODE === 'true'

// "Nouveautés" browse mode on the home page. Hidden for now: the landing page
// is the full catalog in alphabetical order. Set to true to bring it back.
export const SHOW_NEW_ARRIVALS = false

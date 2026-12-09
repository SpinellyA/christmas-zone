// Every page is prerendered to real HTML at build time unless its route group says otherwise:
// the public pages (landing, guest list, player cards, join) are, so links get proper previews and load fast;
// the private pages in (app) opt out and run in the browser behind the sign-in session (see src/routes/(app)/+layout.ts).
export const prerender = true;
export const trailingSlash = 'never';

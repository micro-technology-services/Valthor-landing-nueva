// WhatsApp CTAs go through Valthor's campaign link redirect
// (https://platform.valthor.app/c/{code}). The redirect counts the click,
// keeps gclid/gbraid/wbraid + utm_* of Google ad clicks (the browser appends
// the visitor's stored attribution to these links, see Analytics.astro) and
// opens wa.me with the message saved on the link in Valthor, plus its code, so
// the contact gets the link as its origin.
//
// Codes come from Vercel environment variables, read at build time:
//   PUBLIC_WA_LINK_DEFAULT          every WhatsApp CTA
//   PUBLIC_WA_LINK_<LOCATION>       optional, one location only. LOCATION is
//                                   the CTA's data-track-location in upper
//                                   case with "-" and "/" as "_", e.g.
//                                   PUBLIC_WA_LINK_FLOATING, PUBLIC_WA_LINK_HERO,
//                                   PUBLIC_WA_LINK_LANDING_RUBROS_GIMNASIOS.
// Empty = the current wa.me link, unchanged. See docs/tracking.md.

/** Origin + path of the redirect. The browser script decorates links that start with it. */
export const CAMPAIGN_LINK_PREFIX = 'https://platform.valthor.app/c/';

/** Same alphabet and length as valthor-core (src/modules/campaigns/domain/campaign-links.ts). */
const CODE = /^[ACDEFGHJKLMNPQRTUVWXY34679]{6}$/;

const env = (name: string): string | undefined => {
  const fromVite = (import.meta.env as Record<string, string | undefined>)[name];
  return (fromVite ?? process.env[name])?.trim() || undefined;
};

export const locationEnvName = (location: string) =>
  `PUBLIC_WA_LINK_${location.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '')}`;

const warned = new Set<string>();

/** The link code in a variable. Accepts the bare code or the full link pasted from Valthor. */
function codeFrom(name: string): string | undefined {
  const raw = env(name);
  if (!raw) return undefined;
  const code = raw.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop()!.toUpperCase();
  if (CODE.test(code)) return code;
  if (!warned.has(name)) {
    warned.add(name);
    console.warn(`[whatsapp] ${name}="${raw}" is not a Valthor link code (6 characters, e.g. K7M3QX). Ignored.`);
  }
  return undefined;
}

/**
 * Where a WhatsApp CTA points. `location` is its data-track-location.
 * `useDefault: false` skips PUBLIC_WA_LINK_DEFAULT (only a per-location code
 * applies), for CTAs whose prefilled text matters, like the tutorial gate.
 */
export function whatsappHref(location: string, fallback: string, { useDefault = true } = {}): string {
  const code = codeFrom(locationEnvName(location)) ?? (useDefault ? codeFrom('PUBLIC_WA_LINK_DEFAULT') : undefined);
  return code ? `${CAMPAIGN_LINK_PREFIX}${code}` : fallback;
}

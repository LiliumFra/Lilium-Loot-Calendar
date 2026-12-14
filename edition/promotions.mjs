// SPDX-License-Identifier: GPL-3.0-only
// Adapts promotion buckets and product link resolution from spin311,
// wxt-dev-wxt/entrypoints/utils/epicGames.ts. See NOTICE.md.
export const FEED = 'https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions';
export const HUB = 'https://store.epicgames.com/en-US/free-games';
const BASE = 'https://store.epicgames.com/en-US';
const array = value => Array.isArray(value) ? value : [];
function product(game) {
  const slug = [
    ...array(game.catalogNs?.mappings).map(x => x?.pageSlug),
    ...array(game.offerMappings).map(x => x?.pageSlug), game.productSlug
  ].map(x => typeof x === 'string' ? x.trim().replace(/^\/+|\/+$/g, '').split('/')[0] : '')
    .find(s => /^[a-z0-9][a-z0-9-]{0,119}$/i.test(s));
  if (!slug) return HUB;
  return BASE + (array(game.categories).some(x => x?.path === 'bundles') ? '/bundle/' : '/p/') + slug;
}
export function parseOffers(payload, now = Date.now()) {
  const source = payload?.data?.Catalog?.searchStore?.elements;
  if (!Array.isArray(source) || source.length > 1200 || !Number.isFinite(now)) throw new Error('Format not recognized');
  const results = new Map();
  for (const game of source) {
    if (!game || typeof game.title !== 'string' || !game.title.trim()) continue;
    const title = game.title.trim().slice(0, 160), link = product(game);
    const productId = typeof game.id === 'string' && game.id ? game.id.slice(0, 100) : link !== HUB ? link : title;
    for (const [future, field] of [[false,'promotionalOffers'], [true,'upcomingPromotionalOffers']]) {
      if (!future && (game.price?.totalPrice?.discountPrice !== 0 || !(game.price?.totalPrice?.originalPrice > 0))) continue;
      for (const promo of array(game.promotions?.[field]).flatMap(group => array(group?.promotionalOffers))) {
        if (promo?.discountSetting?.discountPercentage !== 0) continue;
        const start = Date.parse(promo.startDate), end = Date.parse(promo.endDate);
        if (!(start > 0 && end > start && end > now) || future !== (start > now)) continue;
        const key = JSON.stringify([productId,start,end]);
        results.set(key,{key,title,link,start,end,future});
      }
    }
  }
  return [...results.values()].sort((a,b)=>Number(a.future)-Number(b.future)||a.end-b.end||a.title.localeCompare(b.title));
}
function escapeIcs(s) {
  return s.replaceAll('\\','\\\\').replace(/\r\n|[\r\n]/g,'\\n').replaceAll(';','\\;').replaceAll(',','\\,');
}
function foldLine(line) {
  const e=new TextEncoder(), lines=[]; let current='', size=0;
  for(const c of line){
    const bytes=e.encode(c).length;
    if(size+bytes>75){lines.push(current); current=' '; size=1;}
    current+=c; size+=bytes;
  }
  lines.push(current);
  return lines.join('\r\n');
}
const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
export function calendar(offer, now=Date.now()) {
  // Alert at 1h before the last eligible moment, or now if less than 1h remains.
  if (!offer || typeof offer.title !== 'string' || !(offer.end > now)) throw new Error('Offer expired');
  const url=new URL(offer.link);
  if(url.origin!=='https://store.epicgames.com' || url.username || url.password) throw new Error('Invalid store URL');
  const start=Math.max(now,offer.end-3600000);
  const uid=encodeURIComponent(offer.key)+'@calendar.lilium';
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Lilium Labs//Loot Calendar//EN','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+stamp(now),'DTSTART:'+stamp(start),'DTEND:'+stamp(offer.end),
    'SUMMARY:'+escapeIcs('Termina el juego gratis: '+offer.title),'URL:'+url.href,
    'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:'+escapeIcs('Termina pronto: '+offer.title),'END:VALARM',
    'END:VEVENT','END:VCALENDAR','']
    .map(foldLine).join('\r\n');
}

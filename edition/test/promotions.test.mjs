import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOffers,calendar,HUB} from '../promotions.mjs';
const now=Date.parse('2026-12-14T05:00:00Z');
const iso=h=>new Date(now+h*3600000).toISOString();
const wrap=elements=>({data:{Catalog:{searchStore:{elements}}}});
const promo=(from,to,discountPercentage=0)=>({startDate:iso(from),endDate:iso(to),discountSetting:{discountPercentage}});
const game=(id,title,slug,current=[],future=[],price=0,originalPrice=800)=>({id,title,productSlug:slug,
 price:{totalPrice:{discountPrice:price,originalPrice}},promotions:{promotionalOffers:[{promotionalOffers:current}],upcomingPromotionalOffers:[{promotionalOffers:future}]}});
test('lists true limited current promotions and preserves another offer with the same title',()=>{
 const a=game('1','Mismo nombre','game-one/home',[promo(-2,2),promo(-2,2)]);
 const b=game('2','Mismo nombre','game-two',[],[promo(2,8)]);
 const c=game('3','No es gratis','paid',[promo(-2,3)],[],500);
 const d=game('4','Gratis permanente','free',[promo(-1,2)],[],0,0);
 const e=game('5','Acabó','ended',[promo(-1,0)]);
 const rows=parseOffers(wrap([a,b,c,d,e]),now);
 assert.deepEqual(rows.map(x=>[x.title,x.future,x.link]),[['Mismo nombre',false,'https://store.epicgames.com/en-US/p/game-one'],['Mismo nombre',true,'https://store.epicgames.com/en-US/p/game-two']]);
});
test('blocks malformed catalog; untrusted links fall back to the official hub',()=>{
 assert.throws(()=>parseOffers({}),/Format/);
 const rows=parseOffers(wrap([game('1','Ejemplo','javascript:alert(1)',[promo(-1,2)])]),now);
 assert.equal(rows[0].link,HUB);
 assert.throws(()=>calendar({...rows[0],link:'https://evil.invalid'},now),/Invalid/);
});
test('calendar uses UTC, escapes CRLF and caps UTF-8 lines to 75 octets',()=>{
 const [offer]=parseOffers(wrap([game('1',('Áña 🐈 '.repeat(19))+';\r\nATTENDEE:fake','uno',[promo(-1,2)])]),now);
 const file=calendar(offer,now); const unfolded=file.replace(/\r\n /g,'');
 assert.match(unfolded,/DTSTART:20261214T060000Z\r\nDTEND:20261214T070000Z/);
 assert.match(unfolded,/TRIGGER:PT0S/);
 assert.ok(!unfolded.includes('\r\nATTENDEE:'));
 assert.ok(file.split('\r\n').every(x=>Buffer.byteLength(x)<=75));
 assert.throws(()=>calendar(offer,offer.end),/expired/);
});

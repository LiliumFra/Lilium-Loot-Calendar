import {FEED, HUB, parseOffers, calendar} from './promotions.mjs';
const ext=globalThis.browser ?? globalThis.chrome;
const form=document.querySelector('#lookup'), region=document.querySelector('#country');
const status=document.querySelector('#status'), list=document.querySelector('#offers'), submit=form.querySelector('button');
const host=new URL(FEED).origin+'/*';
const formatter=new Intl.DateTimeFormat('es',{dateStyle:'medium',timeStyle:'short'});
let downloadUrl;
function show(offers){
  list.replaceChildren();
  for(const offer of offers){
    const li=document.createElement('li'), title=document.createElement('strong'), when=document.createElement('p');
    title.textContent=offer.title;
    when.textContent=(offer.future?'Próximo · ':'Disponible según el catálogo · ')+'termina el '+formatter.format(offer.end);
    const link=document.createElement('a');
    link.href=offer.link; link.textContent=offer.link===HUB?'Ver ofertas oficiales':'Ver ficha oficial';
    link.target='_blank'; link.rel='noopener noreferrer';
    const save=document.createElement('button');save.type='button';save.textContent='Añadir al calendario';
    save.addEventListener('click',()=>{
      try{
        if(downloadUrl) URL.revokeObjectURL(downloadUrl);
        downloadUrl=URL.createObjectURL(new Blob([calendar(offer)],{type:'text/calendar;charset=utf-8'}));
        const a=document.createElement('a');a.href=downloadUrl; a.download='juego-gratis.ics';a.click();
        status.textContent='Archivo .ics creado. Ábrelo en tu calendario para añadir el evento.';
      }catch{status.textContent='La oferta ya no admite recordatorios. Consulta la tienda.';}
    });
    li.append(title,when,save,link);list.append(li);
  }
}
form.addEventListener('submit',async event=>{
  event.preventDefault();
  submit.disabled=true; list.replaceChildren(); status.textContent='Consultando el catálogo público…';
  try{
    if(!await ext.permissions.request({origins:[host]})){
      status.textContent='Permiso no concedido. Puedes abrir la tienda oficial abajo.';
      return;
    }
    const url=new URL(FEED);
    url.search=new URLSearchParams({locale:'es-ES',country:region.value,allowCountries:region.value});
    const r=await fetch(url,{credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(!r.ok) throw new Error('Store unavailable');
    const offers=parseOffers(await r.json());
    show(offers);
    status.textContent=offers.length?offers.length+' ofertas encontradas. Horarios en tu zona local.':'El catálogo no muestra ofertas compatibles en esta región.';
  }catch{status.textContent='No se pudo verificar el catálogo. Abre Epic abajo para consultar directamente.';}
  finally{submit.disabled=false;}
});

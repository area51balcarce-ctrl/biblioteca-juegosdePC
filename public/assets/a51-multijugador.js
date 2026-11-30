(() => {
'use strict';
const $=id=>document.getElementById(id);
let games=[],page=0;
const size=30;
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const sources=[
 ['Steam','https://store.steampowered.com/search/?term='],
 ['PCGamingWiki','https://www.pcgamingwiki.com/w/index.php?search='],
 ['ModDB','https://www.moddb.com/search?q=']
];
function render(){
 const q=normalize($('filter').value.trim());
 const filtered=games.filter(g=>normalize(g.name).includes(q));
 const pages=Math.max(1,Math.ceil(filtered.length/size));
 page=Math.min(page,pages-1);
 const fragment=document.createDocumentFragment();
 for(const g of filtered.slice(page*size,(page+1)*size)){
  const tr=document.createElement('tr');
  const name=document.createElement('td');name.textContent=g.name;
  const state=document.createElement('td');state.textContent='Sin verificar';
  const actions=document.createElement('td');
  for(const [label,url] of sources){
   const a=document.createElement('a');a.textContent='Buscar en '+label;
   a.href=url+encodeURIComponent(g.name.trim());a.target='_blank';a.rel='noopener noreferrer';actions.append(a);
  }
  tr.append(name,state,actions);fragment.append(tr);
 }
 $('rows').replaceChildren(fragment);
 $('count').textContent=filtered.length+' juegos · Página '+(page+1)+' de '+pages;
 $('prev').disabled=page===0;$('next').disabled=page>=pages-1;
}
async function load(){
 $('reload').disabled=true;$('app').hidden=true;$('status').textContent='Cargando catálogo…';
 try{
  const result=[];const limit=500;
  for(let offset=0;;offset+=limit){
   const {data,error}=await A51_CLIENT.from('products').select('id,name').order('name').order('id').range(offset,offset+limit-1);
   if(error)throw error;
   if(!Array.isArray(data))throw new Error('Respuesta inválida');
   result.push(...data.filter(g=>typeof g.name==='string'&&g.name.trim()));
   if(data.length<limit)break;
  }
  games=result;page=0;render();$('app').hidden=false;
  $('status').textContent='Catálogo cargado. Las búsquedas se abren por nombre; los resultados requieren revisión manual.';
 }catch(e){$('status').textContent='No se pudo cargar el catálogo. '+(e.message||'Error desconocido');$('app').hidden=false;}
 finally{$('reload').disabled=false;}
}
async function init(){
 try{
  const session=await a51_requireSession();if(!session)return;
  const admin=await a51_getCurrentAdmin();
  if(!admin||admin.role!=='admin'){$('status').textContent='Acceso exclusivo para administradores.';return;}
  $('filter').addEventListener('input',()=>{page=0;render();});
  $('prev').addEventListener('click',()=>{page=Math.max(0,page-1);render();});
  $('next').addEventListener('click',()=>{page++;render();});
  $('reload').addEventListener('click',load);
  await load();
 }catch(e){$('status').textContent='No se pudo comprobar la sesión.';}
}
init();
})();
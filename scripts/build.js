const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const publicDir = path.join(root, 'public');
const distDir = path.join(root, 'dist');
const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('\nERROR DE CONFIGURACION: faltan SUPABASE_URL y/o SUPABASE_ANON_KEY.');
  console.error('Cargalas en Vercel > Project > Settings > Environment Variables y volve a desplegar.\n');
  process.exit(1);
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.cpSync(publicDir, distDir, { recursive: true });
const config = `// Generado automaticamente durante el deploy.\nwindow.A51_SUPABASE_URL=${JSON.stringify(SUPABASE_URL)};\nwindow.A51_SUPABASE_ANON_KEY=${JSON.stringify(SUPABASE_ANON_KEY)};\n`;
fs.mkdirSync(path.join(distDir, 'assets'), { recursive: true });
fs.writeFileSync(path.join(distDir, 'assets', 'config.js'), config);
console.log('Build completo: carpeta dist creada correctamente.');

/* AREA 51 — prueba aislada de búsqueda de imágenes, solo en esta rama Preview.
   Sólo añade referencias temporales al HTML generado en Preview; no escribe en Supabase.
   La clave se usa exclusivamente en solicitudes del servidor a SteamGridDB. */
if (process.env.VERCEL_ENV === 'preview' &&
    process.env.VERCEL_GIT_COMMIT_REF === 'preview-portadas-completo-20261227') {
  (async function runCoverBatch() {
    const previewPath=path.join(distDir,'biblioteca-preview.html');
    const rawHtml=fs.readFileSync(previewPath,'utf8');
    const jsonData = id => JSON.parse(rawHtml.match(new RegExp('<script id="'+id+'" type="application/json">([\\s\\S]*?)<\\/script>'))[1]);
    const titles=jsonData('catalog-data');
    const archived=jsonData('cover-data');
    const seed=[{"title":"3on3 FreeStyle: Rebound","status":"candidatos_para_revision","game":{"id":5261983,"name":"3on3 FreeStyle: Rebound","verified":true},"candidateCount":5,"candidates":[{"id":317750,"width":600,"height":900,"style":"alternate","source":"https://www.steamgriddb.com/grid/317750","image":"https://cdn2.steamgriddb.com/grid/ecbc8163c6c43c9b2345a5a9107c417e.png","author":"RyanKetchum"}]},{"title":"7 Days Blood Moons","status":"candidatos_para_revision","game":{"id":5447071,"name":"7 Days Blood Moons","verified":true},"candidateCount":1,"candidates":[{"id":662464,"width":600,"height":900,"style":"alternate","source":"https://www.steamgriddb.com/grid/662464","image":"https://cdn2.steamgriddb.com/grid/d04caa41cbed8bfa6a9edb8da59e16f0.png","author":"MrDeKat"}]},{"title":"60 Seconds! Reatomized","status":"candidatos_para_revision","game":{"id":5245413,"name":"60 Seconds! Reatomized","verified":true},"candidateCount":24,"candidates":[{"id":585359,"width":600,"height":900,"style":"alternate","source":"https://www.steamgriddb.com/grid/585359","image":"https://cdn2.steamgriddb.com/grid/18b4836dc0e081848143685cdb0f1560.png","author":"PanPawlik"}]},{"title":"A Little to the Left","status":"candidatos_para_revision","game":{"id":5287242,"name":"A Little to the Left","verified":true},"candidateCount":39,"candidates":[{"id":730920,"width":600,"height":900,"style":"alternate","source":"https://www.steamgriddb.com/grid/730920","image":"https://cdn2.steamgriddb.com/grid/003a2929fa2dd28f0e5a0bbc981a208f.png","author":"r_dsgnd"}]},{"title":"A Plague Tale: Innocence","status":"candidatos_para_revision","game":{"id":23490,"name":"A Plague Tale: Innocence","verified":true},"candidateCount":50,"candidates":[{"id":86773,"width":600,"height":900,"style":"alternate","source":"https://www.steamgriddb.com/grid/86773","image":"https://cdn2.steamgriddb.com/grid/e12999c8d752abf6f612f729e4800e77.png","author":"Morente"}]},{"title":"A Plague Tale: Requiem","status":"candidatos_para_revision","game":{"id":5287667,"name":"A Plague Tale: Requiem","verified":true},"candidateCount":50,"candidates":[{"id":653737,"width":600,"height":900,"style":"alternate","source":"https://www.steamgriddb.com/grid/653737","image":"https://cdn2.steamgriddb.com/grid/d35e35d7ff517c25fd855cf08bc95d3c.jpg","author":"Kumiho"}]},{"title":"A Promise Best Left Unkept","status":"sin_portada_600x900","game":{"id":5376647,"name":"A Promise Best Left Unkept","verified":true},"candidateCount":0,"candidates":[]},{"title":"A Quiet Place: The Road Ahead","status":"candidatos_para_revision","game":{"id":5455349,"name":"A Quiet Place: The Road Ahead","verified":true},"candidateCount":6,"candidates":[{"id":713702,"width":600,"height":900,"style":"alternate","source":"https://www.steamgriddb.com/grid/713702","image":"https://cdn2.steamgriddb.com/grid/3544ab420bc3671373195bc5148d2e28.jpg","author":"r_dsgnd"}]},{"title":"A Way Out","status":"candidatos_para_revision","game":{"id":5245775,"name":"A Way Out","verified":true},"candidateCount":50,"candidates":[{"id":38323,"width":600,"height":900,"style":"alternate","source":"https://www.steamgriddb.com/grid/38323","image":"https://cdn2.steamgriddb.com/grid/b4049e3fde920ab9e5af9f47b292a6c5.png","author":"Glasses Freek"}]},{"title":"Absolum","status":"candidatos_para_revision","game":{"id":5480850,"name":"Absolum","verified":true},"candidateCount":40,"candidates":[{"id":565293,"width":600,"height":900,"style":"alternate","source":"https://www.steamgriddb.com/grid/565293","image":"https://cdn2.steamgriddb.com/grid/976699af1e3341cc7e924bea66905c0b.png","author":"r_dsgnd"}]}];
    const completed=new Set(seed.map(entry=>entry.title));
    const pilotTitles=titles.filter(title=>!Object.hasOwn(archived,title)&&!completed.has(title));
    const key = process.env.STEAMGRIDDB_API_KEY;
    const endpoint = 'https://www.steamgriddb.com/api/v2';
    const report = { scope: 'preview', target: '600x900', totalTitles:titles.length, archivedCount:Object.keys(archived).length, previousResults:seed.length, newRequests:pilotTitles.length, results:seed.slice(),
      note: 'Metadatos de candidatos para revisión informativa. Se muestran referencias remotas de candidatos sólo en esta vista previa informativa. No se guardan imágenes ni se acredita permiso de uso comercial.' };
    const normal = value => String(value ?? '').replace(/[™®©]/g,'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
    const cleanText = value => typeof value === 'string' ? value.slice(0,150) : null;
    let halt = key ? null : 'API_KEY_NO_DISPONIBLE';
    const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
    let nextRequestTime=Date.now(), requests=0, consecutiveErrors=0, completedCount=0;
    const begin=Date.now();
    async function request(subpath) {
      // A shared throttle keeps the request cadence bounded even with multiple workers.
      const slot=Math.max(Date.now(),nextRequestTime);nextRequestTime=slot+450;
      await sleep(Math.max(0,slot-Date.now()));
      if(halt)throw Error(halt);
      if(Date.now()-begin>15*60*1000){halt='LIMITE_DE_TIEMPO';throw Error(halt);}
      requests++;
      let response;
      try { response = await fetch(endpoint + subpath, {
        headers: { Authorization: 'Bearer '+key, Accept: 'application/json' },
        signal: AbortSignal.timeout(10000), redirect: 'error'
      }); } catch { if(++consecutiveErrors>=5)halt='ERRORES_CONSECUTIVOS';throw new Error('ERROR_RED_O_TIMEOUT'); }
      if (!response.ok) {
        if ([401,403,429].includes(response.status)) halt = 'HTTP_'+response.status;
        else if(response.status>=500 && ++consecutiveErrors>=5)halt='ERRORES_CONSECUTIVOS';
        if (response.status === 404) return [];
        throw new Error('HTTP_'+response.status);
      }
      consecutiveErrors=0;
      let result;
      try { result = await response.json(); } catch { throw new Error('RESPUESTA_NO_JSON'); }
      if (result.success !== true || !Array.isArray(result.data)) throw new Error('RESPUESTA_NO_VALIDA');
      return result.data;
    }
    function safeCandidate(g) {
      return Number.isSafeInteger(g.id) && Number(g.width) === 600 && Number(g.height) === 900
        && g.nsfw !== true && g.humor !== true && g.epilepsy !== true
        && (!g.mime || ['image/png','image/jpeg','image/webp'].includes(g.mime));
    }
    function imageMeta(value){
      if(typeof value!=='string')return {type:typeof value};
      try{const u=new URL(value);return {protocol:u.protocol,host:u.hostname,extension:u.pathname.match(/\.[a-zA-Z0-9]{2,5}$/)?.[0]||null,queryKeys:[...u.searchParams.keys()]};}catch{return {type:'invalid-url'};}
    }
    function allowedImage(value) {
      if (typeof value !== 'string') return null;
      try {
        const u = new URL(value);
        if (u.protocol!=='https:' || u.username || u.password || u.hash || u.port) return null;
        const host=u.hostname.toLowerCase();
        const direct=host==='steamgriddb.com'||host.endsWith('.steamgriddb.com')||host==='steamgriddb.s3.amazonaws.com'||
          (host==='s3.amazonaws.com' && u.pathname.startsWith('/steamgriddb/'));
        if (!direct) return null;
        for(const [k,v] of u.searchParams)if(!['v','width','height','size','format','quality','w','h'].includes(k)||!/^[-a-zA-Z0-9_.]{1,40}$/.test(v))return null;
        return u.href;
      } catch { return null; }
    }
    // Preserve catalog order in the report regardless of completion order.
    const newEntries=pilotTitles.map(title=>({title,status:'pendiente'}));
    report.results.push(...newEntries);
    async function scan(entry) {
      const title=entry.title;
      if(halt){entry.status='omitido';entry.reason=halt;return;}
      try {
        const games = await request('/search/autocomplete/'+encodeURIComponent(title));
        const exact = games.filter(g => Number.isSafeInteger(g.id) && normal(g.name) === normal(title));
        const unique = [...new Map(exact.map(g => [g.id,g])).values()];
        if (unique.length !== 1) {
          entry.status = unique.length ? 'ambiguo' : 'sin_coincidencia';
          entry.matches = games.slice(0,4).map(g => ({id: Number.isSafeInteger(g.id) ? g.id : null,name:cleanText(g.name)}));
          return;
        }
        const game = unique[0];
        entry.game = {id:game.id,name:cleanText(game.name),verified:game.verified === true};
        if(!entry.game.verified){entry.status='coincidencia_no_verificada';return;}
        const grids = await request('/grids/game/'+game.id+'?dimensions=600x900&types=static&nsfw=false&humor=false&epilepsy=false');
        const valid = grids.filter(safeCandidate);
        entry.candidateCount = valid.length;
        entry.candidates = valid.filter(g=>allowedImage(g.url)||allowedImage(g.thumb)).sort((a,b)=>(Number(b.score)||0)-(Number(a.score)||0)).slice(0,1).map(g=>({
          id:g.id, width:Number(g.width),height:Number(g.height),style:cleanText(g.style),score: Number.isFinite(g.score) ? g.score : null,
          author:cleanText(g.author?.name), source:'https://www.steamgriddb.com/grid/'+g.id, image:allowedImage(g.url) || allowedImage(g.thumb)
        }));
        entry.status = entry.candidates.length ? 'candidatos_para_revision' : valid.length ? 'sin_referencia_valida' : 'sin_portada_600x900';
      } catch(error) {
        entry.status = 'error'; entry.reason = /^(HTTP_\d+|ERROR_RED_O_TIMEOUT|RESPUESTA_NO_JSON|RESPUESTA_NO_VALIDA|ERRORES_CONSECUTIVOS|LIMITE_DE_TIEMPO)$/.test(error.message) ? error.message : 'ERROR_CONTROLADO';
      }
    }
    let cursor=0;
    async function worker(){
      while(cursor<newEntries.length){
        const item=newEntries[cursor++];
        await scan(item);
        completedCount++;
        if(completedCount%25===0||completedCount===newEntries.length)console.log('AREA51 portadas: '+completedCount+'/'+newEntries.length+' títulos procesados; '+requests+' consultas; '+(halt?'detenido por '+halt:'en curso'));
      }
    }
    await Promise.all(Array.from({length:3},worker));
    report.requests=requests;report.halt=halt;report.completed=completedCount;
    report.summary = report.results.reduce((acc,item)=>{acc[item.status]=(acc[item.status]||0)+1;return acc;},{});

    const candidateMap = Object.fromEntries(report.results.filter(e=>e.status==='candidatos_para_revision' && e.game?.verified).map(e=>{
      const c=e.candidates.find(item=>item.image);
      return [e.title, c ? {image:c.image,source:c.source,id:c.id} : null];
    }).filter(([,c])=>c));
    // Comprobar desde el servidor si las referencias responden como imágenes,
    // sin enviar la clave ni descargar los archivos.
    const candidateEntries=Object.entries(candidateMap);
    const sample=candidateEntries.filter((_,index)=>index%Math.max(1,Math.floor(candidateEntries.length/12))===0).slice(0,12);
    const checks=await Promise.all(sample.map(async ([title,c])=>{
      try {
        const response=await fetch(c.image,{method:'HEAD',redirect:'error',signal:AbortSignal.timeout(8000)});
        return {title,http:response.status,imageType:response.headers.get('content-type')?.split(';')[0] || null};
      } catch { return {title,http:null,imageType:null}; }
    }));
    report.preview = { linked:Object.keys(candidateMap).length, headChecks:checks };
    let html=rawHtml;
    const replace=(from,to)=>{if(!html.includes(from))throw Error('plantilla no coincide');html=html.replace(from,to)};
    const data=JSON.stringify(candidateMap).replace(/</g,'\\u003c');
    replace('<script>\n\'use strict\';','<script id="pilot-cover-data" type="application/json">'+data+'</script>\n<script>\n\'use strict\';');
    replace('  const index = titles.map', `  const pilot = new Map(Object.entries(JSON.parse($('pilot-cover-data').textContent)).filter(([title,record])=>titles.includes(title)&&!covers.has(title)&&typeof record?.image==='string'));
  const archivedCount=covers.size;
  for(const [title,record] of pilot)covers.set(title,record.image);
  const index = titles.map`);
    replace("covers.size+' títulos con portada archivada · '+(titles.length-covers.size)+' pendientes'","archivedCount+' portadas archivadas · '+pilot.size+' candidatas SteamGridDB (revisión) · '+(titles.length-covers.size)+' pendientes'");
    replace('Imágenes reutilizadas del archivo anterior para revisión.','Portadas archivadas y candidatas de SteamGridDB para revisión visual; no autorizadas para publicación comercial.');
    replace('<option value="with">Con portada</option>','<option value="with">Con portada</option><option value="pilot">Candidatas SteamGridDB</option>');
    replace("(filter==='all'||(filter==='with'?covers.has(item.title):!covers.has(item.title)))","(filter==='all'||(filter==='with'?covers.has(item.title):filter==='pilot'?pilot.has(item.title):!covers.has(item.title)))");
    replace('card.append(cover,name);return card;',`card.append(cover,name);
    if(pilot.has(title)){
      const sourceLink=document.createElement('a');sourceLink.className='candidate-source';sourceLink.textContent='Candidata · SteamGridDB ↗';
      sourceLink.href=pilot.get(title).source;sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';
      sourceLink.setAttribute('aria-label','Revisar portada candidata de '+title+' en SteamGridDB');
      card.append(sourceLink);
    }
    return card;`);
    replace('</style>','.candidate-source{display:block;padding:0 12px 10px;color:#a9dba0;font-size:10px;line-height:1.3}.candidate-source:hover{text-decoration:underline}.list .candidate-source{padding:8px 10px;flex-shrink:0}@media(max-width:480px){.candidate-source{padding:0 9px 8px;font-size:9px}.list .candidate-source{white-space:normal;max-width:95px}}\n</style>');
    fs.writeFileSync(previewPath,html,'utf8');
    fs.writeFileSync(path.join(distDir,'preview-portadas-informe.json'),JSON.stringify(report,null,2)+'\n','utf8');
    const without=report.results.filter(item=>!Object.hasOwn(candidateMap,item.title)).map(item=>({title:item.title,status:item.status,reason:item.reason}));
    const summary={total:titles.length,archived:Object.keys(archived).length,candidates:Object.keys(candidateMap).length,missing:titles.length-Object.keys(archived).length-Object.keys(candidateMap).length,newQueries:pilotTitles.length,requests,halt,results:report.summary,headSample:checks,without};
    fs.writeFileSync(path.join(distDir,'preview-portadas-resumen.json'),JSON.stringify(summary,null,2)+'\n','utf8');
    console.log('AREA51 lote final SteamGridDB: '+JSON.stringify({archived:summary.archived,candidates:summary.candidates,missing:summary.missing,results:summary.results,halt}));
  })().catch(()=>{console.error('AREA51: fallo en prueba de portadas, galería sin cambios.');});
}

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
    process.env.VERCEL_GIT_COMMIT_REF === 'preview-portadas-piloto-20261227') {
  (async function runCoverPilot() {
    const pilotTitles = ["3on3 FreeStyle: Rebound","7 Days Blood Moons","60 Seconds! Reatomized","A Little to the Left","A Plague Tale: Innocence","A Plague Tale: Requiem","A Promise Best Left Unkept","A Quiet Place: The Road Ahead","A Way Out","Absolum"];
    const key = process.env.STEAMGRIDDB_API_KEY;
    const endpoint = 'https://www.steamgriddb.com/api/v2';
    const report = { scope: 'preview', target: '600x900', tested: pilotTitles.length, results: [],
      note: 'Metadatos de candidatos para revisión informativa. Se muestran referencias remotas de candidatos sólo en esta vista previa informativa. No se guardan imágenes ni se acredita permiso de uso comercial.' };
    const normal = value => String(value ?? '').replace(/[™®©]/g,'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
    const cleanText = value => typeof value === 'string' ? value.slice(0,150) : null;
    let halt = key ? null : 'API_KEY_NO_DISPONIBLE';
    const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
    async function request(subpath) {
      await sleep(450);
      let response;
      try { response = await fetch(endpoint + subpath, {
        headers: { Authorization: 'Bearer '+key, Accept: 'application/json' },
        signal: AbortSignal.timeout(10000), redirect: 'error'
      }); } catch { throw new Error('ERROR_RED_O_TIMEOUT'); }
      if (!response.ok) {
        if ([401,403,429].includes(response.status)) halt = 'HTTP_'+response.status;
        if (response.status === 404) return [];
        throw new Error('HTTP_'+response.status);
      }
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
    const priorIds = {"3on3 FreeStyle: Rebound":317750,"7 Days Blood Moons":662464,"60 Seconds! Reatomized":585359,"A Little to the Left":730920,"A Plague Tale: Innocence":86773,"A Plague Tale: Requiem":653737,"A Quiet Place: The Road Ahead":713702,"A Way Out":38323,"Absolum":565293};
    for (const title of pilotTitles) {
      const entry = {title,status:'pendiente'};
      report.results.push(entry);
      if (halt) { entry.status = 'omitido'; entry.reason = halt; continue; }
      try {
        const games = await request('/search/autocomplete/'+encodeURIComponent(title));
        const exact = games.filter(g => Number.isSafeInteger(g.id) && normal(g.name) === normal(title));
        const unique = [...new Map(exact.map(g => [g.id,g])).values()];
        if (unique.length !== 1) {
          entry.status = unique.length ? 'ambiguo' : 'sin_coincidencia';
          entry.matches = games.slice(0,4).map(g => ({id: Number.isSafeInteger(g.id) ? g.id : null,name:cleanText(g.name)}));
          continue;
        }
        const game = unique[0];
        entry.game = {id:game.id,name:cleanText(game.name),verified:game.verified === true};
        const grids = await request('/grids/game/'+game.id+'?dimensions=600x900&types=static&nsfw=false&humor=false&epilepsy=false');
        const valid = grids.filter(safeCandidate);
        entry.candidateCount = valid.length;
        entry.candidates = valid.sort((a,b)=>Number(b.id===priorIds[title])-Number(a.id===priorIds[title])||(Number(b.score)||0)-(Number(a.score)||0)).slice(0,3).map(g=>({
          id:g.id, width:Number(g.width),height:Number(g.height),style:cleanText(g.style),score: Number.isFinite(g.score) ? g.score : null,
          author:cleanText(g.author?.name), source:'https://www.steamgriddb.com/grid/'+g.id, image:allowedImage(g.url) || allowedImage(g.thumb), imageMeta:{url:imageMeta(g.url),thumb:imageMeta(g.thumb)}
        }));
        entry.status = valid.length ? 'candidatos_para_revision' : 'sin_portada_600x900';
      } catch(error) {
        entry.status = 'error'; entry.reason = /^(HTTP_\d+|ERROR_RED_O_TIMEOUT|RESPUESTA_NO_JSON|RESPUESTA_NO_VALIDA)$/.test(error.message) ? error.message : 'ERROR_CONTROLADO';
      }
    }
    report.summary = report.results.reduce((acc,item)=>{acc[item.status]=(acc[item.status]||0)+1;return acc;},{});

    const candidateMap = Object.fromEntries(report.results.filter(e=>e.status==='candidatos_para_revision' && e.game?.verified).map(e=>{
      const c=e.candidates.find(item=>item.image);
      return [e.title, c ? {image:c.image,source:c.source,id:c.id} : null];
    }).filter(([,c])=>c));
    // Comprobar desde el servidor si las referencias responden como imágenes,
    // sin enviar la clave ni descargar los archivos.
    const checks=await Promise.all(Object.entries(candidateMap).map(async ([title,c])=>{
      try {
        const response=await fetch(c.image,{method:'HEAD',redirect:'error',signal:AbortSignal.timeout(8000)});
        return {title,http:response.status,imageType:response.headers.get('content-type')?.split(';')[0] || null};
      } catch { return {title,http:null,imageType:null}; }
    }));
    report.preview = { linked:Object.keys(candidateMap).length, headChecks:checks };
    const previewPath=path.join(distDir,'biblioteca-preview.html');
    let html=fs.readFileSync(previewPath,'utf8');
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
    fs.writeFileSync(path.join(distDir,'preview-portadas-piloto.json'),JSON.stringify(report,null,2)+'\n','utf8');
    console.log('AREA51 piloto SteamGridDB: '+JSON.stringify(report.summary));
  })().catch(()=>{console.error('AREA51: fallo en prueba de portadas, galería sin cambios.');});
}

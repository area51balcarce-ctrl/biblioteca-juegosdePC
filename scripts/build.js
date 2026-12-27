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
   No modifica la galería, no descarga imágenes, no escribe en Supabase.
   La clave se usa exclusivamente en solicitudes del servidor a SteamGridDB. */
if (process.env.VERCEL_ENV === 'preview' &&
    process.env.VERCEL_GIT_COMMIT_REF === 'preview-portadas-piloto-20261227') {
  (async function runCoverPilot() {
    const pilotTitles = ["3on3 FreeStyle: Rebound","7 Days Blood Moons","60 Seconds! Reatomized","A Little to the Left","A Plague Tale: Innocence","A Plague Tale: Requiem","A Promise Best Left Unkept","A Quiet Place: The Road Ahead","A Way Out","Absolum"];
    const key = process.env.STEAMGRIDDB_API_KEY;
    const endpoint = 'https://www.steamgriddb.com/api/v2';
    const report = { scope: 'preview', target: '600x900', tested: pilotTitles.length, results: [],
      note: 'Metadatos de candidatos para revisión informativa. No se descargó ni publicó ninguna imagen. La coincidencia de nombre no acredita derechos de uso.' };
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
        entry.candidates = valid.sort((a,b)=>(Number(b.score)||0)-(Number(a.score)||0)).slice(0,3).map(g=>({
          id:g.id, width:Number(g.width),height:Number(g.height),style:cleanText(g.style),score: Number.isFinite(g.score) ? g.score : null,
          author:cleanText(g.author?.name), source:'https://www.steamgriddb.com/grid/'+g.id
        }));
        entry.status = valid.length ? 'candidatos_para_revision' : 'sin_portada_600x900';
      } catch(error) {
        entry.status = 'error'; entry.reason = /^(HTTP_\d+|ERROR_RED_O_TIMEOUT|RESPUESTA_NO_JSON|RESPUESTA_NO_VALIDA)$/.test(error.message) ? error.message : 'ERROR_CONTROLADO';
      }
    }
    report.summary = report.results.reduce((acc,item)=>{acc[item.status]=(acc[item.status]||0)+1;return acc;},{});
    fs.writeFileSync(path.join(distDir,'preview-portadas-piloto.json'),JSON.stringify(report,null,2)+'\n','utf8');
    console.log('AREA51 piloto SteamGridDB: '+JSON.stringify(report.summary));
  })().catch(()=>{console.error('AREA51: fallo en prueba de portadas, galería sin cambios.');});
}

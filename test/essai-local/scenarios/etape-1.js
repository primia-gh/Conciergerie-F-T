const R=process.cwd();
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1600,height:950},locale:'fr-FR'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push('PAGE '+String(e).slice(0,200)));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,200))});
await p.goto('http://localhost:3000/login',{waitUntil:'networkidle'});
await p.fill('input[type=email]','gerant@exemple.fr');await p.fill('input[type=password]','essai-local');await p.click('button[type=submit]');
await p.waitForURL('**/admin/**',{timeout:60000}).catch(e=>console.log('pas de redirection',p.url()));
console.log('apres connexion:',p.url());
for(const u of ['/admin/dashboard','/admin/calendrier','/admin/menages','/admin/menages/equipe','/admin/incidents','/admin/pilotage','/admin/stocks','/admin/facturation','/admin/facturation/reglages','/admin/fiches']){
  const r=await p.goto('http://localhost:3000'+u,{waitUntil:'networkidle',timeout:90000});
  const h1=await p.locator('h1').first().textContent().catch(()=>null);
  console.log(u,r.status(),'|',h1,'|',(await p.locator('body').innerText()).includes('Un imprévu')?'ERREUR AFFICHEE':'');
}
await c.storageState({path:'session.json'});console.log(errs.slice(0,8));await b.close();})();

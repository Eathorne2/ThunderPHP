'use strict';
types.loop=['Loop','fork','#aa79f4',{repeat:'Count',count:'3',array:'users',item:'user',index:'index',key:'key',sample:''}];
modes.view.splice(1,0,'loop');

function loopProps(n,k,v){
 if(k==='repeat')return chooseField(k,'Repeat',v,[['Count','Fixed count'],['Array','For each item']]);
 const array=n.p.repeat==='Array';
 if(k==='count'&&array||!array&&['array','item','key','sample'].includes(k))return '';
 if(k==='sample')return `<label>Preview rows · optional JSON<textarea data-key="sample" placeholder='[{"name":"Maya"}]'>${esc(v)}</textarea></label>`;
 const label={count:'Repetitions',array:'Array name or path',item:'Item name',index:'Position name · starts at 1',key:'Array key name'}[k];
 return `<label>${label}<input data-key="${k}" ${k==='count'?'type="number" min="0" step="1"':''} value="${esc(v)}"></label>`;
}
function loopHint(p){
 const tags=p.repeat==='Count'?['@var:'+p.index+'@']:['@var:'+p.item+'.name@','@var:'+p.index+'@','@var:'+p.key+'@'];
 return 'Connect HTML to content, then connect Loop to Page output or an include slot. '+(p.repeat==='Array'?'Use users for page data or $users for a PHP variable. ':'')+'<br>'+tags.map(t=>'<code>'+esc(t)+'</code>').join(' ');
}
function loopName(name){
 if(!ident(name)||['this','GLOBALS','_GET','_POST','_SERVER','_SESSION','_ENV','_COOKIE','_FILES','_REQUEST'].includes(name))
   throw Error('Choose a valid loop variable name without $ or reserved PHP variables.');
 return '$'+name;
}
function loopInfo(n,g,scope){
 const p=n.p,array=p.repeat==='Array';
 if(!array&&p.repeat!=='Count')throw Error('Select a valid loop mode.');
 const keys=array?[p.item,p.index,p.key]:[p.index];
 if(unique(keys).length!==keys.length)throw Error('Use distinct item, index and key names.');
 const vars=new Map(scope);
 for(const k of keys)vars.set(k,loopName(k));
 const i=vars.get(p.index);
 // PHP loops share a scope. Save only aliases shadowed by a nested loop.
 function block(open,close){
   const shadow=keys.filter(k=>scope.has(k)).map(loopName);
   if(!shadow.length)return {vars,open,close};
   const aliases='['+shadow.join(', ')+']';
   const reserved=nodes(g,'loop').flatMap(({p})=>[p.item,p.key,p.index,...p.array.replace(/^\$/,'').split('.')]);
   let backup='outerLoop'+(nodes(g,'loop').indexOf(n)+1);
   while(reserved.includes(backup))backup+='_';
   return {vars,open:`<?php $${backup} = ${aliases}; ?>\n${open}`,
     close:`${close}\n<?php ${aliases} = $${backup}; ?>`};
 }
 if(!array){
   if(!/^\d+$/.test(p.count)||!Number.isSafeInteger(+p.count))throw Error('Loop count must be a non-negative whole number.');
   return block(`<?php for (${i} = 1; ${i} <= ${Number(p.count)}; ++${i}): ?>`,'<?php endfor; ?>');
 }
 const source=p.array.trim();
 if(!/^\$?[a-zA-Z_]\w*(?:\.[\w-]+)*$/.test(source))throw Error('Enter an array name such as users, $users or team.users.');
 const path=source.replace(/^\$/,'').split('.');
 const ref=viewExpression(source,scope);
 const direct=path.length===1&&(source.startsWith('$')||scope.has(source));
 let rows=path.at(-1);
 if(!direct&&(!ident(rows)||vars.has(rows)||rows===path[0]&&source.includes('.'))){
   rows=path.join('_').replace(/-/g,'_');
   while(vars.has(rows))rows+='Rows';
 }
 let load='',test;
 if(direct){
   rows=ref;
   if(rows===i)throw Error('Choose a position name different from the array variable.');
   test=rows+' ?? null';
 }else{
   rows=loopName(rows);
   load=`${rows} = ${ref} ?? [];\n`;
   test=rows;
 }
 return block(`<?php
${load}${i} = 0;
foreach (is_iterable(${test}) ? ${rows} : [] as ${vars.get(p.key)} => ${vars.get(p.item)}):
    ++${i};
?>`,'<?php endforeach; ?>');
}
function viewExpression(path,scope){
 const [name,...rest]=path.split('.');
 // A loop item is local to the View and need not exist in page data.
 const local=name.startsWith('$');
 if(!local&&!scope.has(name))return fieldPaths(path);
 const base=local?phpVariable(name):scope.get(name);
 if(!rest.length)return base;
 return 'get_nested_value('+base+(local?' ?? null':'')+', '+quote(rest.join('.'))+')';
}
function viewValue(path,scope,preview){
 if(!preview)return safeOutput(viewExpression(path,scope));
 const [rootName,...parts]=path.split('.');
 let val=scope.get(rootName);
 for(const part of parts)val=val!=null&&Object.hasOwn(Object(val),part)?val[part]:undefined;
 return val==null||typeof val==='object'?'['+esc(path)+']':esc(val);
}
function previewRows(p,scope){
 if(p.repeat==='Count')return Array.from({length:Math.min(50,Number(p.count))},(_,i)=>[i,i+1]);
 if(!p.sample.trim()){
   const [parent,...keys]=p.array.trim().split('.');
   if(!scope.has(parent))return [[0,undefined]];
   let rows=scope.get(parent);
   for(const key of keys)rows=rows!=null&&Object.hasOwn(Object(rows),key)?rows[key]:undefined;
   return rows&&typeof rows==='object'?Object.entries(rows).slice(0,50):[];
 }
 let data;
 try{data=JSON.parse(p.sample)}catch{throw Error('Preview rows must be valid JSON.')}
 if(!data||typeof data!=='object')throw Error('Use an array or object for preview rows.');
 return Object.entries(data).slice(0,50);
}

const starterSnippets=[
 {category:'People',name:'Team member',description:'Use inside an Array loop with item name user.',sample:{'user.initials':'TM','user.name':'Tala Mwansa','user.role':'Illustrator','user.email':'tala@example.com'},
 code:`<article class="tl-member">
  <span class="tl-avatar">@var:user.initials@</span>
  <div><strong>@var:user.name@</strong><small>@var:user.role@</small></div>
  <a href="mailto:@var:user.email@">Email ↗</a>
</article>`,
 css:`.tl-member{display:flex;align-items:center;gap:16px;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:18px;margin:10px 0;padding:18px}
.tl-member .tl-avatar{display:grid;place-items:center;width:48px;height:48px;flex:none;border-radius:50%;background:color-mix(in srgb,var(--primary) 14%,var(--surface));color:var(--primary);font-weight:750}
.tl-member small{opacity:.72;margin:2px 0 0}
.tl-member a{margin-left:auto;color:var(--primary);font-weight:650;text-decoration:none}
@media(max-width:410px){.tl-member{flex-wrap:wrap}}`},
 {category:'People',name:'Profile header',description:'A profile with nested user details.',sample:{'user.name':'Luka Banda','user.team.name':'Design systems','user.bio':'Building small tools for creative teams.'},
 code:`<article class="tl-profile">
  <b>@var:user.team.name@</b>
  <h2>@var:user.name@</h2>
  <p>@var:user.bio@</p>
</article>`,
 css:`.tl-profile{padding:32px;border-radius:22px;background:linear-gradient(125deg,var(--primary),var(--secondary));color:var(--surface);margin:12px 0}
.tl-profile b{font-size:.75rem;text-transform:uppercase;letter-spacing:.15em}
.tl-profile h2{font-size:2rem;margin:24px 0 6px}.tl-profile p{margin:0}`},
 {category:'Lists',name:'Numbered step',description:'Connect to a Count loop with the position name index.',sample:{index:1},
 code:`<div class="tl-step">
  <span>@var:index@</span>
  <strong>Workshop session @var:index@</strong>
  <small>45 min</small>
</div>`,
 css:`.tl-step{display:flex;align-items:center;gap:14px;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:16px;padding:14px 18px;margin:8px 0}
.tl-step span{background:var(--primary);color:var(--surface);border-radius:10px;min-width:34px;text-align:center;line-height:34px;font-weight:700}
.tl-step small{margin-left:auto;color:var(--secondary);white-space:nowrap}`},
 {category:'Lists',name:'Section with slot',description:'Connect a Loop or several cards to the rows input.',sample:{title:'Project contributors'},
 code:`<section class="tl-section">
  <h2>@var:title@</h2>
  <div>@include:rows@</div>
</section>`,
 css:`.tl-section{padding:22px;background:var(--surface);border-radius:20px;border:1px solid var(--border);color:var(--text)}
.tl-section h2{margin:0 0 16px;border-left:4px solid var(--accent);padding-left:14px;font-size:1.25rem}`},
 {category:'Dashboard',name:'Metric card',description:'One metric, its label and a short comparison.',sample:{'metric.label':'Active students','metric.total':'1,284','metric.change':'+12% this term'},
 code:`<article class="tl-metric">
  <small>@var:metric.label@</small>
  <strong>@var:metric.total@</strong>
  <span>@var:metric.change@</span>
</article>`,
 css:`.tl-metric{padding:24px;border-radius:20px;background:var(--surface);border:1px solid var(--border);color:var(--text)}
.tl-metric small{margin:0;font-weight:600}.tl-metric strong{display:block;font-size:2.5rem;letter-spacing:-.04em;margin:8px 0 12px}
.tl-metric span{font-size:.85rem;color:var(--secondary);background:color-mix(in srgb,var(--secondary) 12%,transparent);padding:5px 10px;border-radius:20px}`},
 {category:'Dashboard',name:'Empty state',description:'A static placeholder for a list with no records.',
 code:`<section class="tl-empty">
  <svg width="56" height="48" viewBox="0 0 56 48" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 38V11q0-4 4-4h14l6 6h20q4 0 4 4v21q0 4-4 4H8q-4 0-4-4Z"/><path d="M20 27h16"/></svg>
  <h3>No records yet</h3>
  <p>New entries will appear here.</p>
</section>`,
 css:`.tl-empty{text-align:center;border:2px dashed var(--border);background:var(--surface);color:var(--text);border-radius:24px;padding:40px 12px}
.tl-empty svg{color:var(--primary)}.tl-empty h3{margin:12px 0 4px}.tl-empty p{opacity:.72;margin:0}`}
];
// Preview artwork stays out of generated views. Gallery URLs come from page data.
function galleryExample(i){
 const palettes=[['#ffc094','#ef7961','#954468','#382b53'],['#a6e2df','#4bb2bc','#327287','#193e57'],['#f7da8e','#d79953','#b4543b','#663441'],['#bdc0fb','#968bd7','#655cab','#2f3460'],['#ffdaa6','#96b297','#478778','#215751'],['#ffbbbe','#de7996','#9c5687','#4e345f']];
 const [sky,light,mid,dark]=palettes[i];
 const art=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
 <path fill="url(#sky)" d="M0 0H480V360H0Z"/><circle cx="${112+i*49}" cy="${87+i%3*21}" r="46" fill="#fff5ce"/>
 <g transform="${i%2?'translate(480 0) scale(-1 1)':''}">
 <path fill="${mid}" d="M0 225L130 ${100+i*13} 250 220 356 142 480 246V360H0Z"/>
 <path fill="${light}" d="M0 249Q160 186 330 244T480 240V360H0Z"/>
 <path fill="${dark}" d="M0 198Q120 236 166 298Q310 315 480 219V360H0Z"/>
 <path stroke="${dark}" stroke-width="3" fill="none" d="M266 69q10 0 14 7q5-8 14-7m6-15q6 0 10 5q3-5 10-5"/></g></svg>`;
 return 'data:image/svg+xml,'+encodeURIComponent(art);
}
const cardSample={'user.name':'Tala Mwansa','user.initials':'TM','user.role':'Product designer','user.email':'tala@example.com','user.team':'Studio North','user.projects':'24','user.followers':'1,280','user.location':'Lusaka, Zambia'};
const cardBase=`{box-sizing:border-box;max-width:420px;width:100%;margin:12px auto;background:var(--surface);border:1px solid var(--border);color:var(--text);border-radius:22px;overflow:hidden;overflow-wrap:anywhere}`;
starterSnippets.push(
 {name:'Contact portrait',category:'User cards',sample:cardSample,description:'An initials avatar and email action. Works with the Loop Studio users.',
 code:`<article class="tl-contact">
  <b>@var:user.initials@</b>
  <h2>@var:user.name@</h2>
  <p>@var:user.role@</p>
  <a href="mailto:@var:user.email@">Send email ↗</a>
</article>`,
 css:`.tl-contact${cardBase}
.tl-contact{text-align:center;padding:0 0 28px}
.tl-contact:before{content:"";display:block;height:106px;background:radial-gradient(circle at 80% 0%,#ffffff30 24%,transparent 24.5%),linear-gradient(120deg,var(--primary),var(--accent))}
.tl-contact b{display:grid;place-items:center;margin:-50px auto 0;border:6px solid var(--surface);width:84px;height:84px;border-radius:50%;background:var(--background);color:var(--primary);font-size:1.6rem}
.tl-contact h2{margin:10px 12px 0;font-size:1.4rem}.tl-contact p{margin:3px 12px 20px;opacity:.75}
.tl-contact a{display:inline-block;background:var(--primary);color:white;text-decoration:none;padding:10px 30px;border-radius:40px}`},
 {name:'Creator stats',category:'User cards',sample:cardSample,description:'Show the creator’s role, projects and follower count.',
 code:`<article class="tl-creator">
  <header><b>@var:user.initials@</b><div><strong>@var:user.name@</strong><small>@var:user.role@</small></div></header>
  <footer><div>@var:user.projects@<small>Projects</small></div><div>@var:user.followers@<small>Followers</small></div></footer>
</article>`,
 css:`.tl-creator${cardBase}
.tl-creator header,.tl-creator footer{display:flex;align-items:center;gap:16px;padding:24px}
.tl-creator b{display:grid;place-items:center;background:var(--secondary);color:white;width:60px;height:60px;flex:none;border-radius:20px}
.tl-creator small{margin:2px 0;font-size:.85rem;font-weight:400;opacity:.75}
.tl-creator footer{background:color-mix(in srgb,var(--primary) 8%,var(--surface));font-size:1.5rem;font-weight:700;text-align:center}
.tl-creator footer div{flex:1}.tl-creator footer div+div{border-left:1px solid var(--border)}`},
 {name:'Team badge',category:'User cards',sample:cardSample,description:'A digital staff badge with team and location.',
 code:`<article class="tl-badge">
  <header>◆ &nbsp; @var:user.team@</header>
  <h2>@var:user.name@</h2>
  <p>@var:user.role@</p>
  <footer>◎ &nbsp; @var:user.location@</footer>
</article>`,
 css:`.tl-badge${cardBase}
.tl-badge{padding:26px;box-shadow:inset 6px 0 var(--accent);background:radial-gradient(circle at 105% 45%,color-mix(in srgb,var(--secondary) 12%,transparent) 33%,transparent 33.5%),var(--surface)}
.tl-badge header{font-size:.78rem;text-transform:uppercase;letter-spacing:.16em;color:var(--primary);font-weight:bold}
.tl-badge h2{margin:32px 0 0;line-height:1.2}.tl-badge p{margin:6px 0 20px}
.tl-badge footer{border-top:1px dashed var(--border);padding-top:16px;font-size:.85rem}`}
);
function galleryCard(name,kind,count,layout){
 const sample={},c='tl-'+kind;
 const figures=Array.from({length:count},(_,i)=>{
   sample['gallery.'+i+'.url']=galleryExample(i);
   return `  <figure>
    <img loading="lazy" src="@var:gallery.${i}.url@" alt="${['Sunset ridge','Blue valley','Amber dunes','Twilight','Forest lake','Rose hills'][i]}">
    <figcaption>${['Sunset ridge','Blue valley','Amber dunes','Twilight','Forest lake','Rose hills'][i]}</figcaption>
  </figure>`;
 });
 return {category:'Image galleries',name,sample,description:`Supply ${count} gallery rows with a url field. Edit captions and alt text in HTML.`,
 code:`<section class="${c}" aria-label="Image gallery">
${figures.join('\n')}
</section>`,
 css:`.${c}{display:grid;gap:12px;margin:16px auto}
.${c} figure{margin:0;position:relative;overflow:hidden;border-radius:16px;background:var(--surface);border:1px solid var(--border);min-width:0}
.${c} img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .35s}
.${c} figure:hover img{transform:scale(1.05)}
.${c} figcaption{position:absolute;inset:auto 0 0;background:linear-gradient(transparent,#12132ed9);padding:32px 14px 12px;color:white;font-size:.9rem;font-weight:600}
${layout}`};
}
starterSnippets.push(
 galleryCard('Square grid','squares',6,`.tl-squares{grid-template-columns:repeat(3,minmax(0,1fr))}
.tl-squares figure{aspect-ratio:1}
@media(max-width:550px){.tl-squares{grid-template-columns:repeat(2,minmax(0,1fr))}}`),
 galleryCard('Featured mosaic','mosaic',5,`.tl-mosaic{grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:clamp(135px,18vw,240px)}
.tl-mosaic figure:first-child{grid-column:span 2;grid-row:span 2}
.tl-mosaic figure:first-child figcaption{font-size:1.4rem;border-bottom:5px solid var(--accent)}
@media(max-width:640px){.tl-mosaic{grid-template-columns:repeat(2,minmax(0,1fr))}}`),
 galleryCard('Filmstrip','filmstrip',6,`.tl-filmstrip{grid-auto-flow:column;grid-auto-columns:min(78%,320px);overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:12px;scrollbar-color:var(--primary) var(--border)}
.tl-filmstrip figure{scroll-snap-align:start;aspect-ratio:4/5}
.tl-filmstrip figcaption{background:var(--surface);color:var(--text);padding:14px;border-top:3px solid var(--primary)}`)
);
const snippetsKey='thunder-studio-snippets-v1';
function personalSnippets(){
 try{
   return (JSON.parse(localStorage.getItem(snippetsKey))||[]).filter(s=>s&&['category','name','code','css','js'].every(k=>typeof s[k]==='string'));
 }catch{return []}
}
function saveSnippet(n){
 if(!['html','sharedHtml'].includes(n?.t))return;
 const list=personalSnippets();
 modal('Save HTML snippet',`<form id="saveSnippet"><label>Name<input name="name" required maxlength="80" value="${esc(n.label||'New snippet')}"></label><label>Category<input name="category" required maxlength="48" list="snippetCategories" value="My snippets"></label>
 <datalist id="snippetCategories">${unique([...starterSnippets,...list].map(s=>s.category)).map(c=>'<option value="'+esc(c)+'"></option>').join('')}</datalist>
 <p>Save this node’s HTML, CSS and JavaScript in this browser. Connected nodes stay in the project.</p>
 <p id="snippetIssue" role="alert"></p><button type="submit" class="snPrimary">Save snippet</button></form>`);
 $('#saveSnippet').onsubmit=e=>{
   e.preventDefault();
   const data=new FormData(e.currentTarget),name=data.get('name').trim(),category=data.get('category').trim();
   if(!name||!category||list.some(s=>s.name===name&&s.category===category)){$('#snippetIssue').textContent='Choose a unique name and a category.';return}
   try{localStorage.setItem(snippetsKey,JSON.stringify([...list,{name,category,...n.p}]))}
   catch{$('#snippetIssue').textContent='Browser storage is unavailable or full.';return}
   $('dialog').close();toast('Saved in '+category);
 };
}
function snippetDocument(s,folder){
 const theme=themeCss(colorsFor(project,folder));
 const raw=s.code.replace(/<\?[\s\S]*?\?>/g,'');
 const slots=text=>text.replace(slotRE,(_,kind,path)=>{
   if(kind==='var')return esc(s.sample?.[path]??'['+path+']');
   if(kind==='include'&&Object.hasOwn(s.previewSlots||{},path))return s.previewSlots[path];
   return '<div class="sn-placeholder">'+esc(kind+' · '+path)+'</div>';
 });
 let preview;
 try{preview=renderTemplate(raw,new Map(Object.entries(s.sample||{})),true,slots)}
 catch(e){preview='<p>'+esc(e.message)+'</p>'}
 return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"><meta name="viewport" content="width=device-width,initial-scale=1">
 <style>${theme}\n${baseCss}\n*{box-sizing:border-box}body{width:auto;margin:0;padding:clamp(14px,5vw,48px);display:grid;grid-template-columns:minmax(0,1fr);min-height:100vh;align-content:center}.sn-placeholder{border:1px dashed var(--border);border-radius:12px;text-align:center;padding:22px;color:var(--primary)}
 ${s.css.replace(/<\/style/gi,'<\\/style')}</style></head><body>${s.previewWrap?s.previewWrap(preview):preview}</body></html>`;
}
function insertSnippet(s,point){
 const view=$('#viewport'),g=graphNow();
 let x=snap(point?.x??(view.scrollLeft+view.clientWidth/2)/zoom-114),y=snap(point?.y??(view.scrollTop+view.clientHeight/2)/zoom-50);
 while(visibleList(g).some(n=>Math.abs(x-n.x)<244&&Math.abs(y-n.y)<136))y+=144;
 remember();
 const node=make(g,'html',x,y,{code:s.code,css:s.css,js:s.js||''});
 node.label=s.name;selectNodes([node]);wire=null;
 $('dialog').close();draw();reveal();popCards([node]);setInspector(true);
 return node;
}
function applySnippet(node,s){
 const g=graphNow();
 if(!['html','sharedHtml'].includes(node?.t)||!g.nodes.includes(node))return;
 remember();
 Object.assign(node.p,{code:s.code,css:s.css,js:s.js||''});
 const inputs=new Set(ports(node));
 g.edges=g.edges.filter(e=>e.b!==node.id||inputs.has(e.port));
 selectNodes([node]);wire=null;
 $('dialog').close();draw();reveal();setInspector(true);
}
function openSnippets(point=null,target=null){
 if(mode()!=='view'&&target?.t!=='sharedHtml'&&!(mode()==='controller'&&target?.t==='html'))return;
 if(pickerState){point=insertPoint;closeLibrary()}
 const folder=mode()==='main'?(nodes(project,'look').find(l=>project.edges.some(e=>e.a===l.id&&e.b===target.id))?.p.folder||root(project).p.look):mode()==='controller'?root(project).p.look:current().p.look,list=[...starterSnippets,...personalSnippets()];
 modal('HTML snippets',`<div id="snBrowser">
 <div class="snNav"><input id="snFind" type="search" placeholder="Search snippets…" aria-label="Search snippets"><div id="snList"></div></div>
 <div class="snStage"><div class="snTop"><b id="snName"></b><span>${esc(folder)}</span><button id="snSize" type="button">Mobile</button><button type="button" id="snFull" aria-pressed="false">Full screen</button></div>
 <div class="snFrame"><iframe id="snPreview" sandbox="" referrerpolicy="no-referrer" title="Isolated snippet preview"></iframe></div>
 <div class="snBottom"><div><p id="snInfo"></p><small>${target?'Replaces HTML, CSS and JS on '+esc(target.label||'Custom HTML')+' · Undo available':'Sample preview · PHP and scripts disabled'}</small></div><button class="snPrimary" id="snInsert">${icon(target?'code':'new')} ${target?'Update node':'Add to canvas'}</button></div></div></div>`);
 const findBox=$('#snFind'),side=$('#snList'),frame=$('#snPreview'),insert=$('#snInsert');
 let selectedIndex=0;
 function pick(i){
   selectedIndex=i;
   const s=list[i];
   $('#snName').textContent=s?.name||'No matches';
   const lost=s&&target&&target.t!=='sharedHtml'?graphNow().edges.filter(e=>e.b===target.id&&!ports({t:'html',p:s}).includes(e.port)).length:0;
   $('#snInfo').textContent=(s?.description||(s?'Saved in this browser.':'Try a different search.'))+(lost?' Unmatched input connections to remove: '+lost+'.':'');
   insert.disabled=!s;
   frame.srcdoc=s?snippetDocument(s,folder):'';
   for(const el of $$('#snList [data-sn]'))el.setAttribute('aria-pressed',String(+el.dataset.sn===i));
 }
 function filter(){
   const term=findBox.value.toLowerCase().trim();
   const ids=list.map((s,i)=>i).filter(i=>(list[i].name+' '+list[i].category).toLowerCase().includes(term));
   const groups=unique(ids.map(i=>list[i].category));
   side.innerHTML=groups.map(c=>`<details open><summary>${icon('open')}${esc(c)}</summary>${ids.filter(i=>list[i].category===c).map(i=>`<button type="button" data-sn="${i}">${esc(list[i].name)}</button>`).join('')}</details>`).join('')||'<p>No snippets found.</p>';
   pick(ids.includes(selectedIndex)?selectedIndex:ids[0]??-1);
 }
 side.onclick=e=>{const b=e.target.closest('[data-sn]');if(b)pick(+b.dataset.sn)};
 insert.onclick=()=>{if(list[selectedIndex])target?applySnippet(target,list[selectedIndex]):insertSnippet(list[selectedIndex],point)};
 $('#snSize').onclick=e=>{const mobile=frame.classList.toggle('snMobile');e.currentTarget.textContent=mobile?'Full width':'Mobile'};
 const expand=$('#snFull'),browser=$('#snBrowser'),dialog=$('dialog');
 let expanded=false;
 function full(on){
   expanded=on;browser.classList.toggle('snExpanded',on);
   expand.textContent=on?'Exit full screen':'Full screen';
   expand.setAttribute('aria-pressed',String(on));
   expand.focus();
 }
 expand.onclick=()=>full(!expanded);
 dialog.oncancel=e=>{if(expanded){e.preventDefault();full(false)}};
 dialog.onclose=()=>{dialog.oncancel=null;dialog.onclose=null};
 findBox.oninput=filter;filter();findBox.focus();
}

// View references use architecture IDs so renaming an attached file keeps its wiring.
types.viewAsset=['View Asset','open','#269995',{assetId:'',display:'auto',alt:'',className:''}];
modes.view.splice(2,0,'viewAsset');
function viewAssets(ctx,view){
 const look=nodes(ctx,'look').find(n=>!n.mute&&n.p.folder===view?.p.look);
 if(!look)return [];
 const ids=new Set(ctx.edges.filter(e=>e.a===look.id).map(e=>e.b));
 return ctx.nodes.filter(n=>ids.has(n.id)&&!n.mute&&['asset','codeAsset'].includes(n.t)&&safeAsset(n.p.filename)&&(n.t!=='asset'||n.data!==undefined))
   .sort((a,b)=>a.p.filename.localeCompare(b.p.filename));
}
function assetField(n,k,v){
 const view=current(),available=viewAssets(project,view),selected=available.find(a=>a.id===n.p.assetId);
 if(k==='assetId'){
   const missing=v&&!selected;
   const choices=[['',missing?'Unavailable · choose another file':'Choose a file…'],...available.map(a=>[a.id,a.p.filename])];
   return chooseField(k,'Asset · '+view.p.look,selected?.id||'',choices)+
     '<p>'+(available.length?'Connect to an @include slot on Custom HTML.':'Attach an uploaded Asset or Code Asset to this Look on the main graph.')+'</p>';
 }
 if(k==='display')return chooseField(k,'Output',v,[['auto','Auto · match file type'],['url','URL only'],['link','Download link']])+
  (v==='url'?'<p>Use inside a quoted attribute, e.g. <code>src="@include:photo@"</code>.</p>':'');
 if(n.p.display==='url')return '';
 const label=k==='className'?'CSS class':n.p.display==='link'?'Link text':'Alt text or link label';
 return `<label>${label}<input data-key="${k}" value="${esc(v)}"></label>`;
}
function assetMarkup(n,ctx,view,preview=false){
 const p=n.p,file=viewAssets(ctx,view).find(a=>a.id===p.assetId);
 if(!file){
   if(preview)return p.display==='url'?'':'<span>[Choose a View Asset]</span>';
   throw Error('Choose a View Asset attached to Look '+view.p.look+' for '+view.p.file+'.');
 }
 const name=file.p.filename,ext=name.split('.').pop().toLowerCase();
 const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',avif:'image/avif',svg:'image/svg+xml',bmp:'image/bmp',ico:'image/x-icon',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',mp4:'video/mp4',webm:'video/webm'}[ext];
 const url=preview?(mime?'data:'+mime+';base64,'+esc(file.data):'#'):`<?= current_look_http('assets/${name}') ?>`;
 if(p.display==='url')return url;
 const cls=p.className.trim()?' class="'+esc(p.className.trim())+'"':'';
 if(p.display==='auto'){
   if(mime?.startsWith('image/'))return `<img src="${url}" alt="${esc(p.alt)}"${cls}>`;
   if(mime){
     const tag=mime.split('/')[0];
     return `<${tag} controls src="${url}"${cls}></${tag}>`;
   }
   if(ext==='css'){
     if(!preview)return `<link rel="stylesheet" href="${url}">`;
     const css=file.t==='asset'?new TextDecoder().decode(binaryBytes({base64:file.data})):file.p.code;
     return '<style>'+css.replace(/<\/style/gi,'<\\/style')+'</style>';
   }
   if(['js','mjs'].includes(ext))return preview?'':`<script${ext==='mjs'?' type="module"':' defer'} src="${url}"></script>`;
 }
 return `<a href="${url}" download="${name}"${cls}>${esc(p.alt||name)}</a>`;
}

const tableStyle=`.tl-table{background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:18px;overflow:auto;margin:16px 0}
.tl-table table{width:100%;border-collapse:collapse;text-align:left;white-space:nowrap;font-size:.93rem}
.tl-table caption{padding:22px 20px;text-align:left;font-size:1.2rem;font-weight:700}
.tl-table th,.tl-table td{padding:14px 20px;border-top:1px solid var(--border)}
.tl-table thead{background:color-mix(in srgb,var(--primary) 9%,var(--surface));font-size:.8rem;letter-spacing:.06em;text-transform:uppercase}
.tl-table tbody tr:hover{background:color-mix(in srgb,var(--primary) 5%,var(--surface))}
.tl-table td:last-child,.tl-table th:last-child{text-align:right}
.tl-table a,.tl-table tfoot{color:var(--primary)}.tl-table strong{color:var(--success)}`;
const contactHead='<thead><tr><th>Name</th><th>Role</th><th>Email</th></tr></thead>';
const accordionStyle=`.tl-fold{margin:10px 0;color:var(--text);background:var(--surface);border:1px solid var(--border);border-radius:15px;overflow:hidden}
.tl-fold summary{cursor:pointer;font-weight:650;list-style:none;display:flex;align-items:center;justify-content:space-between;padding:18px 20px;gap:12px}
.tl-fold summary::-webkit-details-marker{display:none}
.tl-fold summary:after{content:"+";color:var(--primary);font-size:1.4rem;line-height:1}
.tl-fold[open] summary:after{content:"−"}
.tl-fold[open]{border-color:var(--primary)}
.tl-fold[open] summary{color:var(--primary);background:color-mix(in srgb,var(--primary) 6%,var(--surface))}
.tl-fold p{margin:0;padding:18px 20px;line-height:1.65;overflow-wrap:anywhere}`;
const profileSample={...cardSample,'user.bio':'I build accessible digital products and mentor new designers.','user.department':'Product design','user.joined':'April 2024','user.phone':'+260 000 000 000'};
starterSnippets.push(
 {category:'Tables',name:'Invoice items',description:'A responsive invoice with line items and a total. Edit the sample amounts in HTML.',
 code:`<div class="tl-table">
  <table>
    <caption>Invoice · 0142</caption>
    <thead><tr><th>Service</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
    <tbody>
      <tr><th scope="row">Design review</th><td>2</td><td>K450</td><td>K900</td></tr>
      <tr><th scope="row">Development</th><td>4</td><td>K600</td><td>K2,400</td></tr>
      <tr><th scope="row">Hosting</th><td>1</td><td>K300</td><td>K300</td></tr>
    </tbody>
    <tfoot><tr><th colspan="3" scope="row">Total due</th><td><strong>K3,600</strong></td></tr></tfoot>
  </table>
</div>`,css:tableStyle},
 {category:'Tables',name:'Team directory',description:'Connect a Loop containing Team row to the rows slot. Preview uses sample records.',
 code:`<div class="tl-table">
  <table>
    <caption>Team directory</caption>
    ${contactHead}
    <tbody>@include:rows@</tbody>
  </table>
</div>`,css:tableStyle,
 previewSlots:{rows:[['Tala Mwansa','Designer','tala'],['Maya Phiri','Illustrator','maya'],['Luka Banda','Developer','luka']].map(([name,role,id])=>`<tr><th>${name}</th><td>${role}</td><td>${id}@example.com</td></tr>`).join('')}},
 {category:'Tables',name:'Team row',description:'Put this row inside an Array loop named user. Connect the Loop to Team directory.',
 code:`<tr>
  <th scope="row">@var:user.name@</th>
  <td>@var:user.role@</td>
  <td><a href="mailto:@var:user.email@">@var:user.email@</a></td>
</tr>`,sample:cardSample,css:tableStyle,
 previewWrap:html=>`<div class="tl-table"><table>${contactHead}<tbody>${html}</tbody></table></div>`},
 {category:'Accordions',name:'Workshop FAQ',description:'Click a question to expand it. Works without JavaScript.',
 code:`<section>
  <h2>Workshop questions</h2>
  <details class="tl-fold" open>
    <summary>Who can attend?</summary>
    <p>Anyone interested in web development is welcome. We start with the basics.</p>
  </details>
  <details class="tl-fold">
    <summary>What should I bring?</summary>
    <p>Bring a laptop and a charger. We provide the project files.</p>
  </details>
  <details class="tl-fold">
    <summary>Can I work offline?</summary>
    <p>Yes. Download the exercises before the session.</p>
  </details>
</section>`,css:accordionStyle},
 {category:'Accordions',name:'Expandable record',description:'Repeat with a Loop named item. Each record supplies a title and details.',
 sample:{'item.title':'01   ·   Project overview','item.details':'Review the brief with the team and agree on a delivery date.'},
 code:`<details class="tl-fold tl-record" open>
  <summary>@var:item.title@</summary>
  <p>@var:item.details@</p>
</details>`,css:accordionStyle+'\n.tl-record{border-left:5px solid var(--secondary)}'}
);


starterSnippets.push(
 {category:'Profile pages',name:'Staff profile',description:'Connect a View Asset to the photo slot for a portrait. Uses user fields.',sample:profileSample,
 previewSlots:{photo:'<span>TM</span>'},
 code:`<main class="tl-staff">
  <aside>
    <div class="tl-portrait">@include:photo@</div>
    <h1>@var:user.name@</h1>
    <p>@var:user.role@</p>
    <a href="mailto:@var:user.email@">Send email ↗</a>
  </aside>
  <section>
    <h2>About me</h2>
    <p>@var:user.bio@</p>
    <dl>
      <dt>Department</dt><dd>@var:user.department@</dd>
      <dt>Location</dt><dd>@var:user.location@</dd>
      <dt>Phone</dt><dd>@var:user.phone@</dd>
      <dt>Joined</dt><dd>@var:user.joined@</dd>
    </dl>
  </section>
</main>`,
 css:`.tl-staff{display:grid;grid-template-columns:minmax(200px,36%) 1fr;overflow:hidden;border-radius:24px;border:1px solid var(--border);background:var(--surface);color:var(--text);overflow-wrap:anywhere}
.tl-staff aside,.tl-staff section{padding:clamp(20px,4vw,40px)}
.tl-staff aside{text-align:center;background:color-mix(in srgb,var(--primary) 9%,var(--surface))}
.tl-staff .tl-portrait{display:grid;place-items:center;margin:auto;border-radius:50%;width:108px;height:108px;overflow:hidden;background:var(--primary);color:white;font:700 2rem system-ui}
.tl-staff .tl-portrait:empty{display:none}.tl-staff .tl-portrait img{width:108px;height:108px;object-fit:cover}
.tl-staff h1,.tl-staff h2{font-size:1.35rem;margin:14px 0 4px}
.tl-staff p{margin:4px 0 20px}
.tl-staff a{display:inline-block;padding:10px 18px;border-radius:12px;background:var(--primary);color:white;text-decoration:none}
.tl-staff dl{display:grid;grid-template-columns:auto 1fr;gap:14px;margin:0;padding-top:20px;border-top:1px solid var(--border);font-size:.9rem}
.tl-staff dt{opacity:.72}.tl-staff dd{margin:0;font-weight:600}
@media(max-width:650px){.tl-staff{grid-template-columns:1fr}}`},
 {category:'Profile pages',name:'Creator portfolio',description:'Profile banner, statistics and a slot for a gallery or other work.',sample:profileSample,
 previewSlots:{work:'<div class="sn-placeholder">Add a gallery to the work slot</div>'},
 code:`<main class="tl-portfolio">
  <header>
    <b>@var:user.initials@</b>
    <div><h1>@var:user.name@</h1>@var:user.role@ · @var:user.location@</div>
  </header>
  <section>
    <p>@var:user.bio@</p>
    <div class="tl-numbers">
      <div><strong>@var:user.projects@</strong> Projects</div>
      <div><strong>@var:user.followers@</strong> Followers</div>
      <a href="mailto:@var:user.email@">Contact ↗</a>
    </div>
    <h2>Selected work</h2>
    @include:work@
  </section>
</main>`,
 css:`.tl-portfolio{overflow:hidden;border-radius:24px;color:var(--text);background:var(--surface);border:1px solid var(--border);overflow-wrap:anywhere}
.tl-portfolio header,.tl-portfolio section{padding:clamp(18px,4vw,36px)}
.tl-portfolio header{display:flex;align-items:center;gap:18px;flex-wrap:wrap;background:linear-gradient(125deg,var(--primary),var(--secondary));color:white}
.tl-portfolio header b{display:grid;place-items:center;width:78px;height:78px;font-size:1.5rem;background:var(--surface);color:var(--primary);border-radius:22px}
.tl-portfolio h1,.tl-portfolio p{margin:0 0 8px}.tl-portfolio h2{font-size:1.2rem;margin:26px 0 14px}
.tl-portfolio .tl-numbers{display:flex;gap:24px;align-items:center;flex-wrap:wrap;padding:20px 0;border-bottom:1px solid var(--border)}
.tl-portfolio strong{display:block;font-size:1.4rem;color:var(--primary)}
.tl-portfolio a{margin-left:auto;color:var(--primary);font-weight:600}`}
);


starterSnippets.push(
 {category:'Menus',name:'Studio navigation',description:'A wrapping brand bar with a current page and a call to action.',
 code:`<nav class="tl-nav" aria-label="Main">
  <strong>◈ Studio</strong>
  <a href="#work" aria-current="page">Work</a>
  <a href="#team">Team</a>
  <a href="#about">About</a>
  <a href="#contact">Get in touch ↗</a>
</nav>`,
 css:`.tl-nav{display:flex;align-items:center;flex-wrap:wrap;gap:8px;background:var(--surface);color:var(--text);padding:14px;border:1px solid var(--border);border-radius:16px}
.tl-nav strong{margin-inline-end:auto;padding:0 10px;font-size:1.2em}
.tl-nav a{color:inherit;text-decoration:none;padding:8px 12px;border-radius:10px}
.tl-nav a:is(:hover,[aria-current]){background:var(--background);color:var(--primary)}
.tl-nav a:last-child{background:var(--primary);color:var(--surface);font-weight:600}`},
 {category:'Menus',name:'Account dropdown',description:'Native disclosure menu with keyboard support. Open the summary to show account links.',
 code:`<details class="tl-account">
  <summary><span>TM</span> Tala Mwansa</summary>
  <nav aria-label="Account">
    <a href="#profile">My profile</a>
    <a href="#settings">Settings</a>
    <a href="#help">Help centre ↗</a>
  </nav>
</details>`,
 css:`.tl-account{max-width:300px;border:1px solid var(--border);border-radius:15px;color:var(--text);background:var(--surface);padding:8px}
.tl-account summary{padding:10px;cursor:pointer;font-weight:650}
.tl-account summary span{display:inline-grid;place-items:center;border-radius:50%;margin:0 6px;background:var(--primary);color:var(--surface);width:38px;height:38px;font-size:14px}
.tl-account nav{display:grid;border-top:1px solid var(--border);padding-top:8px}
.tl-account a{border-radius:9px;padding:10px 14px;text-decoration:none;color:inherit}
.tl-account a:hover,.tl-account a:focus-visible{background:var(--background);color:var(--primary)}`},
 {category:'Menus',name:'Workspace sidebar',description:'Vertical section links with an active item and count badges.',
 code:`<nav aria-label="Workspace" class="tl-sidebar">
  <small>Workspace</small>
  <a href="#inbox" aria-current="page">Inbox <span>12</span></a>
  <a href="#tasks">My tasks <span>3</span></a>
  <a href="#starred">Starred</a>
  <a href="#archive">Archive</a>
</nav>`,
 css:`.tl-sidebar{display:grid;gap:5px;padding:14px;max-width:280px;background:var(--surface);color:var(--text);border-radius:16px;border:1px solid var(--border)}
.tl-sidebar small{padding:8px 14px;text-transform:uppercase;letter-spacing:.14em;font-weight:bold;font-size:.72em}
.tl-sidebar a{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:10px;text-decoration:none;color:inherit}
.tl-sidebar a:hover{background:var(--background)}
.tl-sidebar a[aria-current]{background:var(--primary);color:var(--surface)}
.tl-sidebar span{padding:0 9px;border:1px solid currentColor;border-radius:14px;font-size:.8em}`},
 {category:'Buttons',name:'Form actions',description:'Save, reset and delete controls. Place inside a form and wire the delete action separately.',
 code:`<div class="tl-actions">
  <button type="button">Delete</button>
  <button type="reset">Reset</button>
  <button type="submit">Save changes</button>
</div>`,
 css:`.tl-actions{display:flex;align-items:center;justify-content:flex-end;gap:10px;flex-wrap:wrap;padding:18px 0;border-top:1px solid var(--border)}
.tl-actions button{font:inherit;font-weight:600;cursor:pointer;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:9px;padding:10px 16px}
.tl-actions [type=button]{margin-inline-end:auto;color:var(--danger);border-color:currentColor}
.tl-actions [type=submit]{background:var(--primary);border-color:var(--primary);color:var(--surface)}
.tl-actions button:hover{box-shadow:0 0 0 3px var(--border)}`},
 {category:'Buttons',name:'Pill links',description:'Primary and secondary links with directional icons.',
 code:`<div class="tl-pills">
  <a href="#start">Get started <span aria-hidden="true">→</span></a>
  <a href="#demo"><span aria-hidden="true">▶</span> Watch demo</a>
</div>`,
 css:`.tl-pills{display:flex;flex-wrap:wrap;gap:12px}
.tl-pills a{display:inline-flex;gap:12px;align-items:center;border-radius:99px;font-weight:650;padding:12px 22px;color:var(--primary);border:2px solid var(--primary);text-decoration:none}
.tl-pills a:first-child{color:var(--surface);background:var(--primary)}
.tl-pills a:hover{text-decoration:underline;text-underline-offset:4px}`},
 {category:'Buttons',name:'Segmented date range',description:'Single-choice filter using native radio buttons. Submit the range field with a form.',
 code:`<fieldset class="tl-range">
  <legend>Date range</legend>
  <label><input type="radio" name="range" value="day">Day</label>
  <label><input type="radio" name="range" value="week" checked>Week</label>
  <label><input type="radio" name="range" value="month">Month</label>
</fieldset>`,
 css:`.tl-range{display:flex;flex-wrap:wrap;gap:4px;width:fit-content;min-width:0;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:14px;padding:6px}
.tl-range legend{font-size:.82em;padding:0 6px}
.tl-range label{position:relative;flex:1;margin:0;padding:9px 16px;text-align:center;border-radius:9px;cursor:pointer}
.tl-range input{position:absolute;opacity:0;width:1px;height:1px}
.tl-range label:has(:checked){background:var(--primary);color:var(--surface)}
.tl-range label:focus-within{outline:2px solid var(--secondary);outline-offset:2px}`}
);

// Parse only the HTML authored on this card. Included cards inherit local names,
// but cannot close blocks in their parent. Never evaluate PHP in the editor.
function templateTree(code){
 const tokens=/<\?(?:php|=)[\s\S]*?(?:\?>|$)|<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|@(?:foreach|endforeach|if|elseif|else|endif)\b|\{\{\s*image\s*:\s*([^{}]*?)\s*\}\}|\{\{\s*const\s*:\s*([^{}]*?)\s*\}\}|\{\{\s*[A-Za-z_]\w*(?:\.[\w-]+)*\s*\}\}/gi;
 const root=[],stack=[];
 let list=root,last=0,m;
 const fail=(msg,at)=>{throw Error('Custom HTML line '+code.slice(0,at).split('\n').length+' · '+msg)};
 function args(pos){
   let i=pos,depth=0,q='';
   while(/\s/.test(code[i]))i++;
   if(code[i]!=='(')fail('Expected parentheses after '+m[0],m.index);
   const start=i+1;
   for(;i<code.length;i++){
     const ch=code[i];
     if(q){if(ch==='\\')i++;else if(ch===q)q='';continue}
     if(ch==="'"||ch==='"'){q=ch;continue}
     if(ch==='(')depth++;
     if(ch===')'&&!--depth){
       last=tokens.lastIndex=i+1;
       const expr=code.slice(start,i).trim();
       if(!expr)fail('Empty '+m[0]+' expression',m.index);
       return expr;
     }
   }
   fail('Missing closing parenthesis for '+m[0],m.index);
 }
 while((m=tokens.exec(code))){
   const tag=m[0];
   if(m.index>last)list.push(code.slice(last,m.index));
   last=tokens.lastIndex;
   if(tag.startsWith('<')){list.push(tag);continue}
   if(m[2]!==undefined){
     const path=m[2].trim();
     if(!/^[A-Za-z_]\w*(?:\.[\w-]+)*$/.test(path))
       fail('Expected an image path such as {{ image: user.image }}',m.index);
     list.push({path,image:true});continue;
   }
   if(m[3]!==undefined){
     const name=m[3].trim();
     if(!/^[A-Za-z_]\w*(?:\\[A-Za-z_]\w*)*(?:::[A-Za-z_]\w*)?$/.test(name))
       fail('Expected a constant name such as {{ const: ROOT }}',m.index);
     list.push({constant:name});continue;
   }
   if(tag.startsWith('{')){list.push({path:tag.slice(2,-2).trim()});continue}
   const top=stack.at(-1);
   if(tag==='@if'||tag==='@foreach'){
     const expr=args(last),block={tag,at:m.index,parent:list,arms:[{expr,items:[]}]};
     if(stack.length>=64)fail('Maximum nesting depth is 64',m.index);
     if(tag==='@foreach'){
       const parts=expr.match(/^\$?([a-zA-Z_]\w*(?:\.[\w-]+)*)\s+as\s+(?:\$([a-zA-Z_]\w*)\s*=>\s*)?\$([a-zA-Z_]\w*)$/);
       if(!parts)fail('Use @foreach ($users as $user) or @foreach ($users as $key => $user)',m.index);
       block.source=parts[1];block.names=parts.slice(2).filter(Boolean);
       if(parts[2]===parts[3])fail('Use different names for the item and key',m.index);
       block.names.forEach(loopName);
     }
     list.push(block);stack.push(block);list=block.arms[0].items;
   }else if(tag==='@else'||tag==='@elseif'){
     if(top?.tag!=='@if'||!top.arms.at(-1).expr)fail('Unexpected '+tag,m.index);
     const arm={expr:tag==='@else'?'':args(last),items:[]};
     top.arms.push(arm);list=arm.items;
   }else if(tag==='@endif'||tag==='@endforeach'){
     if(!top||tag!=='@end'+top.tag.slice(1))fail('Unexpected '+tag,m.index);
     list=stack.pop().parent;
   }else list.push(tag);
 }
 if(stack.length)fail('Missing @end'+stack.at(-1).tag.slice(1),stack.at(-1).at);
 if(last<code.length)list.push(code.slice(last));
 return root;
}
function renderTemplate(code,scope,preview,slots){
 const page=fieldPaths;
 function read(path,locals){
   return locals.has(path.split('.')[0])?viewExpression(path,locals):page(path);
 }
 function render(items,locals){
   return items.map(token=>{
     if(typeof token==='string')return slots(token,locals);
     if(token.constant){
       if(preview)return '['+token.constant+']';
       const name=quote(token.constant),value='constant('+name+')';
       return safeOutput("defined("+name+") && is_scalar("+value+") ? (string) "+value+" : ''");
     }
     if(token.path){
       if(preview)return viewValue(token.path,locals,true);
       const value=read(token.path,locals);
       return safeOutput(token.image?'get_image('+value+')':value);
     }
     const first=token.arms[0];
     if(token.tag==='@if'){
       if(preview)return render(first.items,locals);
       const vars=new Set();
       for(const arm of token.arms){
         for(const match of arm.expr.matchAll(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\$([A-Za-z_]\w*)/g)){
           const name=match[1];
           if(name&&!locals.has(name)&&name!=='this'&&name!=='GLOBALS'&&!name.startsWith('_'))vars.add(name);
         }
       }
       const init=[...vars].map(k=>'$'+k+' ??= '+page(k)+'; ').join('');
       return token.arms.map(({expr,items},i)=>{
         const directive=i?(expr?'elseif ('+expr+')':'else'):init+'if ('+expr+')';
         return '<?php '+directive+': ?>'+render(items,locals);
       }).join('')+'<?php endif; ?>';
     }
     const nested=new Map(locals),names=token.names.map(loopName);
     token.names.forEach((name,i)=>nested.set(name,preview?undefined:names[i]));
     const body=render(first.items,nested);
     if(preview)return body;
     const root=token.source.split('.')[0];
     const direct=!token.source.includes('.');
     const src=direct?'$'+root:read(token.source,locals);
     const init=direct&&!locals.has(root)&&root!=='this'&&root!=='GLOBALS'&&!root.startsWith('_')?src+' ??= '+page(root)+'; ':'';
     // Preserve any surrounding PHP variables, including nested loops using the same alias.
     let save='outerLoop';
     while(code.includes('$'+save)||locals.has(save))save+='_';
     const before=names.map(n=>n+' ?? null').join(', ');
     let rows='nestedRows';
     while(code.includes('$'+rows)||locals.has(rows))rows+='_';
     const iterable=direct?src:'$'+rows;
     const test=direct?src+' ?? null':iterable+' = '+src;
     return `<?php ${init}$${save}[] = [${before}]; foreach (is_iterable(${test}) ? ${iterable} : [] as ${names.join(' => ')}): ?>${body}<?php endforeach; [${names.join(', ')}] = array_pop($${save}); ?>`;
   }).join('');
 }
 return render(templateTree(code),scope);
}

// Shared markup belongs to the Look. Only the View instance owns slot wires.
Object.assign(types,{
 sharedHtml:['Shared Custom HTML','code','#167f83',{name:'Page shell',code:'<main>\n  <h1>@var:title@</h1>\n  @include:content@\n</main>',css:'',js:''}],
 importHtml:['Import Shared HTML','layers','#167f83',{sharedId:''}],
 imagePreview:['Image Preview','eye','#8753bc',{size:'112',shape:'circle',alt:'Selected photo'}],
 confirmDialog:['Confirm Dialog','window','#b36032',{message:'Are you sure you want to continue?'}]
});
modes.main.push('sharedHtml');
modes.view.splice(1,0,'importHtml','imagePreview','confirmDialog');
function sharedSources(ctx,view){
 const look=nodes(ctx,'look').find(l=>!l.mute&&l.p.folder===view?.p.look);
 return look?ctx.edges.filter(e=>e.a===look.id).map(e=>find(ctx,e.b)).filter(s=>s?.t==='sharedHtml'&&!s.mute):[];
}
const sharedName=s=>s.label?.trim()||s.p.name||'Shared HTML';
function sharedOptions(ctx,view){
 return sharedSources(ctx,view).map((s,i)=>[s.id,(i+1)+' · '+sharedName(s)]);
}
function sharedPicker(n){
 const opts=sharedOptions(project,current()),id=n.p.sharedId;
 const source=sharedSources(project,current()).find(s=>s.id===id);
 if(id&&!source)opts.unshift([id,'Unavailable in this Look']);
 return chooseField('sharedId','Shared Custom HTML',id,[['','Choose a source…'],...opts])+
 (source?btn('gotoShared','arrow','Open the architecture node','Edit shared source'):'<p>Connect Shared Custom HTML to this View’s Look first.</p>');
}
function importPorts(n,ctx){
 const view=nodes(ctx,'view').find(v=>v.child.nodes.includes(n));
 const source=sharedSources(ctx,view).find(s=>s.id===n.p.sharedId);
 const active=source?ports({t:'html',p:source.p}):[];
 // Preserve wires while a slot is being typed or the Look is disconnected.
 const wired=(view?.child.edges||[]).filter(e=>e.b===n.id&&/^(include|var|php):[a-zA-Z_]\w*(?:\.[\w-]+)*$/.test(e.port)).map(e=>e.port);
 return [...new Set([...active,...wired])];
}
function sharedBody(ctx,view,g,n,scope,preview,slots,css,js){
 const source=sharedSources(ctx,view).find(s=>s.id===n.p.sharedId);
 if(!source)throw Error('Select Shared Custom HTML connected to Look '+view.p.look+'.');
 const keys=ports({t:'html',p:source.p});
 const stale=g.edges.find(e=>e.b===n.id&&!keys.includes(e.port));
 if(stale)throw buildFailure('Restore '+stale.port+' in '+sharedName(source)+' or disconnect it in '+view.p.file+'.',n,source);
 if(source.p.css)collectSource(css,source.p.css,source,'css');
 if(source.p.js)collectSource(js,source.p.js,source,'js');
 return sourceSpan(source,buildAt(source,()=>renderTemplate(source.p.code,scope,preview,slots)),'code');
}
const imagePreviewScript=`document.querySelectorAll('[data-tv-photo]').forEach(box => {
    if (box.dataset.ready) return;
    const field = box.querySelector('input[type="file"]');
    const image = box.querySelector('[data-tv-thumbnail]');
    if (!field || !image) return;
    box.dataset.ready = '1';
    let url;
    const clear = () => {
        if (url) URL.revokeObjectURL(url);
        url = null;
        image.hidden = true;
        image.removeAttribute('src');
    };
    field.addEventListener('change', () => {
        clear();
        const file = field.files[0];
        if (!file || !/^image\\//.test(file.type)) return;
        image.src = url = URL.createObjectURL(file);
        image.hidden = false;
    });
    image.addEventListener('error', clear);
    field.form?.addEventListener('reset', clear);
});`;
const confirmScript=`document.querySelectorAll('[data-tv-confirm]').forEach(box => {
    if (box.dataset.ready) return;
    box.dataset.ready = '1';
    const form = box.querySelector('form');
    if (form) {
        form.addEventListener('submit', event => {
            if (!window.confirm(box.dataset.tvConfirm)) event.preventDefault();
        });
    } else {
        box.addEventListener('click', event => {
            if (event.target.closest('a, button, input[type="submit"]') && !window.confirm(box.dataset.tvConfirm)) event.preventDefault();
        });
    }
});`;
function viewControl(n,body,js){
 if(!body.trim())throw Error('Connect content to '+types[n.t][0]+'.');
 if(n.t==='confirmDialog'){
   if(!n.p.message.trim())throw Error('Enter a confirmation message.');
   collectSource(js,confirmScript,n,'js');
   return `<div data-tv-confirm="${esc(n.p.message)}">${body}</div>`;
 }
 if(!/^[1-9]\d{0,3}$/.test(n.p.size)||Number(n.p.size)>1024)throw Error('Use a preview size of 1–1024 pixels.');
 if(!/<input\b[^>]*\btype\s*=\s*["']file["']/i.test(body))throw Error('Connect a file input to Image Preview.');
 collectSource(js,imagePreviewScript,n,'js');
 const radius=n.p.shape==='circle'?'50%':n.p.shape==='rounded'?'12px':'0';
 return `<div data-tv-photo>${body}
<img hidden data-tv-thumbnail alt="${esc(n.p.alt)}" width="${n.p.size}" height="${n.p.size}" style="object-fit:cover;border-radius:${radius};max-width:100%">
</div>`;
}

// Responsive snippet collection. Expand shared styles before insertion so each
// HTML node can be edited, copied and compiled independently.
function siteBlocks(){
 const blocks=[],nav='Main navigation',words='Text cards',stories='Story galleries',images='Image only',shop='Product cards',foot='Footers',extra='Page sections';
 const base=`&{box-sizing:border-box;min-width:0;max-width:100%;color:var(--text);font:inherit;overflow-wrap:anywhere;container-type:inline-size}
& *,& *::before,& *::after{box-sizing:border-box;min-width:0}
& a{color:inherit;text-decoration:none}
& a:hover{text-decoration:underline;text-underline-offset:.23em}
& a:focus-visible,& summary:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
& :is(h2,h3,p){margin:0}
& :is(h2,h3){line-height:1.2;letter-spacing:-.025em}
& h2{font-size:clamp(1.45rem,5cqi,2.45rem)}
& h3{font-size:1.15rem}
& .row{display:flex;flex-wrap:wrap;align-items:center;gap:.7rem 1.1rem}
& .spread{justify-content:space-between}
& .eyebrow{font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;font-weight:750}
& .cta{display:inline-block;padding:.65em 1em;border-radius:.5em;background:var(--primary);color:white;font-weight:650}
& .brand{display:inline-flex;align-items:center;gap:.55rem;font-size:1.12em;font-weight:800;letter-spacing:-.04em}
& .brand svg{width:1.6em;flex:none;color:var(--primary)}
& .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr));gap:1rem}
& .pad{padding:clamp(1rem,4cqi,2rem)}
& .panel{border:1px solid var(--border);border-radius:1rem;background:var(--surface);overflow:hidden}
& .stack{display:grid;gap:.65rem;align-content:start}
& .muted{opacity:.78;font-size:.9em}`;
 const productArt=[
 ['#ffd8b7','#ad4728','<path d="M78 73V54a22 22 0 0 1 44 0v19" fill="none" stroke="#682f26" stroke-width="6"/><path d="M59 60h82l8 66q-49 8-98 0z"/><path d="M68 61h7l-6 66h-8z" opacity=".25" fill="white"/><circle cx="100" cy="91" r="15" fill="#ffd5aa"/><path d="m88 98 10-14 11 14" fill="#af4320"/>'],
 ['#c8e7de','#236159','<rect x="117" y="62" width="35" height="39" rx="15" fill="none" stroke="#236159" stroke-width="10"/><path d="M54 52h77v45q0 23-23 23H77q-23 0-23-23z"/><ellipse cx="92.5" cy="52" rx="38.5" ry="9" fill="#e5f6e8"/><ellipse cx="92.5" cy="54" rx="33" ry="6" fill="#633929"/><path d="M62 66v30q0 14 13 16" stroke="white" stroke-width="6" fill="none" opacity=".25"/>'],
 ['#f2dda4','#bd7925','<path d="M100 70v51" stroke="#71451d" stroke-width="7"/><ellipse cx="100" cy="124" rx="33" ry="6"/><circle cx="100" cy="74" r="15" fill="#fff9be"/><path d="M51 76a49 49 0 0 1 98 0Z"/><path d="M62 68q4-21 24-30" stroke="#ffe4a3" stroke-width="5" fill="none"/><path d="M131 76v23" stroke="#6e4824" stroke-width="2"/><circle cx="131" cy="99" r="3"/>'],
 ['#d9d9f8','#414378','<path d="M54 90V74a46 46 0 0 1 92 0v16" stroke="#37355b" stroke-width="12" fill="none"/><rect x="39" y="76" width="34" height="49" rx="15"/><rect x="127" y="76" width="34" height="49" rx="15"/><path d="M68 83v34m64-34v34" stroke="#8589ce" stroke-width="12" stroke-linecap="round"/>'],
 ['#efcacc','#902c50','<rect x="82" y="10" width="36" height="135" rx="10"/><rect x="65" y="42" width="70" height="70" rx="19" fill="#36212e" stroke="#c08189" stroke-width="5"/><path d="M100 54v24l15 10" stroke="white" fill="none" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="78" r="4" fill="#ffd588"/>'],
 ['#c5deeb','#3e608c','<path d="m72 86-11 49m67-49 11 49" stroke="#603d29" stroke-width="7"/><rect x="59" y="24" width="82" height="71" rx="24"/><rect x="47" y="77" width="106" height="26" rx="12" fill="#587da3"/><path d="M82 37v30m18-30v30m18-30v30" stroke="#244062" stroke-width="3" opacity=".55"/>']
 ];
 function picture(i,product){
   if(!product)return galleryExample(i%6);
   const [bg,fill,shape]=productArt[i%6];
   return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 155"><path fill="${bg}" d="M0 0h200v155H0z"/><ellipse cx="100" cy="134" rx="54" ry="6" opacity=".09"/><g fill="${fill}">${shape}</g></svg>`);
 }
 const photo=i=>`<div class="art art-${i}">@include:photo${i+1}@</div>`;
 function block(category,id,name,description,code,css,tag='section'){
   const cls='tl-'+id,previewSlots={},art=[];
   for(const m of code.matchAll(/@include:photo(\d+)@/g)){
     const i=+m[1]-1;previewSlots["photo"+(art.length+1)]='';
     art.push(`& .art-${i}:empty{background-image:url("${picture(i,category===shop)}")}`);
   }
   if(art.length){
     let slot=0;code=code.replace(/@include:photo[0-9]+@/g,()=>"@include:photo"+(++slot)+"@");
     description+=' Connect View Asset (Auto) to photo1, photo2, etc. to replace the artwork.';
     css+='\n& .art{position:relative;background-position:center;background-size:cover;overflow:hidden}\n& .art img{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover}\n'+art.join('\n');
   }
   const rules=(base+'\n'+css).split('\n').filter(line=>{
     const match=line.match(/^& \.(\w+)\{/);
     return !match||code.includes(match[1])||!base.includes(line);
   }).join('\n').replaceAll('&','.'+cls);
   blocks.push({category,name,description,previewSlots,code:`<${tag} class="${cls}"${tag==='nav'?' aria-label="Main"':''}>\n  ${code}\n</${tag}>`,css:rules});
 }
 const brand=(name='Kalo')=>`<a class="brand" href="#home"><svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M2 16 16 2v12L2 28zM17 16 30 3v13L17 29z"/></svg>${name}</a>`;
 const links=names=>names.split('|').map(n=>`<a href="#${n.toLowerCase().replaceAll(' ','-')}">${n}</a>`).join('\n    ');
 const cta=(label,href)=>`<a class="cta" href="#${href}">${label}</a>`;
 const menu=(...args)=>block(nav,...args,'nav');
 const strip='& .bar{background:var(--surface);padding:1rem;border-bottom:1px solid var(--border)}';
 menu('collapse','Collapsible main menu','Full navigation with a native Menu disclosure on compact screens.',
 `<div class="bar row spread">${brand('Kalo Studio')}
    <div class="row wide">${links('Projects|Services|About')}${cta('Contact','contact')}</div>
    <details><summary>Menu</summary><div class="stack">${links('Projects|Services|About|Contact')}</div></details>
  </div>`,strip+`
& details{display:none}
& summary{cursor:pointer;font-weight:700}
& details div{padding-top:1rem}
@container (max-width:36rem){& .wide{display:none}& details{display:block}& details[open]{flex-basis:100%}}`);
 menu('mega','Services directory','Expandable groups of links. Uses native details for keyboard and mobile access.',
 `<div class="bar"> <div class="row spread">${brand('Northline')}${links('Our work|About|Contact')}</div>
    <details><summary>Browse services</summary>
      <div class="grid pad">${[['Design','Identity|Print|Illustration'],['Digital','Websites|Online shops|Hosting'],['Motion','Animation|Editing|Sound']].map(([title,items])=>`<div class="stack"><strong>${title}</strong>${links(items)}</div>`).join('\n')}</div>
    </details>
  </div>`,strip+`
& summary{margin-top:1rem;cursor:pointer;color:var(--primary);font-weight:700}
& details .grid{margin-top:1rem;background:var(--background)}`);
 menu('store','Storefront and departments','Announcement bar, shop identity, account links and a scrolling department menu.',
 `<div class="note">Free pickup in Lusaka on orders over K500</div>
  <div class="bar row spread">${brand('Market Lane')}<div class="row">${links('Account|Bag')}</div></div>
  <div class="departments row">${links('New arrivals|Home|Accessories|Clothing|Gifts|Sale')}</div>`,strip+`
& .note{padding:.45em 1em;text-align:center;font-size:.85em;background:var(--text);color:var(--surface)}
& .departments{padding:.85rem;flex-wrap:nowrap;overflow:auto}
& .departments a{flex:none;white-space:nowrap}
& .departments a:last-child{color:var(--danger);font-weight:bold}`);
 menu('journal','Editorial masthead','A centred publication title with sections and subscription links.',
 `<div class="row spread"><a href="#archive">Archive</a><strong>The Daily Field</strong><a href="#subscribe">Subscribe ↗</a></div>
  <div class="row sections">${links('Latest|Culture|Business|People|Events')}</div>`,`& strong{font:700 clamp(1.7rem,6cqi,3.2rem) Georgia,serif;letter-spacing:-.06em}
& .sections{margin-top:.9rem;border-block:1px solid currentColor;justify-content:center;padding:.7rem;font-size:.9em}
@container (max-width:32rem){& strong{order:-1;flex-basis:100%;text-align:center}}`);
 menu('portal','Portal with utility bar','Two-level navigation for a school, council or service portal.',
 `<div class="row utility">${links('Help centre|Staff login|Contact')}</div>
  <div class="bar row spread">${brand('Hillside College')}${cta('Apply now','apply')}</div>
  <div class="row strip">${links('Courses|Admissions|Student life|Library|News')}</div>`,strip+`
& .utility{justify-content:flex-end;font-size:.83rem;padding:.5rem}
& .strip{padding:.8rem 1rem;color:var(--surface);background:var(--text)}`);
 menu('rail','Compact app navigation','Icon and text shortcuts for an account area or mobile dashboard.',
 `<div class="row panel">${['Overview','Orders','Saved','Profile'].map((name,i)=>`<a href="#${name.toLowerCase()}"${i?'':' aria-current="page"'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${['M3 10 12 3l9 7v11H3zM10 21v-7h4v7','M5 4h14v17H5zM9 9h6M9 14h6','M6 3h12v18l-6-4-6 4z','M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 8 0 0 1 16 0'][i]}"/></svg>${name}</a>`).join('\n    ')}</div>`,`& .row{gap:.25rem;padding:.35rem}
& a{flex:1 1 4rem;padding:.6rem .2rem;font-size:.8rem;display:grid;justify-items:center;gap:.2rem}
& svg{width:1.5rem;fill:none;stroke:currentColor;stroke-width:1.7}
& [aria-current]{background:var(--background);color:var(--primary);border-radius:.7rem;font-weight:700}`);


 const grid=rows=>'<div class="grid">\n    '+rows.join('\n    ')+'\n  </div>';
 const features=[['01','Plan','Choose a date and tell us how many people are coming.'],['02','Book','Reserve your place and receive a confirmation by email.'],['03','Arrive','Show your booking at reception and meet your guide.']];
 block(words,'steps','Numbered service cards','Three text-only steps for bookings, applications or onboarding.',grid(features.map(([n,t,p])=>`<article class="stack panel pad"><b>${n}</b><h3>${t}</h3><p class="muted">${p}</p></article>`)),`& b{font:italic 2.6rem Georgia;color:var(--primary)}
& article{border-top:4px solid var(--primary)}`);
 block(words,'reviews','Customer quotes','A testimonial gallery with initials and attribution.',grid([['LM','Leya M.','I ordered on my lunch break and picked everything up on the way home.'],['CK','Chipo K.','The team helped me find a size that fit before I paid.'],['BM','Brian M.','My order was ready a day early. I appreciated the call.']].map(([ab,n,t])=>`<figure class="panel pad"><blockquote>“${t}”</blockquote><figcaption class="row"><b>${ab}</b>${n}</figcaption></figure>`)),`& figure{margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:1rem}
& blockquote{margin:0;font:1.15rem/1.5 Georgia,serif}
& b{background:var(--background);color:var(--primary);border-radius:50%;padding:.6em;font-size:.85rem}`);
 block(words,'dates','Event calendar cards','Events with tear-off dates, venue and details links.',grid([['04','Design meetup','Lusaka'],['12','Open studio','Kitwe'],['26','Market day','Ndola']].map(([day,t,city])=>`<article class="panel"><div class="row spread"><b>${day}</b><span class="eyebrow">Oct</span></div><div class="stack pad"><h3>${t}</h3><p>${city} · 10 AM</p><a href="#event-${day}">View event →</a></div></article>`)),`& article>.row{color:var(--surface);background:var(--text);padding:.55rem 1rem}
& b{font-size:2rem}& a{font-weight:650;color:var(--primary)}`);
 block(words,'metrics','Dashboard totals','Text-only summary cards for sales and order reports.',grid([['Revenue','K18,420','↑ 12% this month'],['Orders','148','8 awaiting pickup'],['Customers','95','17 new accounts']].map(([k,v,t])=>`<article class="stack pad panel"><span class="eyebrow">${k}</span><strong>${v}</strong><p class="muted">${t}</p></article>`)),`& strong{font-size:clamp(1.4rem,5cqi,2rem);letter-spacing:-.04em}
& article:first-child{background:var(--text);color:var(--surface)}`);
 const places=['Copper ridge','Across the lake','The ochre trail','Night crossing','Forest camp','Rose valley'];
 const gallery=(id,name,n,css)=>block(images,id,name,'Image-only gallery. Set the alt text on each connected asset.',grid(Array.from({length:n},(_,i)=>photo(i))),css);
 gallery('triptych','Panoramic triptych',3,`& .grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:.4rem}
& .art{aspect-ratio:3/5;border-radius:10rem 10rem 1rem 1rem}
& .art:nth-child(2){margin-top:18%}`);
 gallery('quilt','Edge-to-edge photo quilt',6,`& .grid{grid-template-columns:repeat(4,1fr);grid-auto-rows:22cqi;gap:.35rem;border-radius:.9rem;overflow:hidden}
& .art:first-child{grid-column:span 2;grid-row:span 2}& .art:last-child{grid-column:3/5;grid-row:2/4}
@container (max-width:28rem){& .grid{grid-template-columns:repeat(2,1fr);grid-auto-rows:42cqi}& .art:last-child{grid-column:span 2;grid-row:span 1}}`);
 gallery('prints','Framed photo wall',4,`& .grid{grid-template-columns:1fr 1fr;gap:4cqi;padding:3cqi}
& .art{aspect-ratio:4/3;border:clamp(4px,1.2cqi,14px) solid var(--surface);border-bottom-width:4cqi;box-shadow:0 5px 16px #10182b22;transform:rotate(-2deg)}
& .art:nth-child(2n){transform:rotate(2deg)}`);
 gallery('ribbon','Horizontal photo reel',6,`& .grid{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:min(80%,23rem);overflow:auto;scroll-snap-type:x mandatory;padding-bottom:.7rem}
& .art{aspect-ratio:4/3;scroll-snap-align:start;border-radius:1rem}
& .art:nth-child(2n){border-radius:5rem 1rem}`);
 const story=(id,title,count,css,body)=>block(stories,id,title,'Replace the sample destinations, captions and links.',grid(places.slice(0,count).map((place,i)=>`<article class="panel">${photo(i)}${body(place,i)}</article>`)),css);
 const caption=(name,i)=>`<div class="pad stack"><span class="eyebrow">Field notes · 0${i+1}</span><h3><a href="#story-${i+1}">${name} ↗</a></h3></div>`;
 story('mag','Magazine lead and stories',3,`& .art{aspect-ratio:16/10}
& .grid{grid-template-columns:1fr 1fr}
& article:first-child{grid-column:1/-1}
& article:first-child .art{aspect-ratio:21/8}
& article:first-child h3{font:700 clamp(1.6rem,5cqi,3rem) Georgia}
@container (max-width:26rem){& .grid{grid-template-columns:1fr}}`,caption);
 story('posters','Destination posters',3,`& article{display:grid;border:none}
& .art,& .pad{grid-area:1/1}
& .art{aspect-ratio:4/5}
& .pad{align-content:end;z-index:1;color:white;background:linear-gradient(transparent 20%,#080d24e6)}
& h3{font-size:1.45rem}`,caption);
 story('guides','Horizontal reading list',3,`& .grid{grid-template-columns:1fr}
& article{display:grid;grid-template-columns:32% 1fr}
& .art{min-height:8rem}
& .pad{align-content:center}
@container (max-width:23rem){& article{grid-template-columns:1fr}}`,(t,i)=>`<div class="pad stack"><span class="eyebrow">${4+i} min read</span><h3><a href="#guide-${i}">${t}</a></h3><p class="muted">${['Where to stop for the last light of the day.','A guide to quiet beaches and boat crossings.','What to pack for a long day on foot.'][i]}</p></div>`);
 story('portfolio','Portfolio thumbnail grid',6,`& .art{aspect-ratio:3/2}
& article{background:none;border:0;border-radius:0}
& .row{padding:.6rem 0;border-bottom:1px solid var(--border)}
& b{font-size:.95rem}`,(t,i)=>`<div class="row spread"><b>${t}</b><a href="#project-${i}" aria-label="View ${t}">↗</a></div>`);
 const goods=[['Canvas tote','K240','Terracotta'],['Stoneware cup','K125','Juniper'],['Dome lamp','K850','Ochre'],['Headphones','K1,450','Indigo'],['Daily watch','K680','Berry'],['Studio chair','K2,100','Denim']];
 function products(id,title,ids,css,body){
   block(shop,id,title,'Sample Zambian kwacha prices. Replace the product destinations with your shop links.',grid(ids.map(i=>`<article class="panel">${photo(i)}${body(...goods[i],i)}</article>`)),'& .art{aspect-ratio:200/155}\n'+css);
 }
 products('shelf','Boutique product shelf',[0,1,2],`& .pad{padding:1rem}& .eyebrow{color:var(--primary)}
& .row{padding-top:.5rem;border-top:1px solid var(--border)}`,(t,v,c,i)=>`<div class="pad stack"><span class="eyebrow">${c}</span><h3>${t}</h3><div class="row spread"><b>${v}</b><a href="#product-${i}">View →</a></div></div>`);
 products('deals','Sale and price cards',[3,4,5],`& article{position:relative}
& .badge{position:absolute;top:.75rem;left:.75rem;border-radius:2rem;padding:.25rem .65rem;font-weight:bold;background:#821734;color:white;font-size:.8rem}
& strong{color:var(--danger)}& del{opacity:.65}& .cta{text-align:center}`,(t,v,c,i)=>`<span class="badge">Sale</span><div class="pad stack"><h3>${t}</h3><div class="row"><strong>${v}</strong><del>${['K1,700','K790','K2,400'][i-3]}</del></div>${cta('Shop now','deal-'+i)}</div>`);
 products('catalogue','Compact catalogue rows',[1,3,4],`& .grid{grid-template-columns:1fr}
& article{display:grid;grid-template-columns:min(27%,9rem) 1fr;align-items:center}
& .row{padding:.85rem}
& .art{aspect-ratio:auto;height:100%;background-size:contain;background-repeat:no-repeat;background-color:var(--background)}
& b{white-space:nowrap}`,(t,v,c,i)=>`<div class="row spread"><div><h3><a href="#item-${i}">${t}</a></h3><span class="muted">${c} · In stock</span></div><b>${v}</b></div>`);
 products('spotlight','Featured product and pair',[5,2,1],`& .grid{grid-template-columns:1fr 1fr}
& article:first-child{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;align-items:center}
& article:first-child h3{font-size:1.65rem}
@container (max-width:28rem){& .grid,& article:first-child{grid-template-columns:1fr}}`,(t,v,c,i)=>`<div class="pad stack"><span class="eyebrow">${i===5?'Editor’s pick':c}</span><h3>${t}</h3><a href="#shop-${i}">${v} &nbsp; ↗</a></div>`);


 const footer=(...args)=>block(foot,...args,'footer');
 const legal=`<div class="row spread legal"><span>© 2026 Kalo Studio</span><div class="row">${links('Privacy|Terms')}</div></div>`;
 const line='& .legal{border-top:1px solid var(--border);padding-block:1rem;font-size:.85em}';
 footer('simple-end','Minimal footer','Compact copyright and legal links.',legal,line);
 footer('directory-end','Directory footer','Three link columns with a brand introduction and legal row.',
 `<div class="grid pad">
    <div class="stack">${brand('Kalo Studio')}<p class="muted">Design and print services in Lusaka, Zambia.</p></div>
    ${[['Studio','About|Projects|Careers'],['Services','Design|Photography|Motion'],['Support','Contact|FAQ|Downloads']].map(([t,items])=>`<div class="stack"><b>${t}</b>${links(items)}</div>`).join('\n    ')}
  </div>
  ${legal}`,line+`
& .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));background:var(--surface);gap:2rem}
& .grid a:not(.brand){font-size:.9em}`);
 footer('contact-end','Studio contact footer','High-contrast email invitation, social links and return to top.',
 `<div class="stack pad"><span class="eyebrow">Have a project in mind?</span>
    <h2><a href="mailto:hello@example.com">hello@example.com ↗</a></h2>
    <div class="row spread"><div class="row">${links('Instagram|LinkedIn|YouTube')}</div><a href="#top">Back to top ↑</a></div>
  </div>`,`& .pad{background:var(--text);color:var(--surface);border-radius:1rem;gap:1.5rem}
& h2{font-size:clamp(1.2rem,6cqi,3.5rem)}
& .row{font-size:.95em}`);
 footer('visit-end','Opening hours and directions','Location, weekly hours and contact links for a local business.',
 `<div class="pad panel grid"><div class="stack">${brand('Kalo Café')}<address>Garden Walk<br>Lusaka, Zambia</address><a href="#directions">Get directions ↗</a></div>
    <div class="stack"><b>Opening hours</b><p>Mon–Fri · 07:00–18:00</p><p>Saturday · 08:00–16:00</p><p>Sunday · Closed</p></div>
    <div class="stack"><b>Visit us</b>${links('Menu|Bookings|Private events')}</div></div>`,`& address{font-style:normal}
& .grid{gap:2rem;border-bottom:5px solid var(--primary)}
& a:not(.brand){color:var(--primary)}`);
 block(extra,'split-intro','Split image hero','Landing page introduction with two calls to action.',
 `<div class="panel grid"><div class="stack pad"><span class="eyebrow">Weekend escapes</span><h2>Take the scenic route.</h2><p>Small group trips, quiet trails and early mornings by the lake.</p>
    <div class="row">${cta('Explore trips','trips')}<a href="#guide">Meet your guide →</a></div></div>${photo(1)}</div>`,
 `& .grid{gap:0;grid-template-columns:1.1fr 1fr}
& .stack{gap:1rem;align-content:center}
& .art{min-height:15rem}
@container (max-width:34rem){& .grid{grid-template-columns:1fr}& .art{order:-1;min-height:10rem}}`);
 block(extra,'price-plans','Pricing comparison','Three monthly plans with a highlighted middle option.',
 grid([['Solo','K120','1 user','5 projects'],['Studio','K350','5 users','30 projects'],['Team','K800','20 users','Unlimited projects']].map(([plan,price,users,projects])=>`<article class="stack pad panel"><h3>${plan}</h3><div><b>${price}</b> / month</div><ul><li>${users}</li><li>${projects}</li></ul>${cta('Choose '+plan,plan.toLowerCase())}</article>`)),
 `& article:nth-child(2){border:2px solid var(--primary);background:color-mix(in srgb,var(--primary) 7%,var(--surface))}
& ul{padding-left:1.2rem}& b{font-size:1.65rem}& .cta{text-align:center}`);
 block(extra,'order-steps','Order timeline','Progress tracker for a delivery or application.',
 `<ol>${['Received','Packed','In transit','Delivered'].map((t,i)=>`<li${i===2?' aria-current="step"':''}><b>${i<2?'✓':i+1}</b>${t}</li>`).join('\n    ')}</ol>`,
 `& ol{display:grid;grid-template-columns:repeat(4,1fr);margin:0;padding:0;list-style:none}
& li{display:grid;justify-items:center;gap:.45rem;position:relative;text-align:center}
& li:not(:last-child)::before{content:"";position:absolute;left:50%;top:1rem;width:100%;height:2px;background:var(--border)}
& b{position:relative;display:grid;place-items:center;inline-size:2rem;height:2rem;border-radius:50%;background:var(--primary);color:white}
& [aria-current]{font-weight:bold}
& [aria-current]~li b{background:var(--border);color:var(--text)}
@container (max-width:27rem){& ol{grid-template-columns:1fr}& li{display:flex;gap:1rem;padding:.55rem}& li::before{display:none}}`);
 block(extra,'next-action','Invitation banner','Compact call to action between page sections.',
 `<div class="panel pad row spread"><div class="stack"><h3>Need a hand choosing?</h3><p>Talk to a member of our team.</p></div>${cta('Get in touch ↗','contact')}</div>`,
 `& .panel{border-inline-start:.4rem solid var(--primary);background:color-mix(in srgb,var(--primary) 8%,var(--surface))}`);
 return blocks;
}
const siteSnippets=siteBlocks();
starterSnippets.push(...siteSnippets);


function editorialHeaders(){
 const headers=[];
 const svg=paths=>`<svg aria-hidden="true" viewBox="0 0 80 40" width="80" height="40" fill="none" stroke="currentColor" stroke-width="1.6">${paths}</svg>`;
 const sun=svg('<path d="M3 31h74M14 35h52M25 39h30M23 31a17 17 0 0 1 34 0" />'+Array.from({length:13},(_,i)=>`<path transform="rotate(${i*14-84} 40 31)" d="M40 10V${i%2?5:1}"/>`).join(''));
 const mountain=svg('<path d="M1 36 27 9l10 11L53 3l26 33H1Zm14-15 9-1 3 5 5-5 5 1m6-8 8 2 3-4 9 5M37 20 22 36m31-33L37 36m19-20 12 20"/><circle cx="10" cy="9" r="5" fill="currentColor"/>');
 const waves=svg('<circle cx="40" cy="14" r="10" fill="currentColor"/>'+[20,26,32,38].map(y=>`<path d="M0 ${y}q10-5 20 0t20 0t20 0t20 0"/>`).join(''));
 function edition(id,name,title,topics,layout,style){
   const cls='press-'+id;
   const items=topics.split('|').map(t=>`<a href="#${t.toLowerCase().replaceAll(' ','-')}">${t}</a>`).join('\n    ');
   const code=`<header class="${cls}">
  ${layout.replace('%',`<a class="mast" href="#home">${title}</a>`)}
  <nav aria-label="Main">
    <details><summary>Menu</summary></details>
    <div class="sections">
    ${items}
    </div>
  </nav>
</header>`;
   const css=`&{container-type:inline-size;min-width:0;color:var(--text);font:500 .93rem/1.4 system-ui,sans-serif;overflow-wrap:anywhere}
& *{box-sizing:border-box;min-width:0}
& a{color:inherit;text-decoration:none}
& a:hover{text-decoration:underline;text-underline-offset:.22em}
& :is(a,summary):focus-visible{outline:2px solid var(--primary);outline-offset:3px}
& .mast{display:block;font:700 clamp(1.8rem,6.8cqi,4rem)/1 Georgia,serif;letter-spacing:-.055em;text-align:center;text-decoration:none;text-wrap:balance}
& .folio{display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap;font-size:.8rem}
& .trio{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:.6rem;padding:1.3rem 0;font-size:.83rem}
& .trio>:last-child{text-align:right}
& .caps{font:700 .68rem/1.5 system-ui;letter-spacing:.16em;text-transform:uppercase}
& svg{display:block;color:var(--primary);max-width:100%;height:auto}
& nav{border-block:1px solid currentColor}
& .sections{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:0 clamp(1rem,4cqi,3rem)}
& .sections a{display:block;padding:.8rem 0}
& details{display:none}
${style}
@container (max-width:38rem){
  & .trio{grid-template-columns:1fr 1fr;padding:1rem 0}
  & .trio .mast{grid-column:1/-1;grid-row:1}
  & details{display:block}
  & summary{cursor:pointer;display:flex;align-items:center;justify-content:space-between;min-height:44px;padding:0 .7rem;font-weight:650;list-style:none}
  & summary::-webkit-details-marker{display:none}
  & summary::after{content:"☰";font-size:1.2rem}
  & details[open] summary::after{content:"×"}
  & details:not([open]) + .sections{display:none}
  & nav .sections{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:0;text-align:left}
  & nav .sections a{padding:.8rem .7rem;border-top:1px solid color-mix(in srgb,currentColor 23%,transparent)}
  & nav .sections a:hover{background:color-mix(in srgb,currentColor 8%,transparent)}
}`.replaceAll('&','.'+cls);
   headers.push({category:'Editorial headers',name,description:'Inspired by The Daily Field. Try Mobile and open Menu. Edit the section links in one place for both widths.',code,css,js:''});
 }
 edition('gazette','The City Gazette','The City Gazette','Latest|Local|Business|Culture|Sport|Opinion',
 '<div class="trio"><a href="#archive">← Archive</a>%<a href="#subscribe">Subscribe ↗</a></div>',
 `&{border-top:4px double currentColor}
& nav{border-top:3px double currentColor}
& .sections{font:600 1rem Georgia,serif}`);
 edition('daybreak','Daybreak','Daybreak','Briefing|Markets|People|Ideas|Weekend',
 `<div class="folio caps"><span>Morning edition</span><a href="#newsletter">Get the newsletter ↗</a></div>
  <div class="sunrise">${sun}%</div>`,
 `& .folio{padding:.5rem 0;border-bottom:1px solid var(--border)}
& .sunrise{padding:1rem 0}
& svg{margin:0 auto .3rem}
& .mast{font-style:italic;font-size:clamp(2.4rem,9cqi,5rem)}
& nav{border-color:var(--primary)}
& .sections a:first-child{color:var(--primary);font-weight:bold}`);
 edition('ledger','The Copper Ledger','The Copper Ledger','News|Economy|Companies|Finance|Analysis',
 '<div class="folio"><span class="caps">Lusaka · Business daily</span><a href="#account">Sign in ↗</a></div>%',
 `& .folio{padding:.7rem 0;border-top:3px solid var(--primary)}
& .mast{text-align:left;padding:.65rem 0 1.1rem}
& nav{background:var(--text);color:var(--background);border:none;padding-inline:.65rem}
& .sections{justify-content:flex-start;font-size:.77rem;letter-spacing:.1em;text-transform:uppercase}`);
 edition('quill','Ink & Paper','Ink <i>&amp;</i> Paper','Essays|Fiction|Poetry|Interviews|Reviews',
 '<div class="trio"><span class="caps">Vol. XII</span>%<span class="caps">Issue 04</span></div>',
 `& .mast{font-weight:400;letter-spacing:-.045em;font-size:clamp(2.2rem,8cqi,5rem)}
& i{color:var(--primary)}
& nav{border:none;border-bottom:1px solid var(--border)}
& .sections{font:italic 1.13rem Georgia,serif}
& .sections::before,& .sections::after{content:"";height:1px;background:currentColor;flex:1}
@container (max-width:38rem){& .sections::before,& .sections::after{display:none}& nav{border-top:1px solid}}`
 );
 edition('ridge','Ridge Journal','Ridge Journal','Trails|Field notes|Gear|Conservation|Maps',
 `<div class="plate">${mountain}%<a href="#join" class="caps">Join us ↗</a></div>`,
 `& .plate{display:flex;gap:1rem;align-items:center;flex-wrap:wrap;padding:1.1rem 0}
& .plate .caps{margin-left:auto;border:1px solid;padding:.45rem .7rem}
& .mast{font-weight:400;letter-spacing:-.04em}
& nav{border-block:1px solid var(--border)}
& .sections{justify-content:space-between}
@container (max-width:38rem){& .plate{display:grid;justify-items:center;gap:.5rem}& .plate .caps{margin:auto}}`);
 edition('sunday','The Sunday Post','<i>The</i> Sunday Post','Features|Travel|Food|Home|Books|Puzzles',
 '<div class="trio"><a href="#past">Past editions</a>%<a href="#print">Print edition</a></div>',
 `&{padding:0 clamp(.7rem,3cqi,1.6rem) .65rem;background:var(--surface);border:1px solid var(--border)}
& .mast i{display:block;font-size:.44em;letter-spacing:0;color:var(--primary)}
& nav{border-block:3px double}
& .sections{font:700 .73rem system-ui;letter-spacing:.14em;text-transform:uppercase}`);
 edition('shore','The Shoreline','The Shoreline','Dispatches|Places|Photography|Voyages|Guides',
 `<div class="cover">${waves}%<div class="caps">A journal of water and land</div></div>`,
 `& .cover{text-align:center;background:color-mix(in srgb,var(--secondary) 9%,var(--surface));padding:1rem}
& svg{margin:0 auto .65rem;color:var(--secondary)}
& .mast{font-style:italic;font-weight:400}
& .caps{margin-top:.65rem}
& nav{border-top:none;border-bottom:2px solid var(--secondary)}
& .sections{font:1rem Georgia,serif}`);
 edition('dispatch','Central Dispatch','Central Dispatch','Front page|National|World|Science|Sports|Editorial',
 '<div class="folio"><span class="caps">Independent press</span><a href="#radio">Listen live ↗</a></div>%',
 `& .folio{background:var(--text);color:var(--surface);padding:.45rem .9rem}
& .mast{text-transform:uppercase;letter-spacing:-.045em;font-size:clamp(1.55rem,7.8cqi,5.8rem);padding:1.2rem 0}
& nav{border-top-width:4px}
& .sections{justify-content:space-around;font-weight:700}
& .sections a:first-child::before{content:"●";color:var(--danger);margin-right:.4rem}`);
 edition('studio','Forma Review','Forma <i>Review</i>','Design|Architecture|Art|Studio visits|Exhibitions',
 '<div class="folio"><span class="caps">No. 28</span><a href="#shop">Buy this issue ↗</a></div>%',
 `&{border-top:1px solid}
& .folio{padding-top:.7rem}
& .mast{font-size:clamp(2.2rem,10cqi,6rem);text-align:left;padding:.7rem 0 1.3rem;letter-spacing:-.07em}
& i{font-weight:400;color:var(--primary)}
& nav{border-bottom:0;border-top:1px solid}
& .sections{counter-reset:section;justify-content:flex-start}
& .sections a::before{counter-increment:section;content:counter(section,decimal-leading-zero);font:.68rem monospace;vertical-align:super;margin-right:.4rem;color:var(--primary)}`);
 edition('garden','Garden Almanac','Garden Almanac','In season|Gardens|Recipes|Fieldwork|Letters',
 '<div class="plate"><span class="caps">A quarterly journal</span>%<a href="#letters">Letters from the editor ↗</a></div>',
 `& .plate{display:grid;justify-items:center;gap:.7rem;padding:1.3rem .7rem;border-block:1px solid}
& .caps{display:flex;align-items:center;gap:.6rem}
& .caps::before,& .caps::after{content:"✤";color:var(--primary);font-size:1.1rem}
& .plate>a:last-child{font:italic .95rem Georgia,serif}
& .mast{font-weight:400;font-variant:small-caps;letter-spacing:.02em}
& nav{border:0;background:color-mix(in srgb,var(--primary) 7%,var(--surface))}
& .sections{font:1.05rem Georgia,serif}`);
 return headers;
}
const pressSnippets=editorialHeaders();
starterSnippets.push(...pressSnippets);

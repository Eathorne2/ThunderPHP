(() => {
'use strict';
const host=document.querySelector('#thunder-pages');
host.textContent='';
const cfg=host.dataset, catalog=window.ThunderPageBlocks;
const root=host.attachShadow({mode:'open'});
const $=(s,r=root)=>r.querySelector(s), all=(s,r=root)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=obj=>JSON.parse(JSON.stringify(obj));
const paths={
 page:'M5 3h10l4 4v14H5z M14 3v6h5 M9 13h6 M9 17h4',
 section:'M3 4h18v16H3z M3 10h18 M10 10v10',
 style:'M8 4h12v5H4V4h4 M20 6h2v7H12v7h-2v-7h2',
 image:'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M15 8h1',
 settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z',
 add:'M12 4v16M4 12h16',close:'M5 5l14 14M5 19L19 5',back:'M20 12H4m7-7-7 7 7 7',
 up:'m5 15 7-7 7 7',down:'m5 9 7 7 7-7',copy:'M8 8h12v13H8z M4 16H3V3h12v1',
 delete:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',open:'M14 4h6v6M20 4 9 15M11 5H4v15h15v-7',
 desktop:'M2 4h20v13H2zM12 17v3M8 20h8',tablet:'M5 2h14v20H5zM11 19h2',mobile:'M7 2h10v20H7zM11 19h2',
 undo:'M4 5v6h6M4 11c6-9 16-5 16 3q0 6-7 6',redo:'M20 5v6h-6m6 0C14 2 4 6 4 14q0 6 7 6',
 play:'M5 4l15 8-15 8z',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 save:'M5 3h11l4 4v14H4V3z M8 3v6h8V3M8 21v-8h8v8',edit:'M4 20l5-1 12-12-4-4L4 16zM14 6l4 4',
 upload:'M12 16V3m-6 6 6-6 6 6M4 15v6h16v-6',check:'M4 12l5 5L20 6'
};
const icon=(n,size=16)=>paths[n]?'<svg viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>':'';
const btn=(action,label,i='',cls='',id='',hint='')=>`<button type="button" class="${cls}" data-act="${action}" data-id="${esc(id)}" ${hint?'title="'+esc(hint)+'" aria-label="'+esc(hint)+'"':''}>${icon(i)}${esc(label)}</button>`;
const tool=(a,i,t,id='')=>btn(a,'',i,'ghost sq',id,t);
const text=(name,value,id,extra='')=>`<label>${esc(name)}<input id="${id}" value="${esc(value)}" ${extra}></label>`;
const area=(name,value,id,cls='')=>`<label>${esc(name)}<textarea class="${cls}" id="${id}" spellcheck="false">${esc(value)}</textarea></label>`;
const tabs={page:'Pages',section:'Sections',style:'Shared CSS',image:'Images',settings:'Settings'};
const singular={page:'page',section:'section',style:'stylesheet'};
root.innerHTML=`<link rel="stylesheet" href="${esc(cfg.assets)}studio.css?v=1.2.1"><main>Loading pages…</main>`;
let records=[],reserved=[],token=cfg.token,tab='page',doc=null,selected=0,mode='edit',device='desktop',field='html',panel='element',dirty=false,undo=[],redo=[],current=null,saving=false,queue=Promise.resolve(),timer;
const pageUrl=slug=>cfg.root+(slug==='home'?'':slug);
const settings=()=>records.find(r=>r.kind==='settings').body;
const find=id=>records.find(r=>r.id===Number(id));
const blocks=()=>doc.body.blocks;
const active=()=>blocks()[selected];
const name=b=>b.section?find(b.section)?.title||'Missing section':b.name||'Custom HTML';
const tpl=b=>({name:b.name,html:b.html,css:b.css,js:b.js});
function toast(message,bad=false) {
 $('.notice')?.remove();
 const el=document.createElement('div');el.className='notice'+(bad?' bad':'');el.role='status';el.textContent=message;
 ($('dialog[open]')||root).append(el);setTimeout(()=>el.remove(),4300);
}
function api(op,payload={},image){
 const body=JSON.stringify(payload);
 const request=async()=>{

   const f=new FormData();f.set('op',op);f.set('payload',body);f.set('tp_studio',token);
   if(image)f.set('image',image);
   const res=await fetch(cfg.api,{method:'POST',body:f,headers:{'X-Requested-With':'XMLHttpRequest'}});
   let data;
   try{data=await res.json()}catch{throw Error('Request failed. Check your session, PHP upload limits and server log.')}
   if(data.token)token=data.token;
   if(!res.ok||data.error)throw Error(data.error||'Request failed');
   return data;
 };
 const p=queue.then(request);queue=p.catch(()=>{});return p;
}
function update(data){records=data.records;reserved=data.reserved}
function modal(title,html,narrow=false){
 const d=document.createElement('dialog');if(narrow)d.className='narrow';
 d.innerHTML=`<header class="bar"><h2>${esc(title)}</h2>${tool('close','close','Close')}</header>${html}`;
 d.onclose=()=>d.remove();root.append(d);d.showModal();return d;
}
function confirmBox(title,message,accept,callback){
 const d=modal(title,`<div class="pad stack"><p>${esc(message)}</p><div class="bar">${btn('close','Cancel')}<button class="danger" id="confirm">${esc(accept)}</button></div></div>`,true);
 $('#confirm',d).onclick=async e=>{e.target.disabled=true;try{await callback();d.close()}catch(err){toast(err.message,true);e.target.disabled=false}};
}
const uploadButton=()=>`<label class="btn primary">${icon('upload')} Upload image<input hidden type="file" accept="image/png,image/jpeg,image/webp" data-upload></label>`;
function home(){
 const screen=$('main');
 screen.innerHTML=`<div class="bar wrap"><div><h2>Page studio</h2><p>Design pages and manage shared content.</p></div>
 ${singular[tab]?btn('new','New '+singular[tab],'add','primary'):tab==='image'?uploadButton():btn('saveSettings','Save settings','save','primary')}</div>
 <nav class="tabs">${Object.entries(tabs).map(([k,v])=>btn('tab',v,k,k===tab?'active':'',k)).join('')}</nav><div id="content" class="stack"></div>`;
 const content=$('#content');
 if(tab==='settings')return options(content);
 if(tab==='image'){content.innerHTML=mediaPane();return images(content)}
 const rows=records.filter(r=>r.kind===tab);
 const note={page:'',section:'Edit a section here to update every page using it. Linked sections are locked in the page editor.',style:'Attach a stylesheet to several pages or sections from the designer’s Page or Section tab.'}[tab];
 content.innerHTML=(note?'<div class="banner">'+note+'</div>':'')+(rows.length?`<div class="bar"><strong>${rows.length} ${rows.length===1?singular[tab]:tabs[tab].toLowerCase()}</strong><input id="search" style="max-width:250px" placeholder="Search by title or URL"></div><div class="list"></div>`:`<div class="empty"><div class="tile">${icon(tab,32)}</div><h2>${tab==='page'?'Build your first page':'Create a '+singular[tab]}</h2><p>${tab==='page'?'Start with an editable studio layout or build from a blank canvas. New pages stay private until you publish.':note}</p>${btn('new','New '+singular[tab],'add','primary')}</div>`);
 if(!rows.length)return;
 const draw=()=>{$('.list').innerHTML=rows.filter(r=>(r.title+' '+(r.slug||'')).toLowerCase().includes($('#search').value.toLowerCase())).map(r=>`<div class="item">
 <div class="tile">${icon(tab,20)}</div><div class="grow"><button class="title cut ghost" data-act="edit" data-id="${r.id}">${esc(r.title)}</button><small class="cut">${r.slug?'/'+esc(r.slug)+' · ':''}${esc(r.updated_at)}</small></div>
 ${r.slug?`<span class="badge ${r.published?'live':''}">${reserved.includes(r.slug)?'Reserved URL':r.published?'Published':'Draft'}</span>`:''}
 ${r.published?'<a class="btn ghost sq" title="Open page" target="_blank" rel="noopener" href="'+esc(pageUrl(r.slug))+'">'+icon('open')+'</a>':''}
 ${btn('edit','Edit','edit','',r.id)}${tool('duplicate','copy','Duplicate',r.id)}${tool('remove','delete','Delete',r.id)}</div>`).join('')||'<p>No matches.</p>'};
 $('#search').oninput=draw;draw();
}
function options(content){
 const s=settings();
 content.innerHTML=`<h3>Theme colors</h3><p>Use <code>var(--brand)</code> or any named color in your CSS. Changes affect all published pages.</p><div class="swatches"></div><div class="row"><input style="max-width:240px" id="colorKey" placeholder="New name, e.g. ocean">${btn('addColor','Add color','add')}</div>
 ${text('Maximum image dimension in pixels',s.limit,'limit','type="number" min="100" max="4096"')}<small>New uploads only. Smaller images keep their original size.</small>
 ${area('Global CSS · all pages',s.css,'global','source')}${btn('saveSettings','Save settings','save','primary')}`;
 for(const [key,value] of Object.entries(s.colors))colorRow(key,value);
}
function colorRow(k,v){$('.swatches').insertAdjacentHTML('beforeend',`<label><input type="color" value="${esc(v)}" data-key="${esc(k)}"><span>--${esc(k)}</span></label>`)}
function create(){
 if(tab==='style')return styleEdit({kind:'style',title:'',body:{css:''}});
 const d=modal(tab==='page'?'New page':'New reusable section',`<form class="pad stack">${text('Title','','title','required maxlength="150" placeholder="About us"')}
 ${tab==='page'?text('URL slug','','slug','required maxlength="120" placeholder="about-us"')+'<small id="address"></small>':''}
 <label>Starting point<select id="start">${tab==='page'?'<option value="site">Fieldwork · studio landing page</option>':'<option value="nav">Studio header</option><option value="foot">Simple footer</option>'}<option value="blank">Blank canvas</option></select></label>
 <button class="primary">Open designer →</button></form>`,true);
 let manual=false;
 const slug=$('#slug',d);
 if(slug){
  slug.oninput=()=>{manual=true;$('#address',d).textContent=pageUrl(slug.value)};
  $('#title',d).oninput=e=>{if(!manual)slug.value=e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');$('#address',d).textContent=pageUrl(slug.value)};
 }
 $('form',d).onsubmit=e=>{
  e.preventDefault();
  const val=slug?.value.trim()||'';
  if(!$('#title',d).value.trim())return toast('Enter a title.',true);
  if(slug&&(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(val)||reserved.includes(val)||records.some(r=>r.slug===val)))return toast('Use an available slug with lowercase letters, numbers and hyphens.',true);
  const picks={site:[0,1,4,3,11,13],nav:[0],foot:[13],blank:[]}[$('#start',d).value];
  openEditor({title:$('#title',d).value.trim(),slug:val,kind:tab,published:false,body:{blocks:picks.map(i=>tpl(catalog[i])),css:'',styles:[]}});
  d.close();
 };
}
function styleEdit(item){
 const d=modal('Shared stylesheet',`<div class="pad stack">${text('Name',item.title,'styleTitle')}${area('CSS',item.body.css,'styleCss','source')}<p>Saving updates every page using this stylesheet.</p><button class="primary" id="styleSave">Save stylesheet</button></div>`);
 $('#styleSave',d).onclick=async e=>{
  e.target.disabled=true;
  try{update(await api('save',{...item,title:$('#styleTitle',d).value,body:{css:$('#styleCss',d).value}}));d.close();home()}catch(err){toast(err.message,true)}finally{e.target.disabled=false}
 };
}
function mediaPane(){return `<small>JPEG, PNG or WebP · 8 MB and 16 megapixels maximum · resized to ${settings().limit}px</small><div class="media">Loading images…</div>`}
async function images(container,provided){
 const files=provided||(await api('images')).images;
 const grid=$('.media',container);if(!grid)return;
 grid.innerHTML=files.map(im=>`<div class="picture"><button data-act="chooseImage" data-id="${esc(im.url)}"><img loading="lazy" src="${esc(im.url)}" alt="Uploaded image"><small>${im.width} × ${im.height} &nbsp; ${doc?'Use image':'Copy link'}</small></button><div class="itemActions">${btn('zoom','Preview','open','sm',im.url)}${tool('erase','delete','Delete image',im.url)}</div></div>`).join('')||'<p>No images yet.</p>';
}
function mediaDialog(insertImage=false){
 const d=modal('Image library',`<div class="pad stack"><div>${uploadButton()}</div>${mediaPane()}</div>`);
 d.dataset.insert=insertImage==='share'?'share':insertImage?'yes':'no';
 images(d).catch(e=>toast(e.message,true));
}
root.addEventListener('change',async e=>{
 if(!e.target.matches('[data-upload]')||!e.target.files.length)return;
 const el=e.target,container=el.closest('dialog')||$('main');
 el.disabled=true;
 try{const result=await api('upload',{},el.files[0]);await images(container,result.images);toast('Image uploaded')}catch(err){toast(err.message,true)}
 finally{el.value='';el.disabled=false}
});
// Build styles in the same order as the PHP renderer.
function assemble(design,editing=false){
 const s=settings(),shared=new Map(),css=[],local=[],scripts=[];
 const vars=Object.entries(s.colors).map(([k,v])=>'--'+k+':'+v+';').join('');
 function walk(body,outer){
  for(const id of body.styles||[])if(find(id))shared.set(id,find(id).body.css);
  const html=body.blocks.map((b,i)=>{
   let inner='';
   if(b.section){const section=find(b.section);if(section)inner=walk(section.body,false)}
   else{css.push(b.css);inner=b.html;if(b.js.trim())scripts.push(b.js)}
   return editing&&outer?`<div data-tp-layer="${i}" style="display:contents">${inner}</div>`:inner;
  }).join('\n');
  local.push(body.css);return html;
 }
 const html=walk(design,true);
 const full=[...new Set([':root{'+vars+'}',cfg.base,s.css,...shared.values(),...css,...local].map(x=>x.trim()).filter(Boolean))].join('\n');
 return {html,css:full,scripts};
}
function render(frame,design,editing=false,run=false){
 const out=assemble(design,editing);
 const policy="default-src 'none'; img-src data: blob: https: http:; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'; script-src "+(run?"'unsafe-inline'":"'none'");
 const styles=out.css.replace(/<\/style/gi,'<\\/style')+(editing?`
 [data-tp-layer]>*:hover{outline:2px dotted #7863e6;outline-offset:-2px}
 [data-tp-layer].tp-focus>*{outline:2px solid #6852ec;outline-offset:-2px}
 [data-tp-layer] *{cursor:crosshair!important}
 [data-tp-picked]{outline:2px solid #ff7548!important;outline-offset:-2px!important}`:'');
 frame.setAttribute('sandbox',editing?'allow-same-origin':run?'allow-scripts':'');
 frame.referrerPolicy='no-referrer';
 if(editing)frame.onload=()=>bindCanvas(frame);
 const scripts=run?out.scripts.map(js=>'<script>(function(){\n'+js.replace(/<\/script/gi,'<\\/script')+'\n})();<\/script>').join(''):'';
 frame.srcdoc=`<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${styles}</style></head><body>${out.html}${scripts}</body></html>`;
}
function matchesBlock(term,b){
 const content=[b.name,b.category,b.html?.replace(/<[^>]+>/g,' ')].join(' ').toLowerCase();
 return term.trim().toLowerCase().split(/\s+/).every(word=>content.includes(word));
}
function browser(){
 const sections=doc.kind==='page'?records.filter(r=>r.kind==='section').map(r=>({section:r.id,category:'Sections',name:r.title})):[];
 const list=[...catalog,...sections],cats=['All',...new Set(list.map(b=>b.category))];
 const d=modal('Block browser',`<div class="browser"><div class="library"><select id="category" aria-label="Category">${cats.map(c=>'<option>'+c+'</option>').join('')}</select><input type="search" id="filter" placeholder="Search blocks" aria-label="Search blocks"><small id="matchCount"></small><div class="choices"></div></div><div class="example"><iframe title="Block preview" sandbox></iframe><div class="bar"><div class="grow"><b id="blockTitle"></b><br><small>Double-click to insert</small></div><button class="primary" id="insert">+ Add block</button></div></div></div>`);
 let choice;
 const choose=(i)=>{
   choice=list[i];all('.choices button',d).forEach(b=>b.classList.toggle('active',+b.dataset.index===i));
   $('#blockTitle',d).textContent=choice?.name||'No matching blocks';
   $('#insert',d).disabled=!choice;
   render($('iframe',d),{blocks:choice?[choice]:[],styles:[],css:''},false,true);
 };
 const add=()=>{if(choice){d.close();insert(choice.section?{section:choice.section}:tpl(choice));if(choice.category==='Custom'){mode='code';draw()}}};
 function filter(){
   const cat=$('#category',d).value,term=$('#filter',d).value.toLowerCase();
   const matches=list.map((b,i)=>({b,i})).filter(({b})=>(cat==='All'||cat===b.category)&&matchesBlock(term,b));
   $('#matchCount',d).textContent=matches.length+' of '+list.length+' blocks';
   $('.choices',d).innerHTML=matches.map(({b,i})=>`<button data-index="${i}" class="ghost">${icon(b.section?'lock':b.category==='Custom'?'code':'section')} ${esc(b.name)}</button>`).join('');
   all('[data-index]',d).forEach(b=>{b.onclick=()=>choose(+b.dataset.index);b.ondblclick=add});
   choose(matches[0]?.i??-1);
 }
 $('#category',d).onchange=filter;$('#filter',d).oninput=filter;$('#insert',d).onclick=add;filter();
}
const sizeObserver=new ResizeObserver(entries=>{
 const f=entries[0]?.target;
 if(f&&f===$('#canvas')&&$('#size'))$('#size').textContent=f.clientWidth+' px';
});
let layerTerm='';
let oldOverflow='',lastEdit=0,scrollY=0,jump=true;
function openEditor(r){
 layerTerm='';doc=r;selected=blocks().length>1?1:0;dirty=!doc.id;mode='edit';panel='element';device='desktop';field='html';undo=[];redo=[];current=null;scrollY=0;jump=false;
 oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
 // A separate fixed host avoids transformed admin layouts clipping the workspace.
 document.body.append(host);$('main').hidden=true;
 const editor=document.createElement('div');editor.className='studio';root.append(editor);draw();
}
function leave(){
 sizeObserver.disconnect();clearTimeout(timer);doc=null;current=null;document.body.style.overflow=oldOverflow;
 $('.studio').remove();anchor.after(host);$('main').hidden=false;home();
}
const anchor=document.createComment('Thunder Pages');
host.before(anchor);
function changed(typing=false){
 const now=Date.now();
 if(!typing||now-lastEdit>550){
   undo.push([clone(doc),selected]);if(undo.length>45)undo.shift();
 }
 lastEdit=typing?now:0;dirty=true;redo=[];status();
}
function restore(from,to){
 if(!from.length)return;
 to.push([clone(doc),selected]);[doc,selected]=from.pop();dirty=true;lastEdit=0;jump=true;
 if(!active()||active().section)mode='edit';
 draw();
}
function status(){
 if(!doc)return;
 $('#state').textContent=saving?'Saving…':dirty?'Unsaved changes':doc.kind==='section'?'Shared section':doc.published?'Published':'Draft';
 $('#heading').textContent=doc.title||'Untitled';
 for(const act of ['save','publish','draft']){const b=$('[data-act="'+act+'"]');if(b)b.disabled=saving}
}
function insert(b){
 layerTerm='';changed();selected=blocks().length?selected+1:0;blocks().splice(selected,0,b);mode='edit';panel='element';jump=true;field='html';draw();
}
function draw(){
 clearTimeout(timer);
 const previous=$('#canvas');
 if(previous?.contentDocument)scrollY=previous.contentWindow.scrollY;
 current=null;
 const play=mode==='preview',code=mode==='code',page=doc.kind==='page';
 $('.studio').innerHTML=`<div class="top bar"><div class="row">
 ${tool('back','back','Return to list')}<span class="brand">${icon('layers',22)}</span><div class="heading"><b class="cut" id="heading"></b><small id="state"></small></div></div>
 <div class="devices">${['desktop','tablet','mobile'].map(k=>btn('device','',k,'sq '+(device===k?'active':''),k,k)).join('')}</div>
 <div class="row">${play?'':tool('undo','undo','Undo')+tool('redo','redo','Redo')}
 ${btn('preview',play?'Edit':'Preview',play?'edit':'play','ghost')}
 ${page&&doc.published?btn('draft','Unpublish','','ghost'):''}
 ${btn('save',page&&!doc.published?'Save draft':'Save changes','save',page&&!doc.published?'':'primary')}
 ${page&&!doc.published?btn('publish','Publish','upload','primary'):''}</div></div>
 <div class="workspace ${play?'preview':code?'code':''}">
 ${play?'':code?'<aside class="codebox"></aside>':'<aside class="rail"></aside>'}
 <div class="canvas"><div class="bar"><span class="cut">${play?'Sandbox preview · JavaScript enabled':code?'Code preview · scripts paused':'Design · select an element'}</span><span id="size"></span></div>
 ${blocks().length?'<iframe id="canvas" title="Page canvas"></iframe>':'<div class="empty"><h2>Start building</h2>'+btn('browse','Add a block','add','primary')+'</div>'}</div>
 ${play||code?'':'<aside class="inspector"></aside>'}</div>`;
 if(code)source();else if(!play){layers();inspect()}
 sizeObserver.disconnect();if($('#canvas'))sizeObserver.observe($('#canvas'));status();resize();refresh();
}
function resize(){
 const f=$('#canvas');if(!f)return;
 f.style.maxWidth=({desktop:'100%',tablet:'768px',mobile:'390px'})[device];
 requestAnimationFrame(()=>{if($('#size'))$('#size').textContent=f.clientWidth+' px'});
}
function refresh(){
 const f=$('#canvas');if(!f)return;
 if(f.contentDocument)scrollY=f.contentWindow.scrollY||scrollY;
 render(f,doc.body,mode!=='preview',mode==='preview');
}
function layers(){
 const rail=$('.rail');if(!rail)return;
 rail.innerHTML=`<div class="bar"><span class="label">Blocks · ${blocks().length}</span>${tool('browse','add','Insert block')}</div>
 <input type="search" placeholder="Filter blocks" aria-label="Filter page blocks" id="layerSearch" value="${esc(layerTerm)}">
 <div class="layers">${blocks().map((b,i)=>`<button class="layer ${i===selected?'active':'ghost'}" data-act="select" data-id="${i}">${icon(b.section?'lock':'layers',14)}<span class="cut">${esc(name(b))}</span></button>`).join('')}</div>
 ${active()?'<div class="tools">'+tool('up','up','Move up')+tool('down','down','Move down')+tool('copy','copy','Duplicate block')+tool('trash','delete','Remove block')+'</div>':''}
 ${btn('browse','Add block','add','primary insert')}${btn('custom','Custom HTML','code','insert')}${btn('addImage','Image','image','insert')}
 ${doc.kind==='page'?btn('sections','Link section','lock','insert'):''}
 <p style="margin:13px 5px">Blocks are inserted after your selection.</p>`;
 const search=$('#layerSearch');
 search.oninput=()=>{
   layerTerm=search.value;
   all('.layer',rail).forEach((el,i)=>{
     const b=blocks()[i];
     el.hidden=!matchesBlock(layerTerm,{...b,name:name(b)});
   });
 };
 search.oninput();
}
function source(){
 const b=active();
 $('.codebox').innerHTML=`<div class="bar"><select class="grow" id="blockSelect">${blocks().map((x,i)=>`<option value="${i}" ${i===selected?'selected':''} ${x.section?'disabled':''}>${esc(name(x))}</option>`).join('')}</select>${btn('design','Design','edit','ghost')}</div>
 <div class="tabs">${['html','css','js'].map(k=>btn('field',k.toUpperCase(),'',k===field?'active':'ghost',k)).join('')}</div>
 <textarea spellcheck="false" aria-label="${field}" class="source" id="source">${esc(b[field])}</textarea><small>Paste ${field==='html'?'an HTML fragment':field==='css'?'CSS without style tags':'JavaScript without script tags'}. Run scripts in Preview.</small>`;
 $('#blockSelect').onchange=e=>{selected=+e.target.value;jump=true;source();focusLayer()};
 $('#source').oninput=e=>{changed(true);b[field]=e.target.value;clearTimeout(timer);timer=setTimeout(refresh,260)};
}
function focusLayer(){
 const f=$('#canvas'),d=f?.contentDocument;if(!d)return;
 all('[data-tp-layer]',d).forEach((el,i)=>el.classList.toggle('tp-focus',i===selected));
 const item=d.querySelector('[data-tp-layer="'+selected+'"]')?.firstElementChild;
 if(jump&&item){item.scrollIntoView({block:'nearest'});jump=false}
}
let finishText=null;
root.addEventListener('pointerdown',()=>finishText?.(),true);
function inlineText(e,d){
 if(mode!=='edit'||!current||active()?.section||finishText||current.closest('svg,textarea,select,script,style'))return;
 const pos=d.caretPositionFromPoint?.(e.clientX,e.clientY);
 let node=pos?.offsetNode||d.caretRangeFromPoint?.(e.clientX,e.clientY)?.startContainer;
 const nodes=Array.from(current.childNodes).filter(n=>n.nodeType===3&&n.data.trim());
 if(!nodes.includes(node))node=nodes[0];
 if(!node)return;
 e.preventDefault();
 const input=$('#node'+nodes.indexOf(node)),span=d.createElement('span');
 const original=node.data;
 span.contentEditable='plaintext-only';
 span.style.cssText='cursor:text!important;outline:2px solid #6852ec;background:#8875ff20;white-space:pre-wrap;user-select:text!important';
 span.textContent=original;node.replaceWith(span);
 const finish=finishText=(cancel=false)=>{
   if(finishText!==finish)return;
   finishText=null;
   const value=cancel?original:span.textContent;
   span.replaceWith(node);
   if(value!==original){
     lastEdit=0;syncElement(()=>node.data=value);lastEdit=0;
     if(input)input.value=value;
   }
   d.getSelection()?.removeAllRanges();
 };
 span.onblur=()=>finish();
 span.onkeydown=event=>{
   if(['Escape','Enter'].includes(event.key)&&!event.isComposing){event.preventDefault();finish(event.key==='Escape')}
   if((event.ctrlKey||event.metaKey)&&event.key==='s'){event.preventDefault();finish();save(doc.published).catch(err=>toast(err.message,true))}
 };
 span.focus();d.getSelection().selectAllChildren(span);
}
function changeItem(copy){
 if(!current||active()?.section||!current.isConnected)return;
 const layer=current.closest('[data-tp-layer]');
 if(!layer||+layer.dataset.tpLayer!==selected||layer===current)return;
 changed();
 current.removeAttribute('data-tp-picked');
 if(copy){
   const next=current.cloneNode(true),ids=new Map();
   const elements=[next,...all('*',next)];
   for(const el of elements.filter(el=>el.id)){
     let suffix=1;
     while(layer.ownerDocument.getElementById(el.id+'-copy'+suffix))suffix++;
     ids.set(el.id,el.id+'-copy'+suffix);el.id=ids.get(el.id);
   }
   for(const el of elements){
     for(const attr of ['for','aria-labelledby','aria-describedby','aria-controls','headers']){
       if(el.hasAttribute(attr))el.setAttribute(attr,el.getAttribute(attr).split(' ').map(id=>ids.get(id)||id).join(' '));
     }
     const href=el.getAttribute('href');
     if(href?.startsWith('#')&&ids.has(href.slice(1)))el.setAttribute('href','#'+ids.get(href.slice(1)));
   }
   current.after(next);current=next;
 }else{
   const parent=current.parentElement;current.remove();current=parent===layer?null:parent;
 }
 active().html=layer.innerHTML;
 current?.setAttribute('data-tp-picked','');current?.scrollIntoView({block:'nearest'});
 inspect();
}
function bindCanvas(f){
 const d=f.contentDocument;if(!d||!doc)return;
 f.contentWindow.scrollTo(0,scrollY);
 focusLayer();
 d.addEventListener('submit',e=>e.preventDefault(),true);
 d.addEventListener('dblclick',e=>inlineText(e,d),true);
 d.addEventListener('pointerdown',e=>{if(!e.target.isContentEditable)finishText?.()},true);
 d.addEventListener('click',e=>{
   if(finishText&&e.target.isContentEditable)return;
   e.preventDefault();e.stopImmediatePropagation();if(mode!=='edit')return;
   const el=e.target.closest('svg')||e.target;
   const layer=el.closest('[data-tp-layer]');if(!layer)return;
   const idx=Number(layer.dataset.tpLayer);if(!blocks()[idx])return;
   current?.removeAttribute('data-tp-picked');current=null;selected=idx;panel='element';lastEdit=0;
   if(!active().section&&el!==layer){current=el;el.setAttribute('data-tp-picked','')}
   focusLayer();layers();inspect();
 },true);
}
function syncElement(fn){
 if(!current||active()?.section)return;
 changed(true);fn(current);current.removeAttribute('data-tp-picked');
 active().html=current.closest('[data-tp-layer]').innerHTML;
 current.setAttribute('data-tp-picked','');
}
function seoPanel(fields){
 const seo=doc.body.seo||{};
 const address=pageUrl(doc.slug);
 fields.innerHTML=`
 <div class="snippet"><small>Search preview</small><div id="seoUrl"></div><strong id="seoHeading"></strong><p id="seoCopy"></p></div>
 ${text('SEO title',seo.title,'seoTitle','maxlength="200"')}
 <small id="titleLength"></small>
 ${area('Meta description',seo.description,'seoDescription')}
 <small id="descriptionLength"></small>
 ${text('Canonical URL',seo.canonical,'seoCanonical','type="url"')}
 <small>Leave blank to follow the page URL automatically.</small>
 <label class="check"><input type="checkbox" id="noindex" ${seo.noindex?'checked':''}>Request no indexing</label>
 <small>The page remains publicly accessible.</small>
 <hr><h3>Social sharing</h3>
 <p>Uses the title and description above.</p>
 ${seo.image?`<img class="shareThumb" alt="" src="${esc(seo.image)}">` : ''}
 ${btn('shareImage',seo.image?'Replace image':'Choose image','image')}
 ${seo.image?text('Image description',seo.alt,'seoAlt','maxlength="500"')+btn('clearShare','Remove image','delete','ghost'):''}`;
 $('#seoTitle').placeholder=doc.title;
 $('#seoCanonical').placeholder=address;
 $('#seoDescription').maxLength=600;
 const preview=()=>{
   const title=seo.title?.trim()||doc.title,description=seo.description?.trim()||'';
   $('#seoUrl').textContent=seo.canonical?.trim()||address;
   $('#seoHeading').textContent=title;
   $('#seoCopy').textContent=description||'Add a short summary of this page.';
   $('#titleLength').textContent=Array.from(title).length+' characters · defaults to page title';
   $('#descriptionLength').textContent=Array.from(description).length+' characters';
 };
 for(const key of ['title','description','canonical','alt','noindex']){
   const el=$(key==='noindex'?'#noindex':'#seo'+key[0].toUpperCase()+key.slice(1));
   if(el)el.oninput=()=>{
     changed(key!=='noindex');doc.body.seo=seo;
     seo[key]=key==='noindex'?el.checked:el.value;preview();
   };
 }
 preview();
}
function setShareImage(image){
 changed();doc.body.seo={...doc.body.seo,image,alt:''};inspect();
 $('.inspector').scrollTop=$('.inspector').scrollHeight;
}
function inspect(){
 const el=$('.inspector');if(!el)return;el.scrollTop=0;
 const b=active(),page=doc.kind==='page';
 el.innerHTML=`<div class="stack"><div class="tabs">${btn('panel','Element','',panel==='element'?'active':'','element')}${btn('panel',page?'Page':'Section','',panel==='page'?'active':'','page')}${page?btn('panel','SEO','',panel==='seo'?'active':'','seo'):''}</div><div id="fields" class="stack"></div></div>`;
 const fields=$('#fields');
 if(page&&panel==='seo')return seoPanel(fields);
 if(panel==='page'){
  const styles=records.filter(r=>r.kind==='style');
  fields.innerHTML=text('Title',doc.title,'docTitle')+(page?text('URL slug',doc.slug,'docSlug')+'<small class="break" id="docUrl"></small>':'<p>Saving updates every linked page.</p>')+
    '<hr><h3>Shared styles</h3>'+(styles.map(r=>`<label class="check"><input type="checkbox" data-style="${r.id}" ${doc.body.styles.includes(r.id)?'checked':''}>${esc(r.title)}</label>`).join('')||'<p>Create a stylesheet in Shared CSS to use it here.</p>')+
    area(page?'Page-wide CSS':'Section CSS',doc.body.css,'pageCss','source')+'<p>Applied after block CSS. Use var(--accent) or another theme color.</p>';
  $('#docTitle').oninput=e=>{changed(true);doc.title=e.target.value;status()};
  if(page){
   const address=()=>{$('#docUrl').textContent=reserved.includes(doc.slug)?'Reserved by another route':pageUrl(doc.slug)};
   $('#docSlug').oninput=e=>{changed(true);doc.slug=e.target.value.trim().toLowerCase();address()};address();
  }
  all('[data-style]').forEach(box=>box.onchange=()=>{changed();doc.body.styles=all('[data-style]:checked').map(x=>+x.dataset.style);current=null;refresh()});
  $('#pageCss').oninput=e=>{changed(true);doc.body.css=e.target.value;current=null;clearTimeout(timer);timer=setTimeout(refresh,250)};
  return;
 }
 if(!b){fields.innerHTML='<p>Add a block to start editing.</p>';return}
 if(b.section){fields.innerHTML='<h3>'+esc(name(b))+'</h3><div class="banner">Linked section · locked</div><p>Edit the original in Sections. You can reorder or remove this reference without changing its contents.</p>';return}
 fields.innerHTML=text('Block name',b.name,'blockName')+btn('code','View code','code')+'<hr>';
 $('#blockName').oninput=e=>{changed(true);b.name=e.target.value;layers()};
 if(!current){fields.insertAdjacentHTML('beforeend','<p>Select text, a link, an image or another element on the canvas to edit its properties. Double-click text to type directly.</p>');return}
 properties(fields);
}
function properties(fields){
 const el=current,tag=el.localName,link=el.closest('a'),isImage=tag==='img';
 const part=document.createElement('div');part.className='stack';fields.append(part);
 const nodes=Array.from(el.childNodes).filter(n=>n.nodeType===3&&n.textContent.trim());
 const attrs=['id','class','title'];
 if(isImage)attrs.unshift('src','alt','width','height');
 if(['input','textarea','button'].includes(tag))attrs.unshift('name','value','placeholder');
 const palette=Object.entries(settings().colors);
 const colors=(key,label)=>`<label>${label}<input data-css="${key}" value="${esc(el.style[key])}" placeholder="CSS value"></label><div class="mini">${palette.map(([k,v])=>`<button style="background:${v}" title="--${esc(k)}" data-color="${esc(k)}" data-prop="${key}"></button>`).join('')}</div>`;
 part.innerHTML=`<div class="bar"><h3>&lt;${esc(tag)}&gt;</h3>${el.parentElement.closest('[data-tp-layer]')!==el.parentElement?btn('parent','Parent','up','sm'):''}</div>
 <div class="itemActions">${btn('cloneItem','Duplicate','copy','sm')}${btn('deleteItem','Delete','delete','sm danger')}</div>
 ${nodes.map((n,i)=>area(nodes.length===1?'Text':'Text '+(i+1),n.textContent,'node'+i)).join('')}
 ${isImage?btn('media','Browse images','image','active'):''}
 ${link?text('Link URL',link.getAttribute('href'),'linkUrl')+'<label class="check"><input type="checkbox" id="newTab" '+(link.target==='_blank'?'checked':'')+'>Open in a new tab</label>':''}
 ${attrs.map(a=>text(a==='class'?'CSS classes':a==='alt'?'Alternative text':a.toUpperCase(),el.getAttribute(a),'attr-'+a)).join('')}
 <hr><h3>Appearance</h3>${colors('color','Text color')}${colors('backgroundColor','Background')}
 <label>Alignment<select data-css="textAlign">${['','left','center','right','justify'].map(x=>`<option value="${x}" ${el.style.textAlign===x?'selected':''}>${x||'Inherit'}</option>`).join('')}</select></label>
 ${['fontSize','padding','margin','borderRadius'].map(k=>`<label>${k.replace(/[A-Z]/g,c=>' '+c.toLowerCase())}<input data-css="${k}" value="${esc(el.style[k])}" placeholder="e.g. 16px"></label>`).join('')}`;
 nodes.forEach((n,i)=>$('#node'+i).oninput=e=>syncElement(()=>n.textContent=e.target.value));
 attrs.forEach(a=>$('#attr-'+a).oninput=e=>syncElement(x=>{if(e.target.value||a==='alt')x.setAttribute(a,e.target.value);else x.removeAttribute(a)}));
 if(link){
  $('#linkUrl').oninput=e=>syncElement(()=>link.setAttribute('href',e.target.value));
  $('#newTab').onchange=e=>syncElement(()=>{if(e.target.checked){link.target='_blank';link.relList.add('noopener')}else link.removeAttribute('target')});
 }
 all('[data-css]',part).forEach(input=>input.oninput=()=>syncElement(x=>x.style[input.dataset.css]=input.value));
 all('[data-color]',part).forEach(dot=>dot.onclick=()=>{const input=$('[data-css="'+dot.dataset.prop+'"]');input.value='var(--'+dot.dataset.color+')';input.oninput()});
}
async function save(live){
 if(saving)return;
 if(!doc.title.trim()||(doc.kind==='page'&&!doc.slug)){panel='page';mode='edit';draw();return toast('Enter a title and page URL.',true)}
 saving=true;status();
 const snapshot=JSON.stringify(doc);
 try{
  const data=await api('save',{...doc,published:live});
  update(data);
  const more=JSON.stringify(doc)!==snapshot;
  Object.assign(doc,{id:data.record.id,revision:data.record.revision,published:data.record.published});
  if(!more)Object.assign(doc,data.record);
  dirty=more;undo=[];redo=[];draw();toast(more?'Saved. Newer edits are still pending.':doc.kind==='section'?'Section saved':live?'Page published':'Draft saved');
 }finally{saving=false;status()}
}
async function dispatch(act,id,button){
 switch(act){
 case 'close':button.closest('dialog').close();break;
 case 'tab':tab=id;await home();break;
 case 'new':create();break;
 case 'duplicate':case 'edit':{
  const item=(await api('read',{id})).record;
  if(act==='duplicate'){delete item.id;delete item.revision;item.published=false;item.title+=' copy';if(item.slug)item.slug+='-copy';if(item.body.seo)item.body.seo.canonical=''}
  if(item.kind==='style')styleEdit(item);else openEditor(item);break;
 }
 case 'remove':{
  const item=find(id);confirmBox('Delete '+singular[item.kind]+'?','“'+item.title+'” will be permanently removed.','Delete',async()=>{update(await api('delete',{id:item.id,revision:item.revision}));home()});break;
 }
 case 'saveSettings':{
  const colors=Object.fromEntries(all('[data-key]').map(el=>[el.dataset.key,el.value]));
  update(await api('save',{...records.find(r=>r.kind==='settings'),body:{colors,limit:+$('#limit').value,css:$('#global').value}}));
  toast('Site settings saved');break;
 }
 case 'addColor':{
  const k=$('#colorKey').value.trim().toLowerCase();
  if(!/^[a-z][a-z0-9-]{0,39}$/.test(k)||all('[data-key]').some(x=>x.dataset.key===k))return toast('Choose a unique name like ocean-blue.',true);
  colorRow(k,'#64748b');$('#colorKey').value='';break;
 }
 case 'addImage':mediaDialog(true);break;
 case 'media':mediaDialog();break;
 case 'zoom':{
  const d=modal('Image preview','<img alt="Full image" src="'+esc(id)+'">');
  d.className='lightbox';d.querySelector('img').onclick=()=>d.close();break;
 }
 case 'erase':{
  const container=button.closest('dialog')||$('main');
  if(doc&&JSON.stringify(doc.body).includes(id))return toast('Save this design before removing its gallery image.',true);
  confirmBox('Delete gallery image?','Saved designs keep their copies. External links to the original will stop working.','Delete',async()=>{
   const result=await api('removeImage',{url:id});update(result);
   await images(container,result.images);
  });break;
 }
 case 'shareImage':mediaDialog('share');break;
 case 'clearShare':setShareImage('');break;
 case 'chooseImage':
  if(button.closest('dialog')?.dataset.insert==='share'){button.closest('dialog').close();setShareImage(id);break}
  if(!doc){try{await navigator.clipboard.writeText(id);toast('Image link copied')}catch{prompt('Image URL',id)}}
  else if(button.closest('dialog').dataset.insert==='yes'){
   button.closest('dialog').close();
   const b=tpl(catalog.find(b=>b.name==='Image and caption'));
   b.html='<figure class="grove-photo"><img src="'+esc(id)+'" alt=""></figure>';
   b.name='Image';insert(b);
  }
  else{syncElement(el=>{el.src=id;el.removeAttribute('srcset')});button.closest('dialog').close();inspect()}break;
 case 'back':if(saving)return;if(dirty)confirmBox('Discard changes?','Your changes since the last save will be lost.','Discard',leave);else leave();break;
 case 'device':device=id;all('.devices button').forEach(b=>b.classList.toggle('active',b.dataset.id===id));resize();break;
 case 'preview':mode=mode==='preview'?'edit':'preview';draw();break;
 case 'browse':browser();break;
 case 'sections':{
  const options=records.filter(r=>r.kind==='section');
  modal('Link a section','<div class="pad stack">'+(options.map(r=>btn('use',r.title,'lock','',r.id)).join('')||'<p>Create a section in the Sections tab first.</p>')+'</div>',true);break;
 }
 case 'use':button.closest('dialog').close();insert({section:+id});break;
 case 'custom':insert(tpl(catalog.at(-1)));mode='code';draw();break;
 case 'panel':panel=id;inspect();break;
 case 'select':selected=+id;panel='element';current?.removeAttribute('data-tp-picked');current=null;jump=true;focusLayer();layers();inspect();break;
 case 'cloneItem':case 'deleteItem':changeItem(act==='cloneItem');break;
 case 'parent':current.removeAttribute('data-tp-picked');current=current.parentElement;current.setAttribute('data-tp-picked','');inspect();break;
 case 'up':case 'down':{
  const next=selected+(act==='up'?-1:1);if(!blocks()[next])return;
  changed();blocks().splice(next,0,blocks().splice(selected,1)[0]);selected=next;jump=true;draw();break;
 }
 case 'copy':insert(clone(active()));break;
 case 'trash':changed();blocks().splice(selected,1);selected=Math.max(0,Math.min(selected,blocks().length-1));jump=true;draw();break;
 case 'undo':restore(undo,redo);break;
 case 'redo':restore(redo,undo);break;
 case 'code':mode='code';field='html';draw();break;
 case 'design':mode='edit';draw();break;
 case 'field':field=id;lastEdit=0;source();break;
 case 'save':await save(doc.published);break;
 case 'publish':await save(true);break;
 case 'draft':await save(false);break;
 case 'retry':await boot();break;
 }
}
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 dispatch(b.dataset.act,b.dataset.id,b).catch(err=>toast(err.message,true));
});
root.addEventListener('keydown',e=>{
 if(!doc||$('dialog[open]'))return;
 if(e.key==='s'&&(e.metaKey||e.ctrlKey)){e.preventDefault();save(doc.published).catch(err=>toast(err.message,true))}
 if(e.key==='Escape'&&mode!=='edit'){mode='edit';draw()}
});
window.addEventListener('beforeunload',e=>{if(doc&&dirty){e.preventDefault();e.returnValue=''}});
window.addEventListener('resize',()=>{if(doc)resize()});
async function boot(){
 try{update(await api('list'));await home()}
 catch(err){$('main').innerHTML='<div class="banner">'+esc(err.message)+'</div>'+btn('retry','Try again')}
}
boot();
})();

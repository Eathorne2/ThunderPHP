'use strict';
let maximized=false,others=new Set(),ignoreClick=false;
const picked=id=>id===selected||others.has(id);
const selection=()=>graphNow().nodes.filter(n=>picked(n.id));
const owner=()=>find(project,scope.split(':')[0]);
const methodNow=()=>owner()?.methods?.find(m=>m.id===scope.split(':')[1]);
const members=(g,n)=>g.nodes.filter(x=>x.group===n.id);
const visibleNode=(g,n)=>n.group&&find(g,n.group)?.collapsed?find(g,n.group):n;
const visibleList=g=>g.nodes.filter(n=>visibleNode(g,n)===n);
function selectNodes(list){
 const ids=unique(list.map(n=>n.id));
 selected=ids.pop()||'';others=new Set(ids);wire=null;
}
function folderFrame(g,n){
 const kids=members(g,n);
 if(n.collapsed||!kids.length)return '';
 const list=[n,...kids],x=Math.min(...list.map(a=>a.x))-15,y=Math.min(...list.map(a=>a.y))-23;
 return `<div class="frame" data-frame="${n.id}" style="left:${x}px;top:${y}px;width:${Math.max(...list.map(a=>a.x))-x+243}px;height:${Math.max(...list.map(a=>a.y))-y+111}px"></div>`;
}
function groupSelection(){
 const list=selection().filter(n=>n.t!=='folder');
 if(!list.length)return toast('Select one or more cards first.');
 const g=graphNow();remember();
 const x=Math.min(...list.map(n=>n.x)),y=Math.min(...list.map(n=>n.y));
 let fx=x,fy=y-144;
 if(fy<24||g.nodes.some(n=>Math.abs(n.x-fx)<241&&Math.abs(n.y-fy)<110)){
   fy=y;fx=Math.max(...list.map(n=>n.x))+264;
   while(g.nodes.some(n=>Math.abs(n.x-fx)<241&&Math.abs(n.y-fy)<110))fx+=264;
 }
 const folder=make(g,'folder',fx,fy,{name:'Folder '+(nodes(g,'folder').length+1)});
 list.forEach(n=>n.group=folder.id);
 reflowFolder(g,folder,true);
 folder.collapsed=true;selectNodes([folder]);draw();reveal();popCards([folder]);setInspector(true);
 $('#props input')?.select?.();
}
function toggleFolder(f){
 if(f?.t!=='folder')return;
 const g=graphNow();remember();
 const closing=!f.collapsed;
 if(!closing){
   f.collapsed=false;
   // Measure wrapped sockets once, before the browser paints the expanded layout.
   canvas();
 }
 reflowFolder(g,f,closing);
 f.collapsed=closing;selectNodes([f]);draw();
}
function ungroup(f){
 const g=graphNow();remember();
 if(f?.t==='folder'){
   if(f.collapsed){f.collapsed=false;canvas();reflowFolder(g,f,false)}
   const list=members(g,f);
   list.forEach(n=>delete n.group);g.nodes=g.nodes.filter(n=>n!==f);selectNodes(list);
 }else selection().forEach(n=>delete n.group);
 draw();
}
function selectedWithContents(){
 const g=graphNow();
 return g.nodes.filter(n=>picked(n.id)||n.group&&picked(n.group));
}
function groupProps(){
 const list=selection(),g=graphNow();
 const folders=nodes(g,'folder').filter(f=>!picked(f.id));
 const choices=folders.map(f=>`<option value="${f.id}">${esc(f.p.name)}</option>`).join('');
 return (list.length>1?`<h3>${list.length} nodes selected</h3>`:'')+
 (list.length>1?batchButtons(list):'')+collapseButton()+
 (list.length>1&&list.some(n=>!fixed(n))?copyTools()+btn('recipe','star','Save selection as recipe','Save recipe'):'')+
 (list.some(n=>n.t!=='folder')?(list.length>1?btn('group','open','Group as folder','Group as folder'):'')+
 (choices?`<label>Move to folder<select id="assign"><option value="">Choose a folder…</option>${choices}</select></label>`:'')+
 (list.some(n=>n.group)?btn('ungroup','arrow','Remove from folder','Remove from folder'):''):'');
}
function chainCard(m){
 const enabled=m.chain.steps.filter(s=>s.enabled);
 const before=enabled.find(s=>s.filterFields&&writeFilters[s.k]);
 const names=enabled.map(s=>s.k);
 if(before)names.unshift(writeFilters[before.k]);
 return '<div class="method chCard"><b>'+esc(m.name)+'()</b><p>'+esc(names.join(' → '))+'</p><div class="row">'+btn('chain-'+m.id,'layers','Edit method chain','Edit chain')+btn('remove-'+m.id,'trash','Remove method')+'</div></div>';
}
function methodPanel(n){
 return `<div class="methods"><div class="row"><b>Methods</b>${btn('newMethod','new','Add method','Add')}</div>${n.t==='model'?btn('newChain','layers','Create a method chain or use a template','+ Method chain')+btn('modelMacro','braces','Reuse methods from a text file','Model macro'):''}${n.methods.map(m=>m.chain?chainCard(m):`<div class="method">
 <label>Method name<input data-method="${m.id}" data-field="name" value="${esc(m.name)}"></label>
 <label>PHP parameters<input data-method="${m.id}" data-field="parameters" placeholder="$value, $limit = 10" value="${esc(m.parameters)}"></label>
 <div class="row">${btn('method-'+m.id,'arrow','Edit method graph','Edit graph')}${btn('remove-'+m.id,'trash','Remove method')}</div></div>`).join('')}</div>`;
}
const notes={
 sharedHtml:'Connect a Look above. Edit HTML, CSS and JavaScript here. Use Import Shared HTML in each View to supply the slots.',
 importHtml:'Wire this instance independently. Changes to the source apply to every linked View. Removed slots retain their wires until disconnected.',
 imagePreview:'Connect a file Input above, then wire this node into the Form. The selected image appears in the browser before submission. Use Run to test JavaScript.',
 confirmDialog:'Connect a Form above to confirm submission, or Custom HTML with an action link or button. Use Run to test JavaScript.',
 permissions:'Slugs follow the name until customized. Active catalogs merge by slug.',
 classDef:'Included automatically. Each public method has a separate execution graph.',
 functionDef:'Separate names with commas. Both name, count = 1 and string $name, int $count = 1 work. Use Return in the graph.',
 model:'Included automatically. The model extends \\Model\\Model. Add custom methods below.',
 migration:'Included automatically. Link steps from Start. Down runs in reverse order. Run checks new and changed migration files for execution.',
 createTable:'Up creates this table. Down automatically drops it on rollback. No extra Drop Table node is needed.',
 dropTable:'Drops the named table and all rows in the selected direction. No reverse operation is generated. Recreating the schema cannot restore data.',
 step:'Use for custom PHP inside a migration. Link from Start or a previous step. Up runs in wire order, Down runs in reverse. Omit PHP tags and method wrappers.',
 viewString:'Enter plain text without quotes. Connect to a @var port, title or content for escaped text without a paragraph wrapper.',
 routeScope:'Enter top-level prefixes, one per line. On entries are combined with active routes.',
 codeAsset:'Connect to Look. Use a .css or .js filename. Include it in your view using current_look_http().',
 asset:'Connect to Look. The file travels in project JSON. Use current_look_http() to reference it.',
 modelCall:'Enter PHP arguments without parentheses. Leave result blank to discard the return value.',
 classCall:'Shared and Fresh constructors take no arguments. Connect an existing object for other constructors.',
 invoke:'Wire individual parameters or connect an Arguments list. Unwired optional parameters keep their defaults. PHP arguments are used only when both are unwired.',
 folder:'Double-click to minimize or expand. Nearby cards move to make room. Drag to move the whole folder. Star it to save its contents as a recipe.'
};
function specialProps(n){
 let html='';
 if(n.t==='sharedHtml'){
   const pages=nodes(project,'view').filter(v=>nodes(v.child,'importHtml').some(i=>i.p.sharedId===n.id));
   html+=pages.length?'<p>Used in '+pages.length+' View'+(pages.length===1?'':'s')+'</p>'+pages.map(v=>btn('visitImports-'+esc(v.id),'arrow','Show imports in this View',esc(v.p.look+'/'+v.p.file))).join(''):'<p>No Views use this yet.</p>';
 }
 if(n.t==='plugin')html+='<p>PHP namespace</p><p class="namespace">'+esc(phpNamespace(project))+'</p>'+btn('deleteBuild','trash','Delete installed plugin folder','Delete plugin folder…');
 if(dispatchView(n))html+='<p>Connect a Variable or String to data, or enter a PHP expression. Put the output on content or an @include slot.</p>';
 if(n.t==='viewFilter')html+='<p>For arrays or objects use Save to PHP variable. Only display trusted markup as HTML.</p>';
 if(['actionHook','viewAction'].includes(n.t))html+='<p>Use an array for the action payload. Leave data empty to send the default empty array.</p>';
 if(n.t==='viewPager')html+='<p>Use the page key from Create Pager, or enter $pager for a local PHP variable.</p>';
 if(isCallback(n)&&project.edges.some(e=>e.a===n.id)){
   html+='<p><b>Before view</b> · PHP runs in the same callback as the connected View. Its hook name and priority apply. Disconnect to restore this node’s own hook.</p>';
 }else if(isCallback(n)){
   if(n.t==='actionListener')html+=btn('attachView','window','Create a View with the same action name and priority','Add hook view');
   if(n.t!=='filterListener')html+='<p>Connect the bottom port to a View or Custom View Hook to run this flow before its template.</p>';
   if(!sharedHook(n))html+=project.edges.some(e=>e.b===n.id)?'<p>Runs on connected routes only.</p>':'<p><b>Global '+(n.t==='controller'?'controller':'hook')+'</b> · No route restriction. Connect a Route to limit it.</p>';
   if(n.t!=='controller')html+='<p>Register this callback with '+(n.t==='filterListener'?'add_filter(). Trigger it with Run Filter Hook. Use Return for the filtered value. Falling through passes the current value back.':'add_action(). Trigger it with Run Action Hook.')+' Use Hook Data Argument to read the supplied value.</p>';
 }
 if(n.t==='route')html+='<p>Connect the output directly to each Controller and View. Only views from the active Look render.</p>';
 if(n.t==='view')html+='<p>Without a Route or Controller, the hook runs wherever the plugin loads and the action fires. Route Scope still applies. A connected Look variant supplies the routing for the same file. Use File only for manual rendering. Connected PHP runs before the View.</p>';
 if(n.t==='model'){
   html+=inheritedPanel(n)+'<p>Default methods use id as the primary key. Edit their Return nodes if your table uses another key.</p>';
   if(n.methods.some(m=>m.name==='getAllOrdered'))html+='<p>For pagination, connect Create Pager’s limit and offset to getAllOrdered(). The default order is id descending.</p>';
   if(missingModelMethods(n).length)html+=btn('modelDefaults','new','Add missing default methods','Add missing methods');
 }
 if(methodOwner(n))html+=methodPanel(n);
 if(withMethods(n))html+=`<p class="namespace">${esc(phpNamespace(project)+'\\'+n.p.name)}</p>`;
 if(n.t==='zipPackage')html+=`<label>ZIP archive<input type="file" id="uploadPackage" accept=".zip,application/zip"></label>
 <p>Stored or Deflate · up to 1,000 entries and 16 MiB expanded. Run supports static web files. Only use trusted packages.</p>
 ${n.entries?.length?`<details><summary>${esc(n.archiveName)} · ${n.entries.length} files</summary><div style="max-height:210px;overflow:auto;overflow-wrap:anywhere">${n.entries.map(e=>esc(e.path)).join('<br>')}</div></details>`:''}`;
 if(n.t==='asset')html+=`<label>Upload file<input type="file" id="uploadAsset"></label><p>${n.data!==undefined?displayFile({base64:n.data}):'Choose an asset to embed.'}</p>`;
 if(n.t==='folder')html+=btn('toggle','open','Toggle folder',n.collapsed?'Expand':'Minimize')+btn('ungroup','layers','Ungroup','Ungroup');
 if(['codeAsset','asset'].includes(n.t)&&n.p.filename&&safeAsset(n.p.filename))html+='<pre class="reference">'+esc("<?= current_look_http('assets/"+n.p.filename+"') ?>")+'</pre>';
 if(n.t==='step')html+=`<details open><summary>Migration Step example</summary><p>To add a nickname to an existing customers table, enter these statements in the two boxes.</p><b>Up</b><pre>$this-&gt;addColumnToTable('customers', 'nickname VARCHAR(80) NULL');</pre><b>Down</b><pre>$this-&gt;dropColumn('customers', 'nickname');</pre><p>Rollback deletes the nickname values. A blank Down performs no undo. For this example you can also use Add Column, which writes both statements.</p></details>`;
 if(Object.hasOwn(alterKinds,n.t)){
   html+='<p>'+esc(alterKinds[n.t][2])+'</p>';
   if(['modifyColumn','dropColumn','dropIndex','dropForeignKey'].includes(n.t))html+='<p>Leaving the rollback settings empty generates no Down operation.</p>';
 }
 if(notes[n.t])html+='<p>'+esc(notes[n.t])+'</p>';
 return html;
}
function selectField(n,key){
 const t=callType(n.t);
 const def=find(project,n.p.modelId||n.p.classId||n.p.functionId);
 const options=key==='methodId'?availableMethods(def):nodes(project,t).filter(activeDefinition);
 const label=key==='methodId'?'Method':types[t][0];
 if(key==='methodId'&&['model','classDef'].includes(t))return modelPicker(n,options);
 return `<label>${label}<select data-key="${key}"><option value="">Choose…</option>${options.map(d=>`<option value="${d.id}" ${d.id===n.p[key]?'selected':''}>${esc(d.p?.name??d.name)}</option>`).join('')}</select></label>`;
}
async function loadAsset(n,file){
 if(!file)return;
 try{
   const filename=file.name.trim().replace(/[^a-zA-Z0-9_.-]+/g,'-');
   if(!safeAsset(filename))throw Error('Use a supported extension and a filename with letters, digits, dots, hyphens or underscores.');
   const bytes=new Uint8Array(await file.arrayBuffer());
   let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
   if(!project.nodes.includes(n))return;
   remember();n.data=btoa(raw);n.p.filename=filename;draw();
   if($('#status').textContent.startsWith('Use Save'))toast('Browser storage is full. Save a JSON copy now.');
 }catch(e){toast(e.message)}
}
function previewSnippet(n){
 if(n.phpPins)return n.p.code;
 try{
   if(mode()==='controller'&&n.t!=='folder')return controllerSource(graphNow(),project,isCallback(owner())?owner().p.hookVariable||'data':null,n);
   if(n.t==='folder')return n.p.name+'\n'+members(graphNow(),n).map(x=>types[x.t][0]+' · '+summary(x)).join('\n');
   if(n.t==='viewAsset')return assetMarkup(n,project,current(),false);
   if(n.t==='output'){
     const {title,head,body}=pageParts(graphNow(),new Set(),new Set());
     return '<head>\n  <title>'+title+'</title>\n'+(head?head+'\n':'')+'</head>\n<body>\n'+body+'\n</body>';
   }
   if(dispatchView(n)||n.t==='loop')return renderView(graphNow(),new Set(),new Set(),false,project,current(),n);
   if(n.t==='form'&&n.formTemplate){
     const upload=n.p.enctype==='multipart/form-data'||formFields(graphNow(),n,project).some(x=>x.p.type==='file');
     return customFormMarkup(n,undefined,undefined,upload);
   }
   if(n.t==='zipPackage')return n.entries?.map(e=>packageFile(n,e)).join('\n')||'Choose a ZIP archive.';
   if(['sharedHtml','codeAsset'].includes(n.t))return n.p.code;
   if(['importHtml','imagePreview','confirmDialog'].includes(n.t))return renderView(graphNow(),new Set(),new Set(),false,project,current(),n);
   if(withMethods(n)||n.t==='migration')return definitionSource(project,n);
   return snippet(n);
 }catch(e){return '// '+e.message}
}
function chooseFolder(){
 const g=graphNow(),cards=selection().filter(n=>n.t!=='folder');
 if(!cards.length)return toast('Select a node first.');
 const folders=nodes(g,'folder');
 const rows=folders.map(f=>{
   const count=members(g,f).length;
   const same=cards.every(n=>n.group===f.id);
   return `<button data-act="addInto-${f.id}" ${same?'disabled':''}>${icon('open')}<span>${esc(f.p.name||'Untitled folder')}</span><small>${count} ${count===1?'node':'nodes'} · ${same?'Already here':f.collapsed?'Minimized':'Expanded'}</small></button>`;
 }).join('');
 modal('Add to folder',`<p>Choose a folder on this canvas for ${cards.length} selected ${cards.length===1?'node':'nodes'}.</p>
 <div id="folderList">${rows||'<p>No folders on this canvas yet.</p>'}</div>
 <div class="row">${btn('newFolderFromSelection','new','Create folder','New folder')}${btn('close','close','Cancel','Cancel')}</div>`);
}
function moveToFolder(id){
 const f=find(graphNow(),id),cards=selection().filter(n=>n.t!=='folder'&&n.group!==id);
 if(f?.t!=='folder'||!cards.length)return;
 remember();
 cards.forEach(n=>n.group=f.id);
 selectNodes([f]);draw();reveal();
 toast('Added '+cards.length+(cards.length===1?' node':' nodes')+' to '+f.p.name);
}

// Keep the browser event independent from menu rendering. Windows may send
// contextmenu after mouseup, while other desktops send it on button press.
let pendingMenu=null,secondaryDown=false,menuFrame=0;
let rightPan=null,panMenuUntil=0;
function endRightPan(){
 if(!rightPan)return;
 const {view,moved,id}=rightPan;
 rightPan=null;
 if(moved){
   view.classList.remove('panning');
   pendingMenu=null;
   // Some browsers send contextmenu only after releasing the button.
   panMenuUntil=Date.now()+500;
   if(view.hasPointerCapture?.(id))view.releasePointerCapture(id);
 }
}
function moveRightPan(e){
 const p=rightPan;
 if(!p||p.id!==e.pointerId)return;
 if(e.type==='pointermove'&&!(e.buttons&2)){clearPendingMenu();return}
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(!p.moved){
   if(dx*dx+dy*dy<25)return;
   p.moved=true;pendingMenu=null;
   p.view.classList.add('panning');
   if(e.type==='pointermove'&&p.view.setPointerCapture){
     try{p.view.setPointerCapture(p.id)}catch{} // Window listeners still track the drag.
   }
 }
 p.view.scrollLeft=p.left-dx;
 p.view.scrollTop=p.top-dy;
}
function cancelMenuEvent(e){
 e.preventDefault();
 e.returnValue=false;
 e.stopImmediatePropagation();
}
function clearPendingMenu(){
 endRightPan();
 secondaryDown=false;pendingMenu=null;
 if(menuFrame)cancelAnimationFrame(menuFrame);
 menuFrame=0;
}
function flushMenu(){
 if(!pendingMenu||secondaryDown||menuFrame)return;
 menuFrame=requestAnimationFrame(()=>{
   menuFrame=0;
   const event=pendingMenu;pendingMenu=null;
   if(event&&!$('dialog').open&&!$('#picker').open&&!maximized)contextMenu(event);
 });
}
function canvasContextMenu(e){
 const area=e.target.closest?.('#viewport, #zoom, #menu');
 if(rightPan?.moved||(Date.now()<panMenuUntil&&e.button===2)){
   cancelMenuEvent(e);return;
 }
 if(!area)return;
 cancelMenuEvent(e);
 if(area.id==='menu'||e.cancelable===false||e.defaultPrevented===false||e.shiftKey){
   pendingMenu=null;$('#menu').hidden=true;return;
 }
 pendingMenu={target:e.target,clientX:e.clientX,clientY:e.clientY};
 flushMenu();
}
function canvasSecondary(e){
 if(e.type==='pointerdown')panMenuUntil=0;
 const area=e.target.closest?.('#viewport, #zoom, #menu');
 if(e.type==='pointerdown'&&e.button!==2)clearPendingMenu();
 if(e.button!==2)return;
 const down=e.type==='pointerdown'||e.type==='mousedown';
 if(down&&area){
   if(e.type==='mousedown'&&rightPan){cancelMenuEvent(e);return}
   clearPendingMenu();secondaryDown=true;panMenuUntil=0;
   if(area.id==='viewport'&&e.type==='pointerdown'&&!document.onpointermove&&!area.inert){
     rightPan={view:area,id:e.pointerId,x:e.clientX,y:e.clientY,left:area.scrollLeft,top:area.scrollTop,moved:false};
   }
   if(area.id!=='menu')$('#menu').hidden=true;
 }
 if(!area&&!secondaryDown)return;
 cancelMenuEvent(e);
 if(!down){
   if(e.type==='pointerup'&&rightPan&&Number.isFinite(e.clientX))moveRightPan(e);
   endRightPan();secondaryDown=false;flushMenu();
 }
}
function installCanvasMenu(host){
 const capture={capture:true,passive:false};
 host.addEventListener('contextmenu',canvasContextMenu,capture);
 for(const type of ['pointerdown','mousedown','pointerup','mouseup','auxclick'])
   host.addEventListener(type,canvasSecondary,capture);
 host.addEventListener('blur',()=>{clearPendingMenu();$('#menu').hidden=true});
 host.addEventListener('pointermove',moveRightPan,capture);
 host.addEventListener('pointercancel',clearPendingMenu,capture);
}
function contextMenu(e){
 const node=e.target.closest('[data-node]'),id=node?.dataset.node;
 if(id&&!picked(id)){
   selectNodes([find(graphNow(),id)]);
   // Preserve the original pointer target until the browser finishes handling the click.
   $$('.node').forEach(el=>el.classList.toggle('chosen',picked(el.dataset.node)));
   $$('.armed').forEach(el=>el.classList.remove('armed'));
   props();info();library();
 }
 const menu=$('#menu'),list=selection(),f=list.length===1&&sel()?.t==='folder';
 menu.innerHTML=focusMenu(e)+(mode()==='controller'?btn('flowMacroHere','braces','Sketch a flow here','Flow Macro'):'')+batchButtons(list)+collapseButton()+(f?btn('toggle','open','Toggle folder',sel().collapsed?'Expand folder':'Minimize folder')+btn('ungroup','layers','Ungroup','Ungroup'):
 list.length?(list.some(n=>n.t!=='folder')?btn('chooseFolder','open','Add to folder','Add to folder'):'' )+btn('group','layers','Group as folder','Group as folder')+(list.some(n=>n.group)?btn('ungroup','arrow','Remove from folder','Remove from folder'):''):'')+
 (list.length===1&&!f&&!fixed(sel())?btn('mute','mute','Mute or enable',sel().mute?'Enable':'Mute'):'')+
 (list.some(n=>!fixed(n))?copyTools()+btn('recipe','star','Save recipe','Save recipe'):'')+
 (clipboard?.mode===mode()?btn('pasteHere','copy','Paste here','Paste here'):'')+
 btn('selectAll','layers','Select all','Select all')+btn('clear','close','Deselect','Deselect')+
 (list.length&&!f?btn('delete','trash','Delete selected','Delete selected'):'')+motionButton(true)+projectMenu();
 menu.scrollTop=0;
 menu.hidden=false;menu.style.left=Math.max(0,Math.min(innerWidth-menu.offsetWidth-8,e.clientX))+'px';
 menu.style.top=Math.max(0,Math.min(innerHeight-menu.offsetHeight-8,e.clientY))+'px';
}
function canvasPointer(e){
 const card=e.target.closest('[data-node]'),g=graphNow(),el=$('#canvas');
 if(e.button!==0||e.target.closest('button,[data-edge]'))return;
 const n=card&&find(g,card.dataset.node),rect=el.getBoundingClientRect(),startX=e.clientX,startY=e.clientY;
 const saved=selection(),plus=e.ctrlKey||e.metaKey||e.shiftKey;
 if(motionFrame)stopMotion();
 const view=$('#viewport'),left=view.scrollLeft,top=view.scrollTop;
 let moved=false,drag,marquee,px=startX,py=startY;
 const follow=()=>drag.move((px-startX+view.scrollLeft-left)/zoom,(py-startY+view.scrollTop-top)/zoom);
 document.onpointermove=p=>{
   const dx=(p.clientX-startX)/zoom,dy=(p.clientY-startY)/zoom;
   if(!moved&&Math.abs(dx)+Math.abs(dy)<6)return;
   if(!moved){
     moved=true;
     if(n){
       remember();
       if(!picked(n.id))selectNodes(plus?[...saved,n]:[n]);
       view.addEventListener?.('scroll',follow,{passive:true});
       drag=nodeDrag(g,selectedWithContents().map(node=>({node,x:node.x,y:node.y})));
     }else{
       marquee=document.createElement('div');marquee.className='marquee';el.append(marquee);
     }
   }
   if(n){
     px=p.clientX;py=p.clientY;follow();
   }else{
     const x=(Math.min(startX,p.clientX)-rect.left)/zoom,y=(Math.min(startY,p.clientY)-rect.top)/zoom;
     const w=Math.abs(dx),h=Math.abs(dy);
     Object.assign(marquee.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
     const inside=visibleList(g).filter(a=>a.x<x+w&&a.x+228>x&&a.y<y+h&&a.y+90>y);
     selectNodes(plus?[...saved,...inside]:inside);
     $$('.node').forEach(c=>c.classList.toggle('chosen',picked(c.dataset.node)));
   }
 };
 document.onpointerup=document.onpointercancel=p=>{
   document.onpointermove=document.onpointerup=document.onpointercancel=null;
   if(moved){
     ignoreClick=true;setTimeout(()=>ignoreClick=false,0);
     if(!drag)return draw();
     view.removeEventListener?.('scroll',follow);
     if(p?.type==='pointerup'){px=p.clientX;py=p.clientY}
     follow();
     drag.finish();
   }
 };
}

function permissionsEditor(n){
 const rows=n.p.permissions.map((row,i)=>{
   const attr=k=>'data-permission="'+i+'" data-field="'+k+'"';
   return '<div class="method"><div class="row"><b>Permission '+(i+1)+'</b>'+
     btn('deletePermission-'+i,'trash','Remove permission')+'</div>'+
     '<label>Name<input '+attr('name')+' value="'+esc(row.name)+'" placeholder="View Admin Area"></label>'+
     '<label>Slug<input '+attr('slug')+' value="'+esc(row.slug)+'" placeholder="view-admin-area"></label>'+
     '<label>Group<input '+attr('group')+' value="'+esc(row.group)+'" placeholder="Administration"></label>'+
     '<label>Description<textarea '+attr('description')+'>'+esc(row.description)+'</textarea></label></div>';
 }).join('');
 return '<div class="methods">'+rows+btn('addPermission','new','Add permission','Add permission')+'</div>';
}
function updatePermission(n,input){
 const index=input.dataset.permission,key=input.dataset.field;
 const row=n.p.permissions[index];
 if(key==='name'&&(!row.slug||row.slug===permissionSlug(row.name))){
   row.slug=permissionSlug(input.value);
   $('#props [data-permission="'+index+'"][data-field="slug"]').value=row.slug;
 }
 row[key]=input.value;
 info();canvas();
}
function permissionPicker(value){
 const rows=nodes(project,'permissions').filter(activeDefinition).flatMap(n=>n.p.permissions);
 return '<label>Permission slug<input data-key="permission" list="permissionOptions" value="'+esc(value)+'"></label>'+
   '<datalist id="permissionOptions">'+rows.map(r=>'<option value="'+esc(r.slug)+'">'+esc(r.name)+'</option>').join('')+'</datalist>';
}

// Focus mode uses the existing graph, inspector and library. No graph data is copied.
let focused=false,inspecting=false,inspectorPos=null,previousDock=true,previousMax=false;
let menuSnippetId=null,menuPoint=null,insertPoint=null,pickerState=null,ownsFullscreen=false;
function setInspector(show,event){
 if(!focused)return;
 const opening=show&&!inspecting;
 inspecting=show;
 $('#right').classList.toggle('floating',show);
 if(show){
   placeInspector();
   if(opening&&event){
     const r=$('#right').getBoundingClientRect();
     if(event.clientX>=r.left&&event.clientX<=r.right&&event.clientY>=r.top&&event.clientY<=r.bottom)
       placeInspector({x:event.clientX>innerWidth/2?18:innerWidth-r.width-18,y:r.top});
   }
 }
}
function placeInspector(next=inspectorPos){
 if(!focused||!inspecting)return;
 const el=$('#right'),w=el.offsetWidth,h=el.offsetHeight;
 const x=Math.max(8,Math.min(innerWidth-w-8,next?.x??innerWidth-w-18));
 const y=Math.max(8,Math.min(innerHeight-h-8,next?.y??62));
 el.style.left=x+'px';el.style.top=y+'px';
 if(next)inspectorPos={x,y};
}
function dragInspector(e){
 if(!focused||e.button!==0||e.target.closest('button'))return;
 const bar=e.currentTarget,rect=$('#right').getBoundingClientRect();
 const dx=e.clientX-rect.left,dy=e.clientY-rect.top;
 bar.setPointerCapture(e.pointerId);
 bar.onpointermove=move=>{
   if(move.pointerId===e.pointerId)placeInspector({x:move.clientX-dx,y:move.clientY-dy});
 };
 bar.onlostpointercapture=()=>{
   bar.onpointermove=bar.onlostpointercapture=null;
   try{localStorage.setItem(key+'inspector',JSON.stringify(inspectorPos))}catch{}
 };
}
function setFocusLayout(on){
 if(on===focused)return;
 const view=$('#viewport');
 const x=view.scrollLeft,y=view.scrollTop;
 clearPendingMenu();$('#menu').hidden=true;
 if(on){
   previousDock=dock;previousMax=maximized;dock=false;maximized=false;
   if(!inspectorPos)try{
     const pos=JSON.parse(localStorage.getItem(key+'inspector'));
     if(Number.isFinite(pos?.x)&&Number.isFinite(pos?.y))inspectorPos=pos;
   }catch{}
 }else{
   setInspector(false);dock=previousDock;maximized=previousMax;
   $('#right').style.left='';$('#right').style.top='';
 }
 focused=on;
 document.body.classList.toggle('focusMode',on);
 const close=$('#clear');
 close.dataset.act=on?'hideProperties':'clear';
 close.title=on?'Close properties':'Deselect';
 $('#paths').open=false;
 // Preserve a scrolled workspace even when more of the graph now fits.
 $('#canvas').style.minWidth=on?(x+innerWidth)/zoom+'px':'';
 $('#canvas').style.minHeight=on?(y+innerHeight)/zoom+'px':'';
 info();canvas();
 view.scrollTo(x,y);
}
// Both canvas modes share the layout. Only a native fullscreen session we
// started should be closed, and only its final exit restores the editor dock.
let returnToWindow=false,focusChanging=false;
function focusButtons(labels=false){
 const button=(action,icon,title,key='')=>btn(action,icon,title+(key?' ('+key+')':''),labels?title:'');
 if(!focused)return button('windowMode','window','Window mode','W')+button('focus','expand','Full screen','F');
 return (ownsFullscreen?button('windowMode','window','Window mode','W'):button('focus','expand','Full screen','F'))+
   button('normalMode','shrink','Restore editor',ownsFullscreen?'':'W');
}
function fullscreenEnded(){
 if(!ownsFullscreen||document.fullscreenElement)return;
 ownsFullscreen=false;
 if(returnToWindow){canvas();placeInspector()}
 else setFocusLayout(false);
 returnToWindow=false;
}
async function toggleFocus(target='full'){
 if(focusChanging)return;
 if(ownsFullscreen){
   returnToWindow=target==='window'||(target==='full'&&returnToWindow);
   focusChanging=true;
   try{
     if(document.fullscreenElement===document.documentElement)await document.exitFullscreen();
     fullscreenEnded();
   }catch{toast('Press Escape to leave full screen.')}
   finally{focusChanging=false}
   return;
 }
 if(target!=='full'){
   setFocusLayout(target==='window'&&!focused);
   return;
 }
 const el=document.documentElement;
 returnToWindow=focused;
 setFocusLayout(true);
 if(document.fullscreenElement||!el.requestFullscreen){
   toast('Full screen unavailable. Window mode is active.');return;
 }
 focusChanging=true;
 try{
   await el.requestFullscreen();
   ownsFullscreen=document.fullscreenElement===el;
   canvas();placeInspector();
 }catch{
   toast('Full screen unavailable. Window mode is active.');
 }finally{focusChanging=false}
}
function openLibrary(point=null){
 const picker=$('#picker');
 if(picker.open)return closeLibrary();
 const view=$('#viewport');
 pickerState={added:0,tab,search:$('#search').value,scroll:$('#library').scrollTop};
 insertPoint=point||{x:(view.scrollLeft+view.clientWidth/2)/zoom-114,y:(view.scrollTop+view.clientHeight/2)/zoom-54};
 tab=0;$('#search').value='';
 $('#expand').innerHTML=icon('close');$('#expand').title='Close library';
 picker.append($('#left'));
 library();picker.showModal();$('#search').focus();$('#library').scrollTop=0;
}
function closeLibrary(){
 if(!pickerState)return;
 const picker=$('#picker'),old=pickerState;
 clearTimeout(old.toastTimer);$('#pickerToast').classList.remove('visible');
 pickerState=null;insertPoint=null;
 if(picker.open)picker.close();
 $('main').prepend($('#left'));
 $('#expand').innerHTML=icon('expand');$('#expand').title='Expand library';
 tab=old.tab;$('#search').value=old.search;library();$('#library').scrollTop=old.scroll;
 if(old.added){canvas();reveal();popCards(graphNow().nodes.slice(-old.added));setInspector(true)}
}
function chooseLibraryItem(k){
 if(!pickerState)return add(k);
 const name=tab===1?combos[mode()][k][0]:tab===2?recipes[k].name:k==='customPagination'?'Custom Pagination':k==='customView'?'Custom View Hook':k==='textarea'?'Textarea Input':types[k][0];
 const before=graphNow().nodes.length;
 add(k,insertPoint.x,insertPoint.y);
 const state=pickerState,notice=$('#pickerToast');
 state.added+=graphNow().nodes.length-before;
 notice.textContent='✓ Added '+name+' · '+state.added+' node'+(state.added===1?'':'s')+' this session';
 notice.classList.add('visible');clearTimeout(state.toastTimer);
 state.toastTimer=setTimeout(()=>notice.classList.remove('visible'),1900);
}
function focusMenu(e){
 const rect=$('#canvas').getBoundingClientRect();
 menuPoint=e.target.closest('#viewport')?{x:(e.clientX-rect.left)/zoom,y:(e.clientY-rect.top)/zoom}:null;
 const row=(a,i,title)=>btn(a,i,title,title);
 let html='<div class="quickActions">'+row('library','new','Node library')+
 (focused?row('properties','window','Properties'):'')+'</div>'+focusButtons(true);
 if(mode()==='view'){
   const target=find(graphNow(),e.target.closest('[data-node]')?.dataset.node);
   menuSnippetId=target?.t==='html'?target.id:null;
   html+=row(menuSnippetId?'snippetFromMenu':'snippetsHere','layers','HTML snippets');
 }
 if(!focused)return html;
 html+='<div class="quickTools">'+btn('undo','undo','Undo')+btn('redo','redo','Redo')+btn('fit','expand','Fit graph')+
 btn('dock','code',dock?'Hide code':'Show code')+btn('files','layers','Generated files')+'</div>';
 html+=row('debug','terminal','Debug console');
 if(scope)html+=row('home','layers','Plugin architecture');
 if(selection().length===1&&sel()?.t!=='folder'){
   if(sel()?.child||sel()?.methods?.length)html+=row('enter','arrow','Open graph');
   html+=row('edit','code','Inspect code');

 }
 return html;
}
function projectMenu(){
 if(!focused)return '';
 return '<div class="quickActions projects">'+btn('save','save','Save project','Save')+
 btn('open','open','Open project','Open')+btn('run','play','Run in ThunderPHP','Run')+
 btn('compile','down','Compile ZIP','Compile ZIP')+'</div>';
}
function setupFocusMode(){
 $('#rightHeader').onpointerdown=dragInspector;
 $('#picker').oncancel=e=>{e.preventDefault();closeLibrary()};
 $('#picker').onclick=e=>{
   if(e.target===$('#picker'))closeLibrary();
 };
 document.addEventListener('fullscreenchange',fullscreenEnded);
 globalThis.addEventListener('resize',()=>placeInspector());
 new ResizeObserver(()=>placeInspector()).observe($('#right'));
}


// Motion is a local editor preference. Graph coordinates stay on the 24px grid.
const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
let fpsTimer,motionChoice=null,motionFrame=0,wirePoints=[],finishSettle=null;
function motionEnabled(){return motionChoice===null?!reducedMotion?.matches:motionChoice==='on'}
function motionButton(menu=false){
 const on=motionEnabled(),label='Node motion · '+(on?'On':'Off');
 return `<button data-act="motion" aria-pressed="${on}" aria-label="Node motion" title="${label}">${icon('zap')}${menu?label:''}</button>`;
}
function stopMotion(){
 cancelAnimationFrame(motionFrame);motionFrame=0;
 finishSettle?.();finishSettle=null;
}
function popCards(list){
 if(!motionEnabled())return;
 list.forEach((n,i)=>{
   const card=$(`[data-node="${n.id}"]`);
   card?.animate?.([
     {transform:'translateY(7px) scale(.85)',opacity:.25},
     {transform:'translateY(-2px) scale(1.045)',offset:.56},
     {transform:'scale(.99)',offset:.82},
     {transform:'none'}
   ],{duration:245,delay:Math.min(i,4)*26,easing:'ease-out',fill:'backwards'});
 });
}
function wireCurve(x,y,u,v){
 const d=Math.max(28,Math.abs(v-y)*.48);
 return `M${x} ${y} C${x} ${y+d} ${u} ${v-d} ${u} ${v}`;
}
// Cache the affected elements once. No layout queries or graph rebuilds in a motion frame.
function dragRenderer(g,ids){
 const cards=[],wires=[],frames=[];
 for(const el of $$('#canvas [data-node]')){
   const moving=ids.has(el.dataset.node);
   el.classList.toggle('chosen',picked(el.dataset.node));
   if(!moving)continue;
   el.getAnimations?.().forEach(a=>a.cancel());
   el.classList.add('gliding');cards.push(el);
 }
 for(const el of $$('#canvas [data-edge]')){
   const i=+el.dataset.edge,e=g.edges[i],a=ids.has(e.a),b=ids.has(e.b);
   if(a&&b)cards.push(el);
   else if(a||b)wires.push({paths:el.querySelectorAll('path'),a,points:wirePoints[i]});
 }
 for(const el of $$('#canvas [data-frame]')){
   const id=el.dataset.frame;
   if(ids.has(id)){cards.push(el);continue}
   const list=g.nodes.filter(n=>n.id===id||n.group===id);
   if(list.some(n=>ids.has(n.id)))frames.push({el,list});
 }
 return (x,y,done=false)=>{
   const transform=done?'':`translate(${x}px,${y}px)`;
   for(const el of cards){
     el.style.transform=transform;
     if(done)el.classList.remove('gliding');
   }
   for(const {paths,a,points:[sx,sy,tx,ty]} of wires){
     const d=a?wireCurve(sx+x,sy+y,tx,ty):wireCurve(sx,sy,tx+x,ty+y);
     for(const path of paths)path.setAttribute('d',d);
   }
   for(const {el,list} of frames){
     const xs=list.map(n=>n.x+(ids.has(n.id)?x:0)),ys=list.map(n=>n.y+(ids.has(n.id)?y:0));
     const left=Math.min(...xs)-15,top=Math.min(...ys)-23;
     Object.assign(el.style,{left:left+'px',top:top+'px',width:Math.max(...xs)-left+243+'px',height:Math.max(...ys)-top+111+'px'});
   }
 };
}
function nodeDrag(g,initial){
 const ids=new Set(initial.map(a=>a.node.id)),smooth=motionEnabled();
 const minX=24-Math.min(...initial.map(a=>a.x)),minY=24-Math.min(...initial.map(a=>a.y));
 const render=dragRenderer(g,ids);
 const meter=$('#zoom');clearTimeout(fpsTimer);delete meter.dataset?.fps;
 let sampleStart=0,intervals=0,previous=0;
 function sample(time){
   if(!meter.dataset)return;
   if(!previous||time-previous>160){sampleStart=time;intervals=0}
   else intervals++;
   previous=time;
   if(time-sampleStart<300)return;
   meter.dataset.fps=Math.round(1000*intervals/(time-sampleStart))+' fps';
   sampleStart=time;intervals=0;
 }
 let x=0,y=0,tx=0,ty=0,last=performance.now();
 function tick(time=last+17){
   motionFrame=0;
   const amount=smooth?1-Math.exp(-Math.max(1,time-last)/48):1;
   last=time;
   x+=(tx-x)*amount;y+=(ty-y)*amount;
   // Bound the gap even on a fast flick or a busy frame.
   const distance=Math.hypot(tx-x,ty-y),cap=40/zoom;
   if(distance>cap){x=tx+(x-tx)*cap/distance;y=ty+(y-ty)*cap/distance}
   if(distance>.25)motionFrame=requestAnimationFrame(tick);
   else{x=tx;y=ty}
   render(x,y);sample(time);
 }
 return {
   move(dx,dy){
     tx=Math.max(minX,dx);ty=Math.max(minY,dy);
     if(!motionFrame){last=performance.now();motionFrame=requestAnimationFrame(tick)}
   },
   finish(){
     stopMotion();
     // Snap the shared displacement once so grouped cards keep their spacing.
     const sx=Math.max(minX,Math.round(tx/24)*24),sy=Math.max(minY,Math.round(ty/24)*24);
     for(const p of initial){
       p.node.x=p.x+sx;p.node.y=p.y+sy;
       if(sx||sy)delete p.node.orderPos;
     }
     draw();
     if(meter.dataset?.fps){
       clearTimeout(fpsTimer);fpsTimer=setTimeout(()=>delete meter.dataset.fps,1800);
     }
     if(!smooth||graphNow()!==g)return;
     const gap=Math.hypot(x-sx,y-sy);
     if(gap<.25)return;
     const scale=Math.min(1,44/(gap*zoom)),rx=(x-sx)*scale,ry=(y-sy)*scale;
     const settle=dragRenderer(g,ids),start=performance.now();
     finishSettle=()=>settle(0,0,true);
     function release(time=start+175){
       const t=Math.min(1,Math.max(0,time-start)/175);
       const weight=(1-t)**2*(1-2.6*t);
       settle(rx*weight,ry*weight,t===1);
       if(t===1)finishSettle=null;
       motionFrame=t===1?0:requestAnimationFrame(release);
     }
     release(start);
   }
 };
}

// A recipe owns its internal wires only. Graph anchors always belong to the destination.
function saveRecipe(){
 const g=graphNow(),list=selectedWithContents().filter(n=>!fixed(n));
 if(!list.length)return toast('Select at least one reusable card.');
 const first=selection().find(n=>n.t==='folder')||list[0];
 const title=first.t==='folder'?first.p.name:list.length>1?list.length+' nodes':first.label||types[first.t][0];
 const name=prompt('Name this recipe',title)?.trim();
 if(!name)return;
 const recipe=selectionBundle(name);
 try{localStorage.setItem(key+'recipes',JSON.stringify([...recipes,recipe]))}
 catch{return toast('Recipe could not be saved. Check available browser storage.')}
 recipes.push(recipe);tab=2;$('#search').value='';library();
 toast('Saved '+name+' · '+list.length+' node'+(list.length===1?'':'s'));
}
function insertRecipe(g,recipe,x,y,dropped,checkpoint=false){
 const part=clone(recipe.bundle),list=part.nodes;
 if(g.nodes.length+list.length>1000)throw Error('This recipe would exceed the graph’s 1,000 node limit.');
 const ids=new Map(list.map(n=>[n.id,uid()])),looks=new Map();
 const visible=visibleList(part),anchor=visible.find(n=>n.t==='folder')||visible[0];
 let dx=Math.max(x-anchor.x,24-Math.min(...list.map(n=>n.x)));
 let dy=Math.max(y-anchor.y,24-Math.min(...list.map(n=>n.y)));
 const existing=visibleList(g);
 if(!dropped){
   const left=Math.min(...visible.map(n=>n.x))+dx,right=Math.max(...visible.map(n=>n.x))+dx;
   const top=Math.min(...visible.map(n=>n.y)),bottom=Math.max(...visible.map(n=>n.y));
   for(const other of existing.filter(n=>n.x>left-252&&n.x<right+252).sort((a,b)=>a.y-b.y)){
     if(other.y>top+dy-132&&other.y<bottom+dy+132)dy+=Math.ceil((other.y+144-top-dy)/24)*24;
   }
 }
 const all={nodes:[...g.nodes]};
 for(const n of list){
   delete n.phpIndex;
   n.id=ids.get(n.id);n.x+=dx;n.y+=dy;
   if(n.group)n.group=ids.get(n.group);
   if(n.orderPos){n.orderPos.x+=dx;n.orderPos.y+=dy}
   if(n.t==='look'){
     const old=n.p.folder;n.p.folder=freeFolder(all,old);looks.set(old,n.p.folder);
   }
   if(n.t==='model')upgradeWriteLists(n.p);
   if(n.variables&&all.nodes.some(o=>o.variables&&Object.values(o.variables).some(v=>Object.values(n.variables).includes(v))))delete n.variables;
   all.nodes.push(n);
 }
 function rebind(n){
   const p=n.p;
   for(const k of ['modelId','classId','functionId','viewId','assetId','sharedId','pagination','template'])if(ids.has(p[k]))p[k]=ids.get(p[k]);
   if(p.formId){const [v,id]=p.formId.split(':');if(ids.has(v))p.formId=ids.get(v)+':'+id}
   if(n.t==='view'&&looks.has(p.look))p.look=looks.get(p.look);
   function rebindGraph(child){
     for(const k of Object.keys(child.variables||{})){
       if(!/^(model|class)_/.test(k)||!ids.has(k.slice(6)))continue;
       child.variables[k.slice(0,6)+ids.get(k.slice(6))]=child.variables[k];delete child.variables[k];
     }
     child.nodes.forEach(rebind);
   }
   if(n.child)rebindGraph(n.child);
   n.methods?.forEach(m=>rebindGraph(m.child));
 }
 const taken=[...g.nodes];
 for(const n of list){
   rebind(n);
   const uniqueField=(key,peers,sep='-')=>{
     const base=n.p[key];if(!base)return;
     let i=2;
     while(peers.some(o=>o.p[key]?.toLowerCase()===n.p[key].toLowerCase()))n.p[key]=base+sep+i++;
   };
   const peers=taken.filter(o=>o.t===n.t);
   if(n.t==='route'){uniqueField('path',peers.filter(o=>o.p.method===n.p.method));uniqueField('routeName',peers)}
   if('file' in n.p)uniqueField('file',isCallback(n)?taken.filter(isCallback):n.t==='view'?peers.filter(o=>o.p.look===n.p.look):peers);
   if(n.t==='migration')uniqueField('name',peers);
   if(withMethods(n))uniqueField('name',taken.filter(withMethods),'');
   taken.push(n);
 }
 for(const e of part.edges){e.a=ids.get(e.a);e.b=ids.get(e.b)}
 const candidate={...g,nodes:taken,edges:[...g.edges,...part.edges]};
 validate(candidate,mode(),mode()==='main'?candidate:project);
 if(checkpoint)remember();
 g.nodes.push(...list);g.edges.push(...part.edges);
 selectNodes(visible.filter(n=>!n.group));
}

// Layout runs only at a folder transition. Other folders move as rigid groups,
// including hidden children. Coordinates are canvas pixels, independent of zoom.
function reflowFolder(g,f,closing){
 if(!members(g,f).length){delete f.packed;return}
 const heights=new Map($$('#canvas [data-node]').map(el=>[el.dataset.node,el.offsetHeight]));
 const groups=new Map();
 for(const n of g.nodes){
   const id=n.group||n.id;
   if(!groups.has(id))groups.set(id,[]);
   groups.get(id).push(n);
 }
 function box(head,list){
   const cards=head.collapsed?[head]:list;
   const x=Math.min(...cards.map(n=>n.x)),y=Math.min(...cards.map(n=>n.y));
   return {head,list,x,y,r:Math.max(...cards.map(n=>n.x+252)),
     b:Math.max(...cards.map(n=>n.y+Math.max(132,(heights.get(n.id)||90)+24))),
     minX:Math.min(...list.map(n=>n.x)),minY:Math.min(...list.map(n=>n.y))};
 }
 const full=box(f,groups.get(f.id)),small=box(f,[f]);
 const others=g.nodes.filter(n=>!n.group&&n!==f).map(n=>box(n,groups.get(n.id)));
 const across=(a,b)=>a.x<b.r&&a.r>b.x,along=(a,b)=>a.y<b.b&&a.b>b.y;
 const hits=(a,b)=>across(a,b)&&along(a,b);
 const grid=v=>Math.ceil(v/24)*24;
 function shift(a,dx,dy){
   if(!dx&&!dy)return;
   a.x+=dx;a.r+=dx;a.y+=dy;a.b+=dy;a.moved=true;
   a.minX+=dx;a.minY+=dy;
   for(const n of a.list){
     if(mode()==='view')n.orderPos??={x:n.x,y:n.y};
     n.x+=dx;n.y+=dy;
     if(n.orderPos?.x===n.x&&n.orderPos.y===n.y)delete n.orderPos;
   }
 }
 if(closing){
   const moves=[];
   // Pull adjacent rows and columns towards the header, stopping at the first obstacle.
   for(const a of others.sort((a,b)=>a.x+a.y-b.x-b.y)){
     let dx=0,dy=0;
     if(a.x>=full.r&&along(a,full)){
       dx=Math.max(small.r-full.r,24-a.minX);
       for(const b of others)if(b!==a&&along(a,b)&&b.r<=a.x)dx=Math.max(dx,b.r-a.x);
     }else if(a.y>=full.b&&across(a,full)){
       dy=Math.max(small.b-full.b,24-a.minY);
       for(const b of others)if(b!==a&&across(a,b)&&b.b<=a.y)dy=Math.max(dy,b.b-a.y);
     }
     dx=Math.min(0,grid(dx));dy=Math.min(0,grid(dy));
     if(!dx&&!dy)continue;
     shift(a,dx,dy);
     moves.push({id:a.head.id,x:a.head.x,y:a.head.y,dx,dy});
   }
   if(moves.length)f.packed={x:f.x,y:f.y,moves};
   return;
 }
 // Restore the gap only for neighbors that are still where we left them.
 const packed=f.packed;delete f.packed;
 if(packed?.x===f.x&&packed.y===f.y&&Array.isArray(packed.moves)){
   const byId=new Map(others.map(a=>[a.head.id,a]));
   for(const m of packed.moves){
     const a=byId.get(m?.id);
     if(a&&a.head.x===m.x&&a.head.y===m.y&&[m.dx,m.dy].every(v=>Number.isFinite(v)&&v<=0&&v>=-100000))
       shift(a,-m.dx,-m.dy);
   }
 }
 // Resolve new occupants first, then their neighbors. Keep unrelated rows in place.
 const placed=[full];
 full.moved=true;
 for(const a of others.sort((a,b)=>a.y/144+a.x/264-b.y/144-b.x/264)){
   if(placed.some(b=>(b.moved||a.moved)&&hits(a,b))){
     let dx=0,dy=0;
     const row=placed.filter(b=>along(a,b)).sort((a,b)=>a.x-b.x);
     const col=placed.filter(b=>across(a,b)).sort((a,b)=>a.y-b.y);
     for(const b of row)if(a.x+dx<b.r&&a.r+dx>b.x)dx=grid(b.r-a.x);
     for(const b of col)if(a.y+dy<b.b&&a.b+dy>b.y)dy=grid(b.b-a.y);
     if(dx/264<dy/144)shift(a,dx,0);else shift(a,0,dy);
   }
   placed.push(a);
 }
}

function selectionBundle(name=''){
 const g=graphNow(),list=selectedWithContents().filter(n=>!fixed(n));
 if(!list.length)return null;
 const first=selection().find(n=>n.t==='folder')||list[0];
 const ids=new Set(list.map(n=>n.id));
 const recipe={name,mode:mode(),node:{t:first.t},bundle:clone({nodes:list,edges:g.edges.filter(e=>ids.has(e.a)&&ids.has(e.b))})};
 for(const node of recipe.bundle.nodes){
   if(!ids.has(node.group))delete node.group;
   delete node.packed;
 }
 return recipe;
}
function copyTools(){
 return btn('copy','copy','Copy · Ctrl/Cmd+C','Copy')+btn('duplicate','copy','Duplicate · Ctrl/Cmd+D','Duplicate');
}
function clipboardAction(action){
 const paste=action.startsWith('paste'),item=paste?clipboard:selectionBundle();
 if(!item||item.mode!==mode())return toast(paste?'Copy nodes in a compatible graph first.':'Select a reusable node first.');
 const cards=visibleList(item.bundle),anchor=cards.find(n=>n.t==='folder')||cards[0];
 const count=item.bundle.nodes.length+' node'+(item.bundle.nodes.length===1?'':'s');
 if(action==='copy'){clipboard=item;return toast('Copied '+count)}
 const g=graphNow(),before=g.nodes.length,point=action==='pasteHere'&&menuPoint;
 const left=Math.min(...cards.map(n=>n.x)),right=Math.max(...cards.map(n=>n.x));
 const rect=$('#canvas').getBoundingClientRect(),port=$('#viewport').getBoundingClientRect();
 const x=point?point.x:paste?(port.left-rect.left)/zoom+48+anchor.x-left:anchor.x+right-left+288;
 const y=point?point.y:paste?(port.top-rect.top)/zoom+48+anchor.y-Math.min(...cards.map(n=>n.y)):anchor.y;
 try{insertRecipe(g,item,Math.round(x),Math.round(y),!!point,true)}
 catch(e){return toast(e.message)}
 draw();reveal();popCards(g.nodes.slice(before));setInspector(true);
 toast((paste?'Pasted ':'Duplicated ')+count);
}

// A collapse is accepted only if the normal compiler reproduces the PHP verbatim.
function collapseButton(){
 if(mode()!=='controller')return '';
 const list=selectedWithContents().filter(n=>!fixed(n)&&n.t!=='folder');
 return list.length>1?btn('collapsePHP','braces','Preview combined PHP','Collapse to Custom PHP'):'';
}
function collapsePlan(){
 const g=graphNow(),parent=owner(),method=methodNow();
 const chosen=selectedWithContents().filter(n=>!fixed(n)&&n.t!=='folder');
 if(mode()!=='controller'||chosen.length<2)throw Error('Select at least two PHP nodes in one flow.');
 const hook=isCallback(parent)?parent.p.hookVariable||'data':null;
 const filter=parent.t==='filterListener',capture={refs:new Map()};
 const before=controllerSource(g,project,hook,null,filter,null,capture);
 const original=new Set(chosen.map(n=>n.id));
 const folders=new Set(selection().filter(n=>n.t==='folder').map(n=>n.id));
 const byId=new Map(g.nodes.map(n=>[n.id,n]));
 const flow=g.edges.filter(e=>e.port==='in');
 const wired=new Set(flow.flatMap(e=>[e.a,e.b]));
 const nodeAt=(block,i)=>typeof block[i]==='string'?capture.origins.get(block)?.get(i):block[i].node;
 function attempt(ids){
   const list=g.nodes.filter(n=>ids.has(n.id));
   for(const n of list){
     if(['breakLoop','continueLoop','collectResults'].includes(n.t)){
       let parent=joinOwner(g,n);
       while(parent&&!dataSpec(parent)?.repeat)parent=joinOwner(g,parent);
       if(!parent||!ids.has(parent.id))throw Error('Include the owning loop when collapsing '+types[n.t][0]+'.');
     }
     if(n.mute)throw Error('Enable muted nodes or leave them outside the selection.');
     if(n.breakpoint||n.watch?.trim()||n.t==='debugLog')throw Error('Keep Debug Log outside the block and clear watches or breakpoints on selected nodes first.');
   }
   const entering=flow.filter(e=>!ids.has(e.a)&&ids.has(e.b));
   const leaving=flow.filter(e=>ids.has(e.a)&&!ids.has(e.b));
   const lazy=!list.some(n=>wired.has(n.id));
   if((!lazy&&entering.length!==1)||leaving.length>1||leaving.some(e=>outName(e)!=='next'))
     throw Error('Select one uninterrupted flow. Include every branch of a selected decision, or select steps inside a single branch.');
   const found=new Set();
   let start=-1,end=-1,block=null,anchor=null;
   function inspect(lines,enclosed=false){
     for(let i=0;i<lines.length;i++){
       const n=nodeAt(lines,i),selectedHere=n&&ids.has(n.id);
       if(enclosed&&!selectedHere)throw Error('Select the complete decision, including both branches and their dependent values.');
       if(selectedHere){
         if(found.has(n.id)&&!(typeof lines[i]!=='string'&&i>0&&nodeAt(lines,i-1)===n))throw Error('A shared value runs in several branches. Leave that value outside the block.');
         found.add(n.id);
         if(!enclosed){
           if(!block){block=lines;start=i;anchor=n}
           if(block!==lines||end>=0&&i!==end+1)throw Error('These nodes are separated in the generated code. Include the intervening steps and their values.');
           end=i;
         }
       }
       if(typeof lines[i]!=='string'){
         if(lines[i].values?.testSteps)inspect(lines[i].values.testSteps,!!selectedHere);
         inspect(lines[i].a,!!selectedHere);
         inspect(lines[i].b,!!selectedHere);
       }
     }
   }
   inspect(capture.lines);
   if(!block||found.size!==ids.size)throw Error('Some selected nodes generate no code. Connect them to a flow or a value consumer first.');
   const code=capture.render(block.slice(start,end+1));
   if(!code.trim())throw Error('The selection produces no PHP statements.');
   const first=entering.length?byId.get(entering[0].b):anchor;
   const last=nodeAt(block,end);
   const pins={inputs:[],outputs:[],count:list.length,lazy,end:dataSpec(last)?.style==='end'};
   if(filter&&pins.end&&/^(?:return\b|exit\b|die\b)/.test(block[end]))pins.returns=true;
   const node={id:uid(),t:'php',x:first.x,y:first.y,p:{code},label:first.label||'Combined PHP',phpPins:pins};
   if(first.group&&!folders.has(first.group))node.group=first.group;
   const inputs=new Map(),outputs=new Map(),edges=[];
   // The compiler visits value dependencies in evaluation order, independent of
   // the order in which the user drew the wires.
   for(const [e,name] of capture.refs){
     if(ids.has(e.b)&&!ids.has(e.a)){
       const key=e.a+':'+outName(e);
       if(!inputs.has(key)){
         const port='input'+pins.inputs.length;
         pins.inputs.push(name);inputs.set(key,port);
         edges.push({...e,b:node.id,port});
       }
     }
   }
   for(const e of g.edges){
     const a=ids.has(e.a),b=ids.has(e.b);
     if(a&&b)continue;
     if(!a&&!b){edges.push({...e});continue}
     if(e.port==='in'){
       edges.push(a?{a:node.id,b:e.b,port:'in'}:{...e,b:node.id});continue;
     }
     const key=e.a+':'+outName(e);
     if(b){
       if(!inputs.has(key))throw Error('An incoming value is unused. Check its wire before collapsing.');
       continue;
     }
     if(!outputs.has(key)){
       const ref=capture.refs.get(e);
       if(!ref)throw Error('An outgoing wire has no compiled value. Connect the receiving node first.');
       outputs.set(key,'output'+pins.outputs.length);pins.outputs.push(ref);
     }
     edges.push({...e,a:node.id,out:outputs.get(key)});
   }
   if(lazy&&!pins.outputs.length)throw Error('Select a connected chain of values or execution steps.');
   const candidate={...g,nodes:[],edges,phpBase:g.phpBase||0};
   // Keep autogenerated variables stable when the node array gets shorter.
   g.nodes.forEach((old,i)=>{
     const index=old.phpIndex??((g.phpBase||0)+i+1);
     candidate.phpBase=Math.max(candidate.phpBase,index);
     if(old===first)candidate.nodes.push(node);
     if(!ids.has(old.id)&&!folders.has(old.id))candidate.nodes.push({...clone(old),phpIndex:index});
   });
   const replacement=method?{...parent,methods:parent.methods.map(m=>m===method?{...m,child:candidate}:m)}:{...parent,child:candidate};
   const ctx={...project,nodes:project.nodes.map(n=>n===parent?replacement:n)};
   validate(candidate,'controller',ctx);
   if(controllerSource(candidate,ctx,hook,null,filter)!==before)
     throw Error('This selection would change the generated PHP. Include its input values or choose a shorter chain.');
   return {candidate,node,list,extra:list.filter(n=>!original.has(n.id)),folders};
 }
 try{return attempt(original)}
 catch(firstError){
   // Offer to absorb private, implicit dependencies only when necessary.
   const ids=new Set(original),parents=new Map(),remaining=new Map();
   for(const e of g.edges){
     if(e.port==='in'||wired.has(e.a))continue;
     if(!parents.has(e.b))parents.set(e.b,[]);
     parents.get(e.b).push(e.a);
     remaining.set(e.a,(remaining.get(e.a)||0)+1);
   }
   for(const id of ids){
     for(const src of parents.get(id)||[]){
       remaining.set(src,remaining.get(src)-1);
       if(!remaining.get(src))ids.add(src);
     }
   }
   if(ids.size===original.size)throw firstError;
   return attempt(ids);
 }
}
function previewCollapse(){
 let plan;
 try{plan=collapsePlan()}catch(e){
   modal('Cannot collapse selection','<p>'+esc(e.message)+'</p><p>The graph is unchanged.</p>'+btn('close','close','Return to canvas','Back to canvas'));return;
 }
 const {candidate,node,list,extra,folders}=plan;
 const pins=node.phpPins;
 const names=items=>items.map(n=>esc(n.label||nodeTitle(n))).join(', ');
 modal('Collapse to Custom PHP',`<div id="collapsePreview">
 <p>Replace ${list.length} nodes${folders.size?' and their selected folders':''} with one editable PHP block. The generated PHP matches the current flow. Undo restores the original nodes and wires.</p>
 ${extra.length?'<p class="extraInputs">Includes '+extra.length+' additional input nodes to keep execution order · '+names(extra)+'</p>':''}
 <label>Node name<input id="collapseName" maxlength="120" value="${esc(node.label)}"></label>
 <p>${pins.inputs.length} value inputs · ${pins.outputs.length} value outputs · The block keeps this PHP as written. Later changes to referenced models or forms will need manual edits.</p>
 ${expandCodeButton('collapseCode')}<pre id="collapseCode"  tabindex="0"></pre>
 <div class="row">${btn('close','close','Keep selection','Cancel')}${btn('applyCollapse','braces','Replace nodes with PHP','Collapse '+list.length+' nodes')}</div></div>`);
 paintCode($('#collapseCode'),node.p.code,'php');
 $('[data-act=applyCollapse]').onclick=()=>{
   node.label=$('#collapseName').value.trim()||node.label;
   remember(true);Object.assign(graphNow(),candidate);
   $('dialog').close();selectNodes([node]);draw();reveal();setInspector(true);popCards([node]);
   toast('Collapsed '+list.length+' nodes · Undo to restore');
 };
}

// Bulk editing uses field references, never a search over serialized project data.
// Compact rule lists use the same objects and PHP compiler as the Input inspector.
function macroRules(text){
 if(!text)return [];
 let rules;
 if(text.startsWith('[')){
   try{rules=JSON.parse(text)}catch{throw Error('Invalid JSON validation list.')}
 }else rules=text.split('|').map(part=>{
   const at=part.indexOf('=>'),message=at<0?'':part.slice(at+2).trim();
   const chunks=(at<0?part:part.slice(0,at)).split(':');
   const rule=chunks.shift().trim().toLowerCase(),custom=rule==='custom'?(chunks.shift()||'').trim():'';
   return {rule,custom,param:chunks.join(':').trim(),message};
 });
 return rules.map(item=>{
   const r={param:'',custom:'',message:'',...item};
   if(!Object.hasOwn(validationTypes,r.rule)||!['rule','custom','param','message'].every(k=>typeof r[k]==='string'))throw Error('Unknown or invalid validation rule “'+(r.rule||'')+'”.');
   if(!validationTypes[r.rule]&&r.param)throw Error(r.rule+' does not take a parameter.');
   if(['min','max'].includes(r.rule)&&(!/^\d+$/.test(r.param)||!Number.isSafeInteger(+r.param)||(r.rule==='max'&&!+r.param)))throw Error('Use a whole length for '+r.rule+'.');
   ruleSource(r,'Input');return r;
 });
}
function ruleListText(rules=[]){
 const line=rules.map(r=>r.rule+(r.rule==='custom'?':'+r.custom:'')+(r.param?':'+r.param:'')+(r.message?' => '+r.message:'')).join(' | ');
 try{
   const round=macroRules(line);
   if(round.length===rules.length&&rules.every((r,i)=>['rule','param','message','custom'].every(k=>r[k]===round[i][k])))return line;
 }catch{}
 return JSON.stringify(rules);
}
function macroLine(value){
   if(!value)return '""';
   return value.trim()!==value||/^(~|""|@text )|[\r\n]/.test(value)?'@text '+JSON.stringify(value):value;
}
function saveFormMacro(inputs,edits){
 const copies=new Map(inputs.map(n=>[n,clone(n)]));
 for(const e of edits){
   if(e.create){copies.set(e.n,e.n);continue}
   const copy=copies.get(e.n);
   (e.obj===e.n?copy:copy.p)[e.key]=e.value;
 }
 const blocks=Object.entries(macroNames).map(([k,title])=>[title,...Array.from(copies.values(),n=>{
   const value=macroCurrent(n,k);
   return macroLine(value);
 })].join('\n'));
 download('form-macro.txt',blocks.join('\n\n'));
}
const macroNames={validation:'Validation',label:'Label',name:'Name',class:'Class',type:'Type',rows:'Rows',defaultValue:'Default value',errorKey:'Error key',width:'Desktop · 900px and up',tabletWidth:'Tablet · 600–899px',phoneWidth:'Phone · under 600px',nodeLabel:'Node name',errorVariable:'Error variable'};
const bulkKey=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
const bulkTitle=k=>k==='code'?'Code':k.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
function bulkChoices(n,k,view){
 const p=n.p;
 if(n.t==='input'&&Object.hasOwn(fieldWidths,k))return widthChoices(k);
 if(n.t==='form'&&k==='enctype')return formEncodings;
 if(k==='sharedHook'||k==='showButton'||k==='privateUpload')return [];
 if(k==='displayMode'&&n.t==='viewFilter')return filterModes;
 if(k==='unwired'&&n.t==='view')return [];
 if(k==='layout'&&n.t==='view')return viewLayouts;
 if(k==='look')return nodes(project,'look').filter(activeDefinition).map(o=>o.p.folder);
 if(k==='instanceMode')return [['shared','Shared'],['fresh','Fresh']];
 if(k==='formId')return projectForms(project).map(o=>[o.id,o.label]);
 if(k==='viewId')return nodes(project,'view').filter(x=>!x.mute).map(o=>[o.id,o.p.look+' / '+o.p.file]);
 if(k==='sharedId')return sharedOptions(project,view);
 if(k==='assetId')return viewAssets(project,view).map(o=>[o.id,o.p.filename]);
 if(k==='pagination'||k==='template'){
   const owner=n.t==='view'?n:view;
   return [k==='pagination'?['auto','First template or Bootstrap']:['inherit','View default'],['bootstrap','Bootstrap · framework default'],...templatesFor(project,owner.p.look).map(t=>[t.id,(t.label||t.p.file)+' · '+(t.pagerParts?'Custom':t.p.design)])];
 }
 if(calls.includes(n.t)&&k.endsWith('Id')){
   const def=find(project,p.modelId||p.classId);
   const options=k==='methodId'?availableMethods(def).filter(m=>!m.builtin):nodes(project,callType(n.t)).filter(activeDefinition);
   return options.map(d=>[d.id,d.p?.name??d.name]);
 }
 if(k.endsWith('Id'))return [];
 if(k==='orientation')return [['P','Portrait'],['L','Landscape']];
 if(k==='pdfMode')return [['I','Open in browser'],['D','Download']];
 if(k==='repeat')return [['Count','Fixed count'],['Array','For each item']];
 if(k==='display')return [['auto','Auto · match file type'],['url','URL only'],['link','Download link']];
 if(Object.hasOwn(alterKinds,n.t)&&alterChoices[k])return alterChoices[k];
 if(k==='direction'&&n.t==='dropTable')return ['up','down'];
 if(k==='keyAction')return [['keep','Keep only listed keys'],['remove','Remove listed keys']];
 if(k==='numericKeys')return [['reindex','Reindex from 0'],['preserve','Preserve original keys']];
 if(['includeStyles','recursive'].includes(k))return [['true','Yes'],['false','No']];
 if(k==='fallbackWhen')return [['falsy','Falsy · PHP ?:'],['null','Null only · PHP ??'],['nullFalse','Null or false'],['false','False only'],['blank','Null or empty text']];
 if(k==='fallbackType')return [['text','Text'],['number','Number'],['true','Boolean · true'],['false','Boolean · false'],['array','Empty array []'],['null','Null']];
 if(k==='design'||k==='preset')return [];
 return controllerChoices(n,k)||choices[k]||null;
}
function bulkOption(options,text){
 const q=bulkKey(text);
 const pairs=options.map(x=>Array.isArray(x)?x:[x,x]);
 const hits=pairs.filter(([id,label])=>bulkKey(label)===q||bulkKey(String(id))===q);
 if(hits.length!==1)throw Error(hits.length?'Ambiguous option':'No matching dropdown option');
 return hits[0];
}
function macroProperty(text){
 const q=bulkKey(text);
 for(const [key,name] of Object.entries(macroNames)){
   if([name,name.split(' · ')[0],bulkTitle(key),key].map(bulkKey).includes(q))return key;
 }
 if(['server validation','rules'].includes(q))return 'validation';
 if(q==='error')return 'errorVariable';
 if(q==='desktop width'||q==='field width')return 'width';
}
function macroValue(n,key,text){
 if(text==='""')text='';
 else if(text.startsWith('@text ')){
   text=JSON.parse(text.slice(6));if(typeof text!=='string')throw Error('Expected quoted text.');
 }
 if(key==='rows')return textareaRows(text);
 if(key==='validation')return macroRules(text);
 if(key==='name'&&!text)throw Error('A field name cannot be empty.');
 if(key==='errorVariable'&&text)namedVariable({variables:{error:text}},'error','');
 if(key==='type'||Object.hasOwn(fieldWidths,key)){
   const options=bulkChoices(n,key);
   if(key!=='type'){
     const part=options.find(([v,label])=>label.split(' · ').map(bulkKey).includes(bulkKey(text)));
     if(part)return part[0];
   }
   try{return bulkOption(options,text)[0]}
   catch{throw Error(key==='type'?'Choose '+choices.type.join(', ')+'.':'Choose a width from 1 to 12'+(key==='width'?'.':' or auto.'))}
 }
 return text;
}
function macroTarget(n,k){
 if(k==='nodeLabel')return [n,'label'];
 if(k==='errorVariable')return [n,'variables'];
 return [n.p,k];
}
function macroCurrent(n,k){
 if(k==='validation')return ruleListText(n.p.validation);
 if(k==='errorVariable')return n.variables?.error||'';
 const [obj,key]=macroTarget(n,k);return obj[key]??'';
}
function formPlan(existing,script,form=null,g=graphNow()){
 // Work with detached inputs until every block passes validation.
 const fields=existing.slice(),extra=graph(),autoOld=new Set();
 const firstX=Math.max(24,(form?.x||24)-264);
 let bottom=0;
 function appendInput(){
   if(!form)throw Error('Select a form to add inputs.');
   if(form.mute)throw Error('Enable this form before adding inputs.');
   if(g.nodes.length+extra.nodes.length>=1000)throw Error('Adding more inputs would exceed the 1,000 node graph limit.');
   const j=extra.nodes.length,index=fields.length+1;
   if(!j)bottom=Math.ceil(Math.max(...g.nodes.map(n=>Math.max(n.y,n.orderPos?.y||0)))/24)*24+192;
   const n=make(extra,'input',firstX+j%4*264,bottom+Math.floor(j/4)*192,
     {name:'field_'+index,label:'Field '+index,errorKey:'errors.field_'+index});
   link(extra,n,form,'content');fields.push(n);
 }
 const rows=script.replace(/^\uFEFF/,'').split(/\r\n?|\n/),seen=new Set(),edits=[],keys=new Map();
 let k='',i=0,header=0;
 function change(n,prop,value,pos){
   const old=macroCurrent(n,prop);
   const after=prop==='validation'?ruleListText(value):value;
   if(old===after)return;
   const [obj,key]=macroTarget(n,prop);
   edits.push({n,obj,key,value:prop==='errorVariable'?{...n.variables,error:value}:value,
     before:old,after,label:(pos+1)+' · '+(n.p.label||n.p.name),field:macroNames[prop]});
 }
 function finish(){
   if(k&&!i)throw Error('Line '+header+' · Add values below '+macroNames[k]+'.');
   k='';
 }
 for(const [index,line] of rows.entries()){
   const text=line.trim(),prefix='Line '+(index+1)+' · ';
   if(!text){finish();continue}
   if(!k){
     k=macroProperty(text);i=0;header=index+1;
     if(!k)throw Error(prefix+'Unknown input property “'+text+'”.');
     if(seen.has(k))throw Error(prefix+'Use one block for '+macroNames[k]+'.');
     seen.add(k);continue;
   }
   if(i>=fields.length)appendInput();
   const n=fields[i++];
   if(text==='~')continue;
   let value;
   try{value=macroValue(n,k,text)}catch(e){throw Error(prefix+macroNames[k]+' · '+e.message)}
   if(!keys.has(n))keys.set(n,{});
   keys.get(n)[k]=value;change(n,k,value,i-1);
 }
 finish();
 for(const [n,values] of keys){
   if(values.validation?.length&&!n.p.validation?.length){
     const name=values.name||n.p.name;
     if(!Object.hasOwn(values,'defaultValue')&&!n.p.defaultValue&&!['password','file'].includes(values.type||n.p.type)){
       autoOld.add(n);values.defaultValue='old.'+name;change(n,'defaultValue',values.defaultValue,fields.indexOf(n));
     }
     if(!Object.hasOwn(values,'errorKey')&&(!n.p.errorKey||n.p.errorKey===n.p.name+'_error'||n.p.errorKey==='firstname_error')){
       values.errorKey='errors.'+name;change(n,'errorKey',values.errorKey,fields.indexOf(n));
     }
   }
   if(!values.name||values.name===n.p.name)continue;
   for(const prop of ['defaultValue','errorKey']){
     if(Object.hasOwn(values,prop))continue;
     const old=n.p[prop];
     for(const prefix of ['old.','errors.'])if(old===prefix+n.p.name)change(n,prop,prefix+values.name,fields.indexOf(n));
     if(prop==='errorKey'&&old===n.p.name+'_error')change(n,prop,values.name+'_error',fields.indexOf(n));
   }
 }
 if(extra.nodes.length){
   const reserved=new Set(existing.map(n=>keys.get(n)?.name??n.p.name));
   for(const n of extra.nodes)if(keys.get(n)?.name)reserved.add(keys.get(n).name);
   for(const n of extra.nodes){
     const changes=keys.get(n)||{};
     if(changes.name)continue;
     const base=String(changes.label||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'')||n.p.name;
     let name=base,num=2;
     while(reserved.has(name))name=base+'_'+num++;
     reserved.add(name);
     n.p.name=name;
     if(!Object.hasOwn(changes,'errorKey'))n.p.errorKey='errors.'+name;
   }
 }
 if(seen.has('name')){
   const names=fields.map(n=>keys.get(n)?.name??n.p.name);
   for(const [n,v] of keys)if(v.name&&n.p.name!==v.name&&names.filter(x=>x===v.name).length>1)throw Error('Duplicate input name “'+v.name+'”.');
 }
 if(!extra.nodes.length)return edits;
 const added=new Set(extra.nodes),plan=[];
 for(const e of edits){
   if(added.has(e.n))e.obj[e.key]=e.value;
   else plan.push(e);
 }
 extra.nodes.forEach((n,j)=>{
   if(autoOld.has(n))n.p.defaultValue='old.'+n.p.name;
   const index=existing.length+j+1;
   plan.push({create:true,properties:Object.keys(keys.get(n)||{}),n,g,edge:extra.edges[j],field:'New input',label:index+' · '+n.p.label,
     before:'',after:[n.p.name,n.p.type,...Object.entries(keys.get(n)||{}).filter(([k])=>!['name','label','type'].includes(k)).map(([k,v])=>macroNames[k]+' = '+macroCurrent(n,k))].join(' · ')});
 });
 return plan;
}
function searchFields(list,onlyHTML,deep,owner=null){
 const out=[];
 function walk(n,g,view,where){
   const title=String(nodeTitle(n,view)||''),label=where+(title.slice(0,90)||types[n.t][0]);
   const folder=n.t==='folder';
   if(title)out.push({n,g,view,label,field:folder?'Folder name':'Node name',isTitle:true,
     obj:folder?n.p:n,key:folder?'name':'label',before:title,automatic:!folder&&!n.label?.trim()});
   if(folder)return;
   function add(obj,key,field,options=null){
     const v=obj[key];if(typeof v!=='string'||!v)return;
     let before=v;
     if(options){
       const o=options.find(x=>(Array.isArray(x)?x[0]:x)===v);
       if(!o)return;
       before=Array.isArray(o)?o[1]:o;
     }
     out.push({n,g,obj,key,label,field,options,before,oldId:v});
   }
   if(onlyHTML){add(n.p,'code','HTML');return}

   for(const k of Object.keys(n.p)){
     if(typeof n.p[k]!=='string')continue;
     const name=n.t==='input'?macroNames[k]:n.t==='html'&&['code','css','js'].includes(k)?({code:'HTML',css:'CSS',js:'JavaScript'})[k]:bulkTitle(k);
     add(n.p,k,name,bulkChoices(n,k,view));
   }
   for(const k of Object.keys(n.variables||{}))add(n.variables,k,'Variable · '+k);
   for(const [i,r] of (n.t==='input'?n.p.validation:[]).entries())
     for(const k of ['param','message','custom','rule'])add(r,k,'Rule '+(i+1)+' · '+k,k==='rule'?Object.keys(validationTypes):null);
   if(n.t==='permissions')for(const row of n.p.permissions)for(const k of ['name','slug','group','description'])add(row,k,'Permission · '+k);
   for(const m of n.methods||[]){
     if(m.chain)continue;
     add(m,'name','Method name');add(m,'parameters','PHP parameters');
     if(deep)for(const child of m.child.nodes)walk(child,m.child,null,label+' / '+m.name+' / ');
   }
   if(deep&&n.child)for(const child of n.child.nodes)walk(child,n.child,n.t==='view'?n:null,label+' / ');
 }
 for(const [i,n] of list.entries()){
   if(owner)walk(n,owner.child,owner,'#'+(i+1)+' · ');
   else walk(n,graphNow(),current(),'');
 }
 return out;
}
function replacePlan(fields,findText,replacement,matchCase=false,word=false){
 if(!findText)return [];
 const literal=findText.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&');
 const pattern=new RegExp(word?'(?<![\\p{L}\\p{N}_])'+literal+'(?![\\p{L}\\p{N}_])':literal,matchCase?'gu':'giu');
 const out=[];
 for(const f of fields){
   let count=0,start=0,highlight='',line=1;const lines=[];
   const text=f.before.replace(pattern,(match,index)=>{
     if(['html','sharedHtml'].includes(f.n.t)&&!f.isTitle){
       for(let j=start;j<index;j++)if(f.before[j]==='\n')line++;
       if(lines.length<6&&lines.at(-1)!==line)lines.push(line);
       for(const ch of match)if(ch==='\n')line++;
     }
     highlight+=esc(f.before.slice(start,index))+'<mark>'+esc(match)+'</mark>';
     start=index+match.length;count++;return replacement;
   });
   if(!count)continue;
   const edit={...f,after:text,count,lines,value:text,highlight:highlight+esc(f.before.slice(start))};
   try{
     if(f.options)[edit.value,edit.after]=bulkOption(f.options,text);
     if(f.obj===f.n.variables&&text)namedVariable({variables:{v:text}},'v','');
     if(f.obj===f.n.p&&f.key==='name'&&f.n.t==='input'&&!text.trim())throw Error('Input name is required');
   }catch(e){edit.error=e.message}
   out.push(edit);
 }
 return out;
}


// Stage the batch and check graph invariants before committing a single history entry.
function commitBulk(edits,keepOpen=false){
 if(!edits.length)return;
 const patches=[],stage=(obj,key,value)=>{
   const old=obj[key];patches.push({obj,key,value,old,had:Object.hasOwn(obj,key)});obj[key]=value;
 };
 try{
   const additions=edits.filter(e=>e.create);
   if(additions.length){
     const g=additions[0].g;
     stage(g,'nodes',g.nodes.concat(additions.map(e=>e.n)));
     stage(g,'edges',g.edges.concat(additions.map(e=>e.edge)));
   }
   for(const e of edits){
     if(e.create)continue;
     if(e.error)throw Error(e.error);
     if(!e.automatic)stage(e.obj,e.key,e.value);
   }
   // Keep generated names linked to properties when the new title follows automatically.
   for(const e of edits)if(e.automatic&&nodeTitle(e.n,e.view)!==e.value)
     stage(e.obj,e.key,e.value);
   for(const e of edits){
     const {n,obj,key,g,before,value}=e;
     if(obj===n.p&&key==='code'&&['html','custom'].includes(n.t)){
       const from=[...before.matchAll(slotRE)],to=[...value.matchAll(slotRE)],valid=new Set(ports(n));
       for(const edge of g.edges.filter(x=>x.b===n.id)){
         if(valid.has(edge.port))continue;
         const positions=from.flatMap((m,i)=>m[1]+':'+m[2]===edge.port?[i]:[]);
         const names=unique(positions.map(i=>to[i]?.[1]+':'+to[i]?.[2]));
         if(from.length!==to.length||names.length!==1||!valid.has(names[0]))throw Error('This edit removes the connected '+edge.port+' port. Disconnect it first or exclude this property.');
         stage(edge,'port',names[0]);
       }
     }
     if(obj===n.p&&['modelId','classId'].includes(key)){
       const prev=availableMethods(find(project,e.oldId)).find(m=>m.id===n.p.methodId);
       const def=find(project,value),all=availableMethods(def);
       if(n.p.methodId&&!all.some(m=>m.id===n.p.methodId)){
         const equivalent=all.find(m=>m.name===prev?.name);
         if(!equivalent)throw Error('The target class needs a matching method. Select a method on the call node first.');
         stage(n.p,'methodId',equivalent.id);
       }
     }
     if(obj===n.p&&key==='folder'&&n.t==='look'){
       if(!validFolder(n,value))throw Error('Choose a valid, unique Look folder.');
       if(project.nodes.some(x=>['view','plugin'].includes(x.t)&&x.p.look===before))throw Error('Include the Plugin and Views using this Look, or rename the Look in Properties to update its references.');
     }
   }
   validate(clone(project));
 }finally{
   for(let i=patches.length-1;i>=0;i--){
     const {obj,key,old,had}=patches[i];if(had)obj[key]=old;else delete obj[key];
   }
 }
 remember(true);
 for(const {obj,key,value} of patches)obj[key]=value;
 const tables=edits.filter(e=>e.key==='table'&&e.obj===e.n.p);
 offerModelTables(tables,new Set(tables.map(e=>e.n)));
 wire=null;
 if(!keepOpen)$('dialog').close();
 draw();
 if(!keepOpen)toast('Applied '+edits.length+' changes · Undo available');
}
function batchButtons(list){
 const n=list[0];
 if(!n)return '';
 return (list.length===1&&n.t==='form'?btn('formMacro','braces','Edit inputs in form order','Form macro')+btn('fromTable','layers','Create inputs from a migration table','Import from table'):'')+
 btn('bulkFind','findText','Find and replace in '+(list.length>1?'selection':n.t==='folder'?'folder':n.t==='html'?'HTML':n.t==='view'?'this View’s Custom HTML nodes':'node'),'Find & replace');
}
function batchModal(form=null){
 const g=graphNow(),list=selection(),single=list.length===1?list[0]:null;
 const view=single?.t==='view'?single:null;
 const cards=view?.child.nodes.filter(n=>n.t==='html');
 const onlyHTML=['html','sharedHtml'].includes(single?.t),targets=selectedWithContents();
 const inputs=form?formFields(g,form):[];
 const title=form?'Form macro':view?'Find & replace · '+nodeTitle(view):onlyHTML?'Find & replace · HTML':single?.t==='folder'?'Find & replace · '+single.p.name:'Find & replace';
 const hasChildren=!form&&!view&&targets.some(n=>n.child||n.methods?.some(m=>!m.chain));
 const intro=form?inputs.length+' inputs in display order':view?cards.length+' Custom HTML node'+(cards.length===1?'':'s')+' in this View':onlyHTML?'Node name and HTML':targets.length+' nodes on this canvas';
 const picker=form?`<label>Load current values<select id="batchLoad"><option value="">Add a property block…</option>${Object.entries(macroNames).map(([k,label])=>`<option value="${k}">${label}</option>`).join('')}</select></label>
 <label>Script<textarea id="batchScript" spellcheck="false" placeholder="Label&#10;First Name&#10;Last Name&#10;&#10;Type&#10;text&#10;text"></textarea></label>
 <p>One input per line. Separate properties with a blank line. Each block starts at input 1. The longest list sets the minimum number of inputs. Use <code>~</code> to skip or <code>""</code> to clear text.</p>
 <details><summary>Validation syntax</summary><p>Use one line per input under Validation. Separate rules with | and add an optional message with =&gt;.</p><code>required | email | max:150<br>required | min:8 =&gt; Use 8 characters</code><p>Use custom:rule_name:parameter for registered rules. For patterns or messages containing | use a JSON array of rule objects. Load current values to see examples from your inputs.</p><p>${Object.keys(validationTypes).join(', ')}</p></details>
 <div class="batchTools"><button type="button" id="openMacro">Open macro</button><input type="file" id="macroFile" accept=".txt,text/plain" hidden><button type="button" id="saveMacro">Download full macro</button></div>
 <details><summary>Properties and choices</summary><p>${Object.values(macroNames).join(' • ')}.</p><p>Types include ${choices.type.join(', ')}. Rows sets the visible height of a textarea. Widths accept 1–12, Half or Full. Tablet and phone also accept auto.</p></details>`:
 `<label>Find<textarea id="batchFind" spellcheck="false" placeholder="users"></textarea></label>
 <label>Replace with<textarea id="batchReplace" spellcheck="false" placeholder="customers"></textarea></label>
 <label>Search in<select id="batchScope">${view?`<option value="code">HTML only</option><option value="css">CSS only</option><option value="js">JavaScript only</option><option value="source">HTML, CSS and JavaScript</option><option value="names">Custom HTML node names</option><option value="view">View name and properties</option><option value="deep">View and all nested properties</option>`:`<option value="both">Node names and ${onlyHTML?'HTML':'properties'}</option><option value="names">Node names only</option><option value="props">${onlyHTML?'HTML':'Properties'} only</option>`}</select></label>
 <label class="batchCheck"><input type="checkbox" id="batchCase">Match case</label>
 <label class="batchCheck"><input type="checkbox" id="batchWord">Whole words</label>
 ${hasChildren?'<label class="batchCheck"><input type="checkbox" id="batchDeep">Include nested graphs</label>':''}
 <p>Literal text. Each checked property replaces all its matches. An empty replacement removes the matched text.</p>
 <p>${view?'Includes collapsed folders, muted nodes and unconnected nodes. Line numbers refer to the original text in each editor.':onlyHTML?'CSS and JavaScript stay unchanged.':'Includes editable text and dropdown choices. Internal IDs and attachments stay untouched.'}</p>`;
 modal(title,`<div id="batchPanel"><div class="batchMain"><div class="batchControls"><b>${esc(intro)}</b>${picker}</div>
 <div class="batchReview"><div class="batchBar"><b id="batchCount"></b>${form?'':'<button id="batchToggle">Deselect all</button>'}</div><div id="batchRows"></div></div></div>
 <div class="batchFoot"><span id="batchMessage" role="status"></span><button data-act="close">${form?'Cancel':'Done'}</button><button id="batchApply"  disabled>Apply changes</button></div></div>`);
 const rows=$('#batchRows'),count=$('#batchCount'),message=$('#batchMessage'),apply=$('#batchApply'),script=$('#batchScript');
 let edits=[],deep=null,fields=[];
 function selectedEdits(){return edits.filter(e=>!e.error&&e.selected&&e.changed)}
 function status(){
   const enabled=selectedEdits(),invalid=edits.filter(e=>e.error);
   apply.disabled=!enabled.length;
   apply.textContent='Apply '+enabled.length+' change'+(enabled.length===1?'':'s');
   const hits=edits.reduce((a,e)=>a+(e.count||0),0);
   count.textContent=form?edits.length+' proposed change'+(edits.length===1?'':'s'):hits+(hits===1?' match':' matches')+' · '+edits.length+(edits.length===1?' property':' properties');
   message.textContent=invalid.length?invalid.length+' invalid choices excluded. Review the marked rows.':enabled.length?'One Undo restores this batch.':'No changes selected.';
   const added=enabled.filter(e=>e.create).length;
   if(added)message.textContent='This form has '+inputs.length+' inputs. Apply will add and connect '+added+' more. One Undo restores the batch.';
   if(!form)$('#batchToggle').textContent=enabled.length?'Deselect all':'Select all';
 }
 const activeFields=new Map();
 function currentInputs(){
   const groups=new Map(inputs.map(n=>[n,[]]));
   for(const e of edits){
     if(e.create){
       const keys=new Set(['label','type','name',...e.properties]);
       groups.set(e.n,[...keys].map(k=>({field:macroNames[k],after:macroCurrent(e.n,k)})));
     }else groups.get(e.n).push(e);
   }
   const total=groups.size,added=total-inputs.length;
   const updated=[...groups.values()].filter(a=>a.length).length-added;
   count.textContent=total+' input'+(total===1?'':'s')+' · '+updated+' edited · '+added+' new';
   apply.textContent='Apply to '+(updated+added)+' input'+(updated+added===1?'':'s');
   return [...groups].map(([n,changes],i)=>{
     const fresh=i>=inputs.length;
     const title=n.p.label||n.p.name;
     const badge=fresh?'<span class="macroNew">New input</span>':changes.length?'':'<small>Unchanged</small>';
     const index=Math.max(0,changes.findIndex(c=>c.field===activeFields.get(i)));
     const id='macro-'+i+'-';
     const tabs=changes.map((c,j)=>`<button type="button" role="tab" id="${id}t${j}" aria-controls="${id}p${j}" aria-selected="${index===j}" tabindex="${index===j?0:-1}" title="${esc(c.after||'∅')}"><span>${esc(c.field)}</span><strong>${esc(c.after||'∅')}</strong></button>`).join('');
     const panels=changes.map((c,j)=>`<div role="tabpanel" id="${id}p${j}" aria-labelledby="${id}t${j}" ${index===j?'':'hidden'}>${fresh?'':'<s>'+esc(c.before||'∅')+'</s> → '}<strong>${esc(c.after||'∅')}</strong></div>`).join('');
     return `<div class="macroRow"><div class="macroHeading"><b>${i+1} · ${esc(title)}</b>${badge}<small>${esc(n.p.name)} · ${esc(n.p.type)}</small></div>${tabs?`<div class="macroTabs" role="tablist" data-row="${i}" aria-label="Input ${i+1}">${tabs}</div>${panels}`:''}</div>`;
   }).join('')||'<p>Start a list to create inputs on this form.</p>';
 }
 if(form)rows.onclick=rows.onkeydown=event=>{
   const target=event.target.closest('[role=tab]');
   if(!target)return;
   const bar=target.parentElement,tabs=[...bar.children],i=tabs.indexOf(target);
   const next=event.type==='click'?i:({ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1})[event.key];
   if(!Number.isInteger(next))return;
   event.preventDefault();
   tabs.forEach((tab,j)=>{
     tab.setAttribute('aria-selected',String(j===next));tab.tabIndex=j===next?0:-1;
     document.getElementById(tab.getAttribute('aria-controls')).hidden=j!==next;
   });
   activeFields.set(+bar.dataset.row,tabs[next].firstElementChild.textContent);
   tabs[next].focus();
 };
 function render(keepSelection=false){
   const excluded=new Map();
   if(keepSelection)for(const e of edits)if(e.changed&&!e.error&&!e.selected){
     if(!excluded.has(e.obj))excluded.set(e.obj,new Set());
     excluded.get(e.obj).add(e.key);
   }
   edits=[];apply.disabled=true;
   if(form)$('#saveMacro').disabled=true;
   try{
     if(form)edits=formPlan(inputs,script.value,form,g);
     else{
       const scope=$('#batchScope').value||(view?'code':'both');
       const nested=view?scope:hasChildren&&$('#batchDeep').checked;
       const custom=view&&scope!=='view'&&scope!=='deep';
       if(deep!==nested){
         fields=custom?searchFields(cards,false,false,view):searchFields(targets,onlyHTML,view?scope==='deep':nested);
         deep=nested;
       }
       const pool=scope==='names'?fields.filter(f=>f.isTitle):custom?
         fields.filter(f=>!f.isTitle&&(scope==='source'?['code','css','js'].includes(f.key):f.key===scope)):
         scope==='props'?fields.filter(f=>!f.isTitle):fields;
       edits=replacePlan(pool,$('#batchFind').value,$('#batchReplace').value,$('#batchCase').checked,$('#batchWord').checked);
     }
     for(const e of edits){e.changed=e.before!==e.after;e.selected=e.changed&&!e.error&&!excluded.get(e.obj)?.has(e.key)}
     if(form){status();rows.innerHTML=currentInputs();$('#saveMacro').disabled=!inputs.length&&!edits.length;return}
     rows.innerHTML=edits.map((e,i)=>{
       const check=`<input type="checkbox" data-batch-index="${i}" ${e.selected?'checked':'disabled'}>`;
       const loc=e.lines?.length?' · Line'+(e.lines.length>1?'s ':' ')+e.lines.slice(0,5).join(', ')+(e.lines.length>5?'…':''):'';
       return `<label class="batchItem">${check}<b>${esc(e.label)} · ${esc(e.field)}${loc}${e.count>1?' × '+e.count:''}</b><code>${e.highlight||esc(e.before||'∅')}</code><code class="batchNew">${esc(e.after||'∅')}</code>${e.error?'<em>'+esc(e.error)+'</em>':''}</label>`;
     }).join('')||'<p>Enter text to find or adjust your search.</p>';
     if(!form)for(const mark of rows.querySelectorAll('code mark:first-of-type')){
       const box=mark.parentElement;
       box.scrollTop+=mark.getBoundingClientRect().top-box.getBoundingClientRect().top-38;
       box.nextElementSibling.scrollTop=box.scrollTop;
     }
     status();

   }catch(e){edits=[];rows.innerHTML=form?currentInputs():'';count.textContent='Review your edits';message.textContent=e.message}
 }
 $('#batchPanel').oninput=e=>{
   const i=e.target.dataset.batchIndex;
   if(i!==undefined){edits[Number(i)].selected=e.target.checked;status();return}
   if(e.target.id!=='batchLoad')render(e.target.id==='batchReplace');
 };
 if(form){
   const file=$('#macroFile');
   $('#openMacro').onclick=()=>file.click();
   file.onchange=async()=>{
     const chosen=file.files[0];if(!chosen)return;
     file.value='';
     try{
       const text=await chosen.text();
       if(script.value.trim()&&!confirm('Replace the current script with the opened macro? Your form stays unchanged until Apply.'))return;
       script.value=text;render();
     }catch(e){message.textContent=e.message}
   };
   $('#saveMacro').onclick=()=>saveFormMacro(inputs,edits);
 }
 if(form)$('#batchLoad').onchange=e=>{
   const k=e.target.value;if(!k)return;
   e.target.value='';
   const planned=inputs.concat(edits.filter(e=>e.create).map(e=>e.n));
   const block=[macroNames[k],...planned.map(n=>macroLine(macroCurrent(n,k)))].join('\n');
   script.value=(script.value.trim()?script.value.trimEnd()+'\n\n':'')+block;
   script.focus();script.scrollTop=script.scrollHeight;render();
 };
 else $('#batchToggle').onclick=()=>{
   const on=!selectedEdits().length;
   rows.querySelectorAll('input:not(:disabled)').forEach(el=>{el.checked=on;edits[+el.dataset.batchIndex].selected=on});
   status();
 };
 apply.onclick=()=>{
   try{
     const changes=selectedEdits();
     if(!changes.length)return;
     commitBulk(changes,!form);
     if(form)return;
     const hits=changes.reduce((total,e)=>total+e.count,0);
     // Rebuild the search index from the committed values, keeping scope and options.
     deep=null;
     $('#batchFind').value=$('#batchReplace').value='';
     render();
     message.textContent='Replaced '+hits+(hits===1?' match':' matches')+'. Undo available.';
     $('#batchFind').focus?.();
   }catch(e){message.textContent=e.message}
 };
 render();(form?script:$('#batchFind')).focus?.();
}


// Reference lookup is on demand, never part of canvas layout.
function edgeParts(g,e,controller){
 const a=find(g,e.a),b=find(g,e.b);
 const label=n=>n.label||n.p.name||n.p.file||types[n.t][0];
 const from=controller?socketLabel(a,outName(e)):'out';
 const to=controller?socketLabel(b,e.port):e.port;
 return [label(a)+' · ',from,'  →  '+label(b)+' · ',to];
}
function edgeCaption(g,e,controller){
 return edgeParts(g,e,controller).join('');
}
function refGraph(r){return r.scope?(r.parent.methods?.find(m=>r.scope===r.parent.id+':'+m.id)?.child||r.parent.child):project}
function refLabel(r){
 const n=r.node,p=n.p,m=r.parent?.methods?.find(m=>r.scope===r.parent.id+':'+m.id);
 const parent=r.parent;
 return (parent?(parent.label||parent.p.file||parent.p.name||types[parent.t][0])+(m?' / '+m.name+'()':'')+' › ':'')+
 (n.label||p.name||p.file||p.path||types[n.t][0])+' · '+types[n.t][0];
}
const refEscape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function refVariables(g,n){
 const vars={};
 if(['assign','setExpression'].includes(n.t))vars.variable=n.p.variable;
 if(isCallback(n))vars.hookVariable=n.p.hookVariable;
 if(dataSpec(n)&&g.nodes.some(x=>x.t==='start')){
   if(calls.includes(n.t)&&n.p.result)vars.result=n.p.result;
   for(const f of nameFields(g,n)){
     try{vars['var:'+f.key]=namedVariable(f.shared?g:n,f.key,f.fallback)}catch{}
   }
 }
 return Object.fromEntries(Object.entries(vars).filter(([,v])=>v).map(([k,v])=>[k,v.trim().replace(/^\$/,'')]));
}
function refSnapshot(g,n){
 return {p:{...n.p},vars:refVariables(g,n)};
}
function refSymbols(g,n,old,lookup=false){
 const list=[],p=n.p;
 const add=(kind,from,to,table='')=>{
   if(!from||(!lookup&&(!to||from===to)))return;
   if(['variable','column'].includes(kind)&&(!ident(from)||!ident(to)))return;
   list.push({kind,from,to,table});
 };
 if(n.t==='route'){
   if(lookup||/^\/[\w-]+(?:\/(?:[\w-]+|\{[a-zA-Z_]\w*\}))*$/.test(p.path))add('route',old.p.path,p.path);
   add('route name',old.p.routeName||defaultRouteName(project,n),p.routeName||defaultRouteName(project,n));
 }
 if(n.t==='createTable'){
   const names=x=>columnLines({p:x}).map(l=>l.split(/\s+/)[0].replace(/`/g,''));
   const a=names(old.p),b=names(p);
   if(lookup)a.forEach(x=>add('column',x,x,p.table));
   else if(a.length===b.length)a.forEach((x,i)=>{if(!b.includes(x)&&!a.includes(b[i]))add('column',x,b[i],p.table)});
 }
 if(n.t==='addColumn')add('column',old.p.column,p.column,p.table);
 if(n.t==='renameColumn')add('column',old.p.newName||p.column,p.newName,p.table);
 if(n.t==='loop')for(const key of p.repeat==='Array'?['item','index','key']:['index']){
   if(ident(old.p[key])&&ident(p[key]))add('loop variable',old.p[key],p[key]);
 }
 if(n.t==='value')add('page key',old.p.key,p.key);
 const vars=refVariables(g,n);
 for(const [k,before] of Object.entries(old.vars))add('variable',before,vars[k]);
 return list;
}
// Match a whole application path. Keep parameter values and query strings intact.
function refUrl(raw,from,to,lookup){
 const parts=raw.match(/^(\s*(?:\{\{\s*const:\s*ROOT\s*\}\}|<\?=\s*ROOT\s*\?>)?)(\/?)([^?#]*?)(\/?)([?#].*)?(\s*)$/i);
 if(!parts||parts[3].startsWith('/'))return;
 const old=from.slice(1).split('/'),next=to.slice(1).split('/'),actual=parts[3].split('/');
 if(actual.length!==old.length)return;
 const params=[];
 for(let i=0;i<old.length;i++){
   if(/^\{\w+\}$/.test(old[i])){if(!actual[i])return;params.push(actual[i])}
   else if(old[i]!==actual[i])return;
 }
 if(params.length!==next.filter(s=>/^\{\w+\}$/.test(s)).length)return;
 const value=parts[1]+parts[2]+next.map(s=>/^\{\w+\}$/.test(s)?params.shift():s).join('/')+parts[4]+(parts[5]||'')+parts[6];
 return lookup?raw:value;
}
function referenceRows(source,symbols,lookup=false){
 const {byNode}=debugCards(project),src=byNode.get(source),rows=[],seen=new Set();
 if(!src)return [];
 const graph=refGraph(src),local=source.child||graph;
 // Only follow the HTML inside this loop. An inner alias shadows its outer name.
 const loopScopes=new Map();
 for(const sym of symbols.filter(s=>s.kind==='loop variable')){
   const ids=new Set(),pending=[source.id];loopScopes.set(sym.from,ids);
   while(pending.length){
     const target=pending.pop();
     for(const e of graph.edges){
       if(e.b!==target||ids.has(e.a))continue;
       ids.add(e.a);const child=find(graph,e.a);
       if(child.t==='loop'&&(child.p.repeat==='Array'?[child.p.item,child.p.key,child.p.index]:[child.p.index]).includes(sym.from))continue;
       pending.push(e.a);
     }
   }
 }
 function push(r,why,key='',after=null,safe=true){
   const id=r.id+'|'+(key||why);if(seen.has(id))return;
   seen.add(id);rows.push({r,why,key,before:key?r.node.p[key]:'',after,safe});
 }
 if(lookup){
   for(const e of graph.edges){
     if(e.a!==source.id&&e.b!==source.id)continue;
     const other=find(graph,e.a===source.id?e.b:e.a);
     if(other)push(byNode.get(other),edgeCaption(graph,e,graph.nodes.some(n=>n.t==='start')&&!!dataSpec(other)&&!!dataSpec(source)));
   }
 }
 for(const [n,r] of byNode){
   if(n===source)continue;
   const p=n.p,g=refGraph(r);
   if(lookup){
     for(const k of ['modelId','classId','functionId','viewId','assetId','sharedId','template','pagination','formId']){
       if(!p[k])continue;
       if(p[k]===source.id||k==='formId'&&(p[k]===src.scope+':'+source.id||p[k].startsWith(source.id+':')))
         push(r,k+(p.methodId?' · '+(source.methods?.find(m=>m.id===p.methodId)?.name||'method'):''));
     }
     if(source.t==='look'&&p.look===source.p.folder)push(r,'Look · '+p.look);
     if(source.p.table&&[p.table,p.refTable].includes(source.p.table))push(r,'Table · '+source.p.table);
     if(source.p.hook&&p.hook===source.p.hook)push(r,'Hook · '+p.hook);
   }
   const fields=new Map();
   for(const {kind,from,to,table} of symbols){
     if(kind==='variable'&&local!==g)continue;
     const why=kind+' · '+from;
     function edit(k,change,safe=true){
       if(typeof p[k]!=='string'||!p[k])return;
       const prev=fields.get(k),v=prev?.after??p[k],next=change(v);
       if(next==null||!lookup&&next===v)return;
       fields.set(k,{after:next,safe:safe&&(prev?.safe??true),why});
     }
     function replace(k,re,s,safe=true){edit(k,v=>re.test(v)?v.replace(re,s):null,safe)}
     const x=refEscape(from);
     if(kind==='variable'){
       const path=new RegExp('^(\\$?)'+x+'(?=\\.|$)');
       if(n.t==='variableRef'&&p.kind==='variable')replace('symbol',path,'$1'+to);
       if(['emptyCheck','issetCheck','unset'].includes(n.t))replace('variable',path,'$1'+to);
       if(n.t==='redirect')replace('url',new RegExp('^\\$'+x+'$'),'$'+to);
       for(const k of ['expression','args','parameters','fallback','mapExpression','rules','code','total','limit','offset','payload','watchExpression']){
         if(k==='code'&&n.t!=='php')continue;
         replace(k,new RegExp('\\$'+x+'(?!\\w)','g'),()=>'$'+to,false);
       }
     }else if(kind==='column'){
       if(n.t==='model'&&p.table===table)for(const key of writeLists)
         replace(key,new RegExp('(^|,)(\\s*)'+x+'(?=\\s*(?:,|$))','g'),'$1$2'+to);
       if(n.t==='input'&&p.name===from){
         edit('name',()=>to,false);
         for(const k of ['errorKey','defaultValue'])replace(k,new RegExp('(^|\\.)'+x+'$'),'$1'+to,false);
       }
       if(n.t==='filterKeys')replace('keyList',new RegExp('(^|,)(\\s*)'+x+'(?=\\s*(?:,|$))','g'),'$1$2'+to,false);
       if(n.t==='requestInput'||uploadNode(n))edit(n.t==='requestInput'?'key':'field',v=>v===from?to:null,false);
     }else if(kind==='route'){
       const safe=!from.includes('{')&&!nodes(project,'route').some(a=>a!==source&&a.p.path===from);
       if(n.t==='string'&&g.edges.some(e=>e.a===n.id&&e.port==='url'&&find(g,e.b)?.t==='redirect'))
         edit('text',v=>refUrl(v,from,to,lookup),false);
       if(n.t==='redirect'||n.t==='form')edit(n.t==='redirect'?'url':'action',v=>refUrl(v,from,to,lookup),safe);
       if(['html','sharedHtml','custom','htmlString'].includes(n.t))edit('code',v=>{
         let hit=false;
         const code=v.replace(/(\b(?:href|action|formaction)\s*=\s*)(["'])(.*?)\2/gi,(all,a,q,url)=>{
           const dest=refUrl(url,from,to,lookup);if(dest==null)return all;
           hit=true;return a+q+dest+q;
         });
         return hit?code:null;
       },safe);
     }else if(kind==='route name'){
       for(const k of ['url','args','expression','code'])replace(k,new RegExp('(^|["\\x27])'+x+'(?=$|["\\x27])','g'),'$1'+to,false);
     }else if(kind==='loop variable'){
       if(g!==graph||!loopScopes.get(from).has(n.id))continue;
       if(['variable','loop'].includes(n.t))replace(n.t==='loop'?'array':'key',new RegExp('^(\\$?)'+x+'(?=\\.|$)'),'$1'+to);
       if(['html','custom'].includes(n.t)){
         replace('code',new RegExp('(@var:|\\{\\{\\s*(?:image:\\s*)?)'+x+'(?=\\.|@|\\s*\\}\\})','g'),'$1'+to,!p.code.includes('@foreach'));
         replace('code',new RegExp('\\$'+x+'(?!\\w)','g'),()=>'$'+to,false);
       }
     }else if(kind==='page key'){
       if(['pageGet','variable','loop','viewPager','input'].includes(n.t))
         for(const k of n.t==='loop'?['array']:['key','defaultValue','errorKey'])replace(k,new RegExp('^'+x+'(?=\\.|$)'),to,false);
       if(['html','sharedHtml','custom'].includes(n.t))replace('code',new RegExp('(@var:|\\{\\{\\s*(?:image:\\s*)?)'+x+'(?=\\.|@|\\s*\\}\\})','g'),'$1'+to,false);
     }
   }
   for(const [key,f] of fields)push(r,f.why+' · '+key,key,f.after,f.safe);
 }
 return rows;
}

function findUsages(n){
 const g=graphNow(),rows=referenceRows(n,refSymbols(g,n,refSnapshot(g,n),true),true);
 modal('Find Usages',`<p>${esc(nodeTitle(n))} · ${rows.length} matches</p>
 <input type="search" id="usageFilter" placeholder="Filter by graph, node or field" aria-label="Filter usages">
 <div id="usageList" class="refList">${rows.map(({r,why},i)=>`<button type="button" data-jump="${i}"><strong>${esc(refLabel(r))}</strong><span>${esc(why)}</span></button>`).join('')}</div>
 <p>${rows.length?'Select a match to jump to the node.':'No matches found.'} Includes direct wires, saved selections and matching names. Dynamic PHP references may require manual inspection.</p>`);
 $('#usageList').onclick=e=>{
   const b=e.target.closest('[data-jump]');if(b)focusDebug([rows[b.dataset.jump].r.id]);
 };
 $('#usageFilter').oninput=e=>{
   for(const item of $$('#usageList button'))item.hidden=!item.textContent.toLowerCase().includes(e.target.value.toLowerCase().trim());
 };
}
function applyRefRows(rows){
 const restore=[];
 try{
   for(const {r,key,before,after} of rows){
     const n=r.node;
     if(n.p[key]!==before)throw Error('Reference changed. Reopen the project edit.');
     restore.push(()=>n.p[key]=before);n.p[key]=after;
     if(key==='code'&&['html','custom'].includes(n.t)){
       const old=[...before.matchAll(slotRE)],slots=[...after.matchAll(slotRE)];
       for(const edge of refGraph(r).edges.filter(e=>e.b===n.id)){
         const i=old.findIndex(m=>m[1]+':'+m[2]===edge.port);
         if(i<0||!slots[i])continue;
         const name=edge.port;restore.push(()=>edge.port=name);edge.port=slots[i][1]+':'+slots[i][2];
       }
     }
   }
   validate(clone(project));
 }catch(error){restore.reverse().forEach(fn=>fn());throw error}
}
function refExcerpt(value,other){
 let pos=0;while(pos<value.length&&value[pos]===other[pos])pos++;
 const start=Math.max(0,pos-80),end=pos+150;
 return (start?'…':'')+value.slice(start,end)+(end<value.length?'…':'');
}
function reviewReferences(g,n,before){
 if(!before)return;
 const symbols=refSymbols(g,n,before);
 if(!symbols.length||symbols.some(x=>x.kind==='variable')&&variableIssue(g,n))return;
 const rows=referenceRows(n,symbols);
 if(!rows.length)return;
 const changes=symbols.map(s=>s.from+' → '+s.to).join(', ');
 modal('Update references?',`<h3>${esc(changes)}</h3>
 <p>The original edit is saved. Review possible matches before checking them. The IDE keeps wired variables linked automatically.</p>
 <div class="row"><button id="refAll">Select all</button><button id="refNone">Clear</button></div>
 <div id="refList" class="refList">${rows.map(({r,why,before,after,safe},i)=>`<label><input type="checkbox" value="${i}" ${safe?'checked':''}><span><strong>${esc(refLabel(r))}</strong><small>${safe?'':'Review · '}${esc(why)}</small><del>${esc(refExcerpt(before,after))}</del><ins>${esc(refExcerpt(after,before))}</ins></span></label>`).join('')}</div>
 <p id="refIssue" role="alert"></p><div class="row"><button id="refApply">Update selected</button><button id="refSkip">Keep original edit only</button></div>`);
 const boxes=()=>$$('#refList input');
 $('#refAll').onclick=()=>boxes().forEach(b=>b.checked=true);
 $('#refNone').onclick=()=>boxes().forEach(b=>b.checked=false);
 $('#refSkip').onclick=()=>$('dialog').close();
 $('#refApply').onclick=()=>{
   const chosen=boxes().filter(b=>b.checked).map(b=>rows[b.value]);
   try{applyRefRows(chosen)}catch(err){$('#refIssue').textContent=err.message;return}
   $('dialog').close();draw();toast('Updated '+chosen.length+' reference(s) · Undo available');
 };
}
const pendingRefs=new WeakMap();
function trackRefEdit(g,n,field){
 const k=field.dataset.key;
 if(n&&(field.dataset.varKey||['path','routeName','variable','result','hookVariable','columns','column','newName','key','item','index'].includes(k))&&!pendingRefs.has(field)){
   pendingRefs.set(field,{g,n,before:refSnapshot(g,n)});
 }
}
function finishRefEdit(field){
 const edit=pendingRefs.get(field);if(!edit)return;
 pendingRefs.delete(field);reviewReferences(edit.g,edit.n,edit.before);
}
let wireTip;
function hideWireTip(){if(wireTip)wireTip.hidden=true}
function hoverWire(event){
 const el=event.target.closest('[data-edge]');
 if(!el||event.buttons)return hideWireTip();
 const g=graphNow(),e=g.edges[el.dataset.edge];if(!e)return hideWireTip();
 if(!wireTip){
   wireTip=document.createElement('div');wireTip.id='wireTip';document.body.appendChild(wireTip);
 }
 const label=edgeCaption(g,e,mode()==='controller');
 if(wireTip.textContent!==label){
   if(wireTip.replaceChildren){
     const parts=edgeParts(g,e,mode()==='controller');
     wireTip.replaceChildren(...parts.map((part,i)=>{
       if(i%2===0)return part;
       const port=document.createElement('strong');port.textContent=part;return port;
     }));
   }else wireTip.textContent=label;
 }
 wireTip.hidden=false;
 wireTip.style.left=Math.max(6,Math.min(event.clientX+14,innerWidth-wireTip.offsetWidth-8))+'px';
 wireTip.style.top=(event.clientY>wireTip.offsetHeight+20?event.clientY-wireTip.offsetHeight-12:event.clientY+14)+'px';
}

// A portable recipe keeps node IDs local to its bundle until insertion.
function recipePack(items){
 return {format:'thunder-recipes-1',recipes:items};
}
function readRecipePack(text){
 const pack=JSON.parse(text);
 if(pack?.format!=='thunder-recipes-1'||!Array.isArray(pack.recipes)||!pack.recipes.length)throw Error('Choose a Thunder recipes JSON file.');
 const used=new Set(recipes.map(x=>x.name.toLowerCase()));
 return pack.recipes.map((r,i)=>{
   const fail=()=>{throw Error('Invalid recipe at position '+(i+1)+'. No recipes were imported.')};
   if(!r||typeof r.mode!=='string'||typeof r.node?.t!=='string'||typeof r.name!=='string'||!r.name.trim()||!Object.hasOwn(modes,r.mode)||!r.node||!modes[r.mode].includes(r.node.t))fail();
   const bundle=r.bundle||{nodes:[{...r.node,id:uid(),x:48,y:48,p:{...types[r.node.t][3],...r.node.p}}],edges:[]};
   if(!Array.isArray(bundle.nodes)||!bundle.nodes.length||!Array.isArray(bundle.edges)||!bundle.nodes.some(n=>n.t===r.node.t))fail();
   const ids=new Set(bundle.nodes.map(n=>n.id));
   if(bundle.nodes.some(n=>!modes[r.mode].includes(n.t)||fixed(n))||bundle.edges.some(e=>!ids.has(e.a)||!ids.has(e.b)||typeof e.port!=='string'||(e.out!==undefined&&typeof e.out!=='string')))fail();
   const probe={format:'thunder-studio-1',nodes:[...bundle.nodes],edges:[]};
   make(probe,r.mode==='main'?'plugin':r.mode==='view'?'output':'start',0,0);
   // Parameter and template ports can depend on definitions in the destination.
   // Validate those wires against the target project when inserting the recipe.
   probe.edges=bundle.edges.filter(e=>{
     const dest=find(probe,e.b);
     return !(dest.t==='importHtml'||calls.includes(dest.t)&&e.port.startsWith('arg_'));
   });
   validate(probe,r.mode,r.mode==='main'?probe:project);
   let name=r.name.trim(),j=2;
   while(used.has(name.toLowerCase()))name=r.name.trim()+' ('+(j++)+')';
   used.add(name.toLowerCase());
   return {name,mode:r.mode,node:{t:r.node.t},bundle:{nodes:bundle.nodes,edges:bundle.edges}};
 });
}
function storeRecipes(next){
 localStorage.setItem(key+'recipes',JSON.stringify(next));
 recipes=next;library();
}
function recipeNotice(message){
 if(!pickerState)return toast(message);
 const notice=$('#pickerToast');notice.textContent=message;notice.classList.add('visible');
 clearTimeout(pickerState.toastTimer);pickerState.toastTimer=setTimeout(()=>notice.classList.remove('visible'),3200);
}
function recipeAction(a){
 const r=recipes[Number(a.split('-')[1])];
 if(a==='recipeImport'){
   const file=$('#recipeFile');
   file.onchange=async()=>{
     const f=file.files[0];if(!f)return;
     try{
       const list=readRecipePack(await f.text());
       $('#search').value='';storeRecipes(recipes.concat(list));
       recipeNotice('Imported '+list.length+' · Open the matching graph mode to use each recipe.');
     }catch(e){recipeNotice('Import failed · '+e.message)}
     file.value='';
   };
   file.click();return;
 }
 if(a.startsWith('recipeDelete-')){
   if(r&&confirm('Delete “'+r.name+'” from My recipes? Nodes already on the canvas will stay.')){
     storeRecipes(recipes.filter(x=>x!==r));recipeNotice('Recipe deleted');
   }
   return;
 }
 const list=a==='recipeExportAll'?recipes:[r];
 if(!list.length||!list[0])return recipeNotice('No saved recipes to export.');
 const name=r?r.name.replace(/[^\w-]+/g,'-').slice(0,90):'All';
 download(name+'.thunder-recipes.json',json(recipePack(list)));
}
function recipeTools(){
 return `<div class="recipeTools">${btn('recipeImport','open','Import recipe JSON','Import')}${btn('recipeExportAll','down','Export all graph modes','Export all ('+recipes.length+')')}<input id="recipeFile" type="file" accept=".json,application/json" hidden><small>Showing ${esc(labels[mode()])} recipes. Export all includes every mode.</small></div>`;
}
function recipeButtons(i){
 return `<div class="recipeButtons">${btn('recipeExport-'+i,'down','Export this recipe','Export')}${btn('recipeDelete-'+i,'trash','Delete this recipe','Delete')}</div>`;
}

const extraCombos={
 main:[
  ['Static page','route',add=>{const r=add('route',0,0,{path:'/about'}),v=add('view',0,228,{file:'about',look:defaultLook(project)});link(v.child,make(v.child,'heading',192,144,{text:'About'}),root(v.child),'content');return [[r,v]]}],
  ['Look with reusable shell','look',add=>[[add('look',0,0,{folder:'layout'}),add('sharedHtml',0,260)]]]
 ],
 controller:[
  ['POST → trim fields','requestInput',add=>[[add('requestInput',0,0,{key:'',source:'post'}),add('arrayMap',0,220),'array','result']]],
  ['Stop on non-POST','requestMethod',add=>{
    const a=add('requestMethod',0,0,{method:'posted',args:''}),b=add('ifElse',0,240);
    return [[a,b,'condition','result'],[b,add('returnValue',336,484,{expression:''}),'in','false']];
  }],
  ['CSRF guard','csrfVerify',add=>[[add('csrfVerify',0,0),add('returnValue',336,252,{expression:''}),'in','fail']]],
  ['Load JSON file','readFile',add=>[[add('readFile',0,0,{path:'data.json'}),add('jsonDecode',0,264),'json','result']]]
 ],
 view:[
  ['Photo upload form','input',add=>{
    const photo=add('imagePreview',0,216);
    return [[add('input',0,0,{name:'image',label:'Profile photo',type:'file',errorKey:'errors.image'}),photo,'content'],[photo,add('form',0,432,{method:'POST',enctype:'multipart/form-data',button:'Upload'}),'content']];
  }],
  ['Confirm delete','form',add=>[[add('form',0,0,{method:'POST',button:'Delete'}),add('confirmDialog',0,216,{message:'Delete this record permanently?'}),'content']]],
  ['Loop with list items','loop',add=>{
    const loop=add('loop',0,216,{repeat:'Array',array:'users',item:'user'});
    return [[add('html',0,0,{code:'<li>{{ user.name }}</li>',css:'',js:''}),loop,'content'],[loop,add('html',0,432,{code:'<ul>@include:rows@</ul>',css:'',js:''}),'include:rows']];
  }]
 ]
};
function comboBundle(build){
 const g=graph();
 for(const args of build((t,x,y,p)=>make(g,t,x+48,y+48,p)))link(g,...args);
 return {bundle:g};
}

// Flow Macro builds a draft in memory. No project changes until Add.
function flowMacroButton(){
 return mode()==='controller'?'<div class="flowLaunch">'+btn('flowMacro','braces','Sketch controller nodes from text','Flow Macro')+'<p>One line per node. Preview before adding.</p></div>':'';
}
const flowExample=`Get ID from URL | URL value | Origin: route | Key: id
Get existing record | model | Model: Post | Method: findById
Is record empty? | if
Save a message | set page | Key: notice | Value: Record not found
Return if no record | return | Expression:
Delete customer | model | Model: Post | Method: deleteById
Delete any images | delete file | Folder: uploads/
Redirect to customers list | redirect | Destination path or PHP variable: customers`;
const flowWords=s=>String(s).replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const flowKey=s=>flowWords(s).replaceAll(' ','');
const nodeAliases={
 requestInput:['post','get','$_POST','$_GET','form data','http input'],
 requestMethod:['post method','get method','http request'],
 requestService:['post service','get service','http request'],
 ajax:['post ajax','get ajax','xhr'],inputBody:['raw post','php://input','request body'],
 urlValue:['get parameter','query string','route parameter'],
 sessionGet:['auth','auth get','login session'],sessionSet:['auth set','login session'],
 sessionService:['auth service','login session'],sessionMethod:['auth method','login session'],
 permission:['auth permission','user_can'],role:['auth role','contains_role'],
 uploadImage:['photo upload','picture upload','webp','jpeg','gif','png'],
 uploadFile:['file attachment'],hasFiles:['$_FILES','has upload'],message:['flash message'],
 databaseService:['sql database'],databaseMethod:['sql query'],pager:['pagination']
};
const flowAlias={forEach:['foreach','loop'],whileLoop:['while loop'],forLoop:['for','repeat'],collectResults:['collect'],modelCall:['model','call model'],classCall:['class','call class'],invoke:['function'],ifElse:['if','branch'],value:['set page'],pageGet:['get page'],php:['php'],variableRef:['variable'],setExpression:['set variable'],returnValue:['return']};
function flowTypes(q){
 const query=flowWords(q),words=query.split(' ');
 if(!query)return [];
 return modes.controller.filter(t=>t!=='folder').map(t=>{
   const score=Math.min(...[types[t][0],...(flowAlias[t]||[]),...(nodeAliases[t]||[]),t].map(label=>{
     const s=flowWords(label);
     if(s===query||flowKey(s)===flowKey(query))return 0;
     if(s.startsWith(query))return 1;
     if(words.every(w=>s.split(' ').some(v=>v.startsWith(w))))return 2;
     return words.every(w=>s.includes(w))?3:99;
   }));
   return {t,score:flowWords(types[t][0])===query?-1:score};
 }).filter(x=>x.score<99).sort((a,b)=>a.score-b.score||types[a.t][0].localeCompare(types[b.t][0])).map(x=>x.t);
}
function flowCells(line){
 return line.split(/(?<![\\|])\|(?!\|)/).map(v=>v.trim());
}
function flowField(n,k){
 const alias={modelId:'Model',methodId:'Method',classId:'Class',functionId:'Function',instanceMode:n.t==='modelCall'?'Model instance':'Class instance',formId:'Form',viewId:'View',formats:'Accepted formats'};
 if(alias[k])return alias[k];
 const markup=propertyMarkup(n,k,n.p[k]);
 const label=markup.match(/<label[^>]*>(?:<input[^>]*type="checkbox"[^>]*>)?([^<]+)/)?.[1]?.trim();
 return label||bulkTitle(k);
}
function flowOptions(n,k){
 if(uploadNode(n)&&uploadChoices[k])return uploadChoices[k];
 if(k==='mapMode')return [['trim','Trim text'],['lower','Lowercase'],['upper','Uppercase'],['integer','To integer'],['custom','Custom PHP expression']];
 if(k==='instanceMode')return [['shared','Shared · reuse in this graph'],['fresh','Fresh · new for this call']];
 if(['true','false'].includes(types[n.t][3][k]))return [['true','Yes'],['false','No']];
 const opts=bulkChoices(n,k,null);
 return opts?.map(x=>Array.isArray(x)?x:[x,x]);
}
function flowLine(raw,index){
 const [label,query,...props]=flowCells(raw),matches=flowTypes(query||'');
 const row={label,query,index,matches,warnings:[],summary:[],names:[]};
 if(!label||!query||!matches.length){
   row.error=!label||!query?'Enter a name and a type separated by |.':'No type match. Choose a node below.';
   return row;
 }
 const t=matches[0],n=row.node=make(graph(),t,0,0);n.label=label;
 if(t==='requestInput'&&/^([$_]*get)$/i.test(query))n.p.source='get';
 const keys=new Map(),labels={},pending=new Map();
 for(const k of Object.keys(n.p)){
   const title=flowField(n,k);labels[k]=title;row.names.push(title);
   for(const alias of [k,title,title.split(' · ')[0],title.split(' (')[0]])keys.set(flowKey(alias),k);
 }
 if(t==='modelCall'||t==='classCall')keys.set('instance','instanceMode');
 if(t==='redirect')keys.set('path','url');
 if(t==='classCall')keys.set('classdefinition','classId');
 if(t==='invoke')keys.set('functiondefinition','functionId');
 if(t==='html'||t==='htmlString')keys.set('html','code');
 for(const f of nameFields(graphNow(),n)){
   if(f.shared)continue;
   const key='var:'+f.key;
   if(!keys.has(flowKey(f.label))){keys.set(flowKey(f.label),key);labels[key]=f.label;row.names.push(f.label)}
 }
 for(const prop of props.filter(Boolean)){
   const colon=prop.indexOf(':'),name=prop.slice(0,colon).trim(),k=keys.get(flowKey(name));
   if(colon<1||!k){row.warnings.push('Skipped '+(colon<1?prop:name));continue}
   pending.set(k,prop.slice(colon+1).trim().replace(/\\\|/g,'|'));
 }
 // Resolve owners first, even when Method is written before Model.
 for(const [k,value] of [...pending].sort(([a],[b])=>Number(a==='methodId')-Number(b==='methodId'))){
   try{
     if(k.startsWith('var:')){
       if(value)(n.variables??={})[k.slice(4)]=phpVariable(value).slice(1);
     }else{
       let v=value;
       const opts=flowOptions(n,k);
       if(opts){
         const q=value.replace(/\(\)$/,'').trim().toLowerCase();
         const hit=opts.filter(([id,title])=>[id,title,title.split(' · ')[0]].some(x=>String(x).trim().toLowerCase()===q));
         if(hit.length!==1)throw Error(hit.length?'ambiguous choice':'no matching choice');
         v=hit[0][0];
       }
       if(k==='count'&&dataSpec(n)?.min!=null&&(!/^\d+$/.test(v)||+v<dataSpec(n).min||+v>64))throw Error('invalid input count');
       if(k==='formats'&&uploadNode(n)){
         const formats=v.toLowerCase().split(/[,\s]+/).filter(Boolean);
         if(formats.some(x=>!(t==='uploadImage'?uploadImages:Object.keys(uploadFormats)).includes(x)))throw Error('unknown format');
         v=formats.join(' ');
       }
       n.p[k]=v;
     }
     row.summary.push(labels[k]+' = '+(value||'empty'));
   }catch(err){row.warnings.push(labels[k]+' “'+value+'” · '+err.message)}
 }
 return row;
}
function sketchRows(text){
 return text.split(/\r?\n/).flatMap((s,i)=>s.trim()?[flowLine(s,i)]:[]);
}
// Measure wrapped sockets together, before changing the graph or undo history.
function sketchHeights(g,items){
 const sizes=new Map($$('#canvas [data-node]').map(el=>[el.dataset.node,el.offsetHeight]));
 if(!document.createElement)return sizes;
 const probe=document.createElement('div');
 probe.style.cssText='position:absolute;visibility:hidden;pointer-events:none;inset:0;overflow:hidden';
 const hints=executionHints({...g,nodes:g.nodes.concat(items)});
 probe.innerHTML=items.map(n=>canvasCard(n,g,hints)).join('');
 $('#canvas').appendChild(probe);
 try{for(const el of probe.children)sizes.set(el.dataset.node,el.offsetHeight)}
 finally{probe.remove()}
 return sizes;
}
function sketchSpacing(measured,previous){
 // Keep one quarter of the old whitespace, rounded to the nearest grid line.
 const gap=Math.max(24,(previous-measured)/4);
 return Math.max(snap(measured+gap),Math.ceil((measured+13)/24)*24);
}
function addFlowSketch(rows,point){
 const g=graphNow();
 if(mode()!=='controller'||!rows.length||rows.some(r=>!r.node))throw Error('Resolve incomplete lines first.');
 if(g.nodes.length+rows.length>1000)throw Error('This graph would exceed 1,000 nodes.');
 const view=$('#viewport'),items=rows.map(r=>clone(r.node));
 const x=snap(point?.x??(view.scrollLeft+70)/zoom),top=snap(point?.y??(view.scrollTop+60)/zoom);
 const sizes=sketchHeights(g,items);
 const height=n=>{
   const rows=Math.ceil((controllerInputs(n,project).length+outputs(n).length)/3);
   return sketchSpacing(sizes.get(n.id)||96+32*rows,snap(210+48*rows));
 };
 const taken=visibleList(g).filter(n=>Math.abs(n.x-x)<288).map(n=>({top:n.y,bottom:n.y+height(n)})).sort((a,b)=>a.top-b.top);
 let y=top;
 for(const n of items){
   const size=height(n);
   for(const box of taken)if(y<box.bottom&&y+size>box.top)y=box.bottom;
   if(x>=100000||y>=100000)throw Error('Choose another position or add fewer lines.');
   n.x=x;n.y=y;y+=size;
 }
 validate(clone({...g,nodes:g.nodes.concat(items)}),'controller',project);
 remember(true);g.nodes.push(...items);wire=null;selectNodes(items);maximized=false;
 $('dialog').close();draw();view.scrollTo(Math.max(0,x*zoom-60),Math.max(0,items[0].y*zoom-60));popCards(items);
 toast('Added '+items.length+' unwired nodes · Undo available');
}

let flowDraft='';
function flowPreviewRow(r,i){
 const n=r.node,all=modes.controller.filter(t=>t!=='folder'&&!r.matches.includes(t)).sort((a,b)=>types[a][0].localeCompare(types[b][0]));
 const options=list=>list.map(t=>`<option value="${t}">${esc(types[t][0])}</option>`).join('');
 const fields=n&&calls.includes(n.t)?['modelId','classId','functionId','methodId'].filter(k=>k in n.p).map(k=>{
   const opts=flowOptions(n,k);
   return `<label>${esc(flowField(n,k))}<select data-field="${k}" ${opts.length?'':'disabled'}><option value="">${opts.length?'Choose…':'None available'}</option>${opts.map(([id,name])=>`<option value="${esc(id)}" ${n.p[k]===id?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`;
 }).join(''):'';
 return `<section data-row="${i}" style="--nodeColor:${n?types[n.t][2]:'#ea8095'}">
 <div class="fmTop"><button data-line="${r.index}" title="Edit this line">${r.index+1}</button><b>${esc(r.label||'Missing name')}</b>
 <select aria-label="Node type for line ${r.index+1}" data-field="type">${r.matches.length?options(r.matches):'<option value="">Choose a node…</option>'}<optgroup label="Other controller nodes">${options(all)}</optgroup></select></div>
 ${r.matches.length>1?`<small>${r.matches.length} matches · first selected</small>`:''}
 ${fields?'<div class="fmFields">'+fields+'</div>':''}
 ${r.summary.length?'<div class="fmTags">'+r.summary.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>':''}
 ${r.error?'<p class="fmError">'+esc(r.error)+'</p>':''}
 ${r.warnings.map(w=>'<p class="fmWarn">'+esc(w)+'</p>').join('')}
 ${r.names.length?'<details><summary>Available properties</summary><div>'+esc(r.names.join(' · '))+'</div></details>':''}
 </section>`;
}
function changeFlowLine(line,row,k,id){
 const parts=flowCells(line);
 if(k==='type')parts[1]=types[id][0];
 else{
   const label=flowField(row.node,k),opt=flowOptions(row.node,k).find(x=>x[0]===id);
   for(let i=parts.length-1;i>=2;i--){
     const prop=flowKey(parts[i].split(':')[0]);
     if([flowKey(k),flowKey(label),flowKey(k.replace(/Id$/,''))].includes(prop))parts.splice(i,1);
   }
   if(opt)parts.push(label+': '+opt[1].replaceAll('|','\\|'));
 }
 return parts.join(' | ');
}
function openFlowMacro(point){
 if(mode()!=='controller')return;
 modal('Flow Macro',`<div id="flowMacro">
 <div class="fmGrid"><div class="fmSource"><div class="fmHeading"><b>Script</b><span><button id="fmExample">Example</button><button id="fmLoad">Open</button><button id="fmSave">Save TXT</button></span></div>
 <input id="fmFile" type="file" hidden accept=".txt,text/plain">
 <p>Name | node type | Property: value</p>
 <textarea aria-label="Flow Macro script" id="fmText" spellcheck="false" wrap="off" placeholder="${esc(flowExample)}"></textarea>
 <small>Only name and type are required. Blank lines are ignored. Use \\| for a literal pipe. Click a line number to edit that step.</small></div>
 <div class="fmPreview"><div class="fmHeading"><b>Node preview</b><span id="fmCount"></span></div><div id="fmRows"></div></div></div>
 <div class="fmBottom"><span id="fmStatus" role="status"></span><button id="fmAdd">Add nodes</button></div></div>`);
 const area=$('#fmText'),host=$('#fmRows'),apply=$('#fmAdd'),status=$('#fmStatus');
 let rows=[];
 function refresh(){
   flowDraft=area.value;
   const scroll=host.scrollTop;
   apply.disabled=true;
   try{
     rows=sketchRows(area.value);
     const errors=rows.filter(r=>r.error).length,warnings=rows.reduce((sum,r)=>sum+r.warnings.length,0);
     host.innerHTML=rows.map(flowPreviewRow).join('')||'<p>Type a line or load the example to preview nodes here.</p>';
     host.scrollTop=scroll;
     $('#fmCount').textContent=(rows.length-errors)+' nodes';
     status.textContent=errors?'Fix '+errors+' incomplete line(s) before adding.':warnings?warnings+' optional setting(s) skipped. You can finish these in Properties.':'Adds unconnected nodes in order. Undo removes the entire batch.';
     apply.disabled=!rows.length||!!errors;
   }catch(err){status.textContent=err.message}
 }
 area.value=flowDraft;area.oninput=refresh;
 host.onchange=e=>{
   const k=e.target.dataset.field;if(!k||k==='type'&&!e.target.value)return;
   const row=rows[e.target.closest('[data-row]').dataset.row],lines=area.value.split('\n');
   lines[row.index]=changeFlowLine(lines[row.index],row,k,e.target.value);area.value=lines.join('\n');refresh();
 };
 host.onclick=e=>{
   if(e.target.dataset.line===undefined)return;
   const i=+e.target.dataset.line,lines=area.value.split('\n'),start=lines.slice(0,i).reduce((a,s)=>a+s.length+1,0);
   area.focus();area.setSelectionRange(start,start+lines[i].length);area.scrollTop=Math.max(0,i*22-66);
 };
 const load=text=>{
   if(area.value.trim()&&!confirm('Replace the current Flow Macro script?'))return;
   area.value=text;refresh();area.focus();
 };
 $('#fmExample').onclick=()=>load(flowExample);
 $('#fmLoad').onclick=()=>$('#fmFile').click();
 $('#fmFile').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   try{load(await file.text())}catch(err){status.textContent=err.message}
   e.target.value='';
 };
 $('#fmSave').onclick=()=>download('Flow-Macro.txt',new Blob([area.value],{type:'text/plain;charset=utf-8'}));
 apply.onclick=()=>{try{addFlowSketch(rows,point)}catch(err){status.textContent=err.message}};
 refresh();area.focus();
}

// Migration → Form. Only read graph definitions. Reuse Form Macro's staging and undo.
function formTableSources(ctx){
 return nodes(ctx,'migration').filter(activeDefinition).flatMap(m=>{
   const active=new Set(flowSteps(m.child));
   return nodes(m.child,'createTable').filter(t=>!t.mute).map(table=>({
     table,label:table.p.table+' · '+m.p.name+(active.has(table)?'':' · unconnected step')
   }));
 });
}
function suggestedFieldType(c){
 const name=c.name.toLowerCase();
 if(/^(tinyint|smallint|int|bigint)$/i.test(c.type))return 'number';
 if(c.type==='DATE')return 'date';
 if(/^(?:MEDIUM|LONG)?TEXT$|^JSON$/.test(c.type))return 'textarea';
 if(!['VARCHAR','CHAR'].includes(c.type))return 'text';
 if(/(^|_)(email|email_address)$/.test(name))return 'email';
 if(/(^|_)(phone|mobile|tel|telephone)(_number)?$/.test(name))return 'tel';
 if(/(^|_)(website|url)$/.test(name))return 'url';
 if(/(^|_)password$/.test(name))return 'password';
 return +c.size>512?'textarea':'text';
}
function tableFieldRules(c,type,required){
 const rules=[required?'required':'nullable'];
 if(['email','url','date'].includes(type))rules.push(type);
 if(type==='number')rules.push(/INT$/.test(c.type)?'integer':'numeric');
 if(type==='text'&&/^(DECIMAL|FLOAT|DOUBLE)$/.test(c.type))rules.push('numeric');
 if(c.unsigned&&rules.some(x=>['integer','numeric'].includes(x)))rules.push('min_value:0');
 if((c.type==='BOOLEAN'||c.type==='TINYINT'&&c.size==='1')&&['number','text'].includes(type))rules.push('boolean');
 if(c.size&&/^(VAR)?CHAR$/.test(c.type)&&!['password','file'].includes(type))rules.push('max:'+c.size);
 return rules.join('|');
}
function tableFieldRows(table,inputs){
 const keys=new Set(table.p.primaryKey.toLowerCase().split(',').map(k=>k.trim()));
 const seen=new Set();
 return columnLines(table).map(line=>{
   const c=readColumn(line.replace(/^`(\w+)`/,'$1').replace(/ ON UPDATE CURRENT_TIMESTAMP$/i,''));
   if(!c)return {line,issue:'Advanced SQL · add manually'};
   const key=c.name.toLowerCase(),matches=inputs.filter(n=>n.p.name.toLowerCase()===key);
   if(seen.has(key)||matches.length>1)return {line,issue:'Duplicate name'};
   seen.add(key);
   if(c.type==='BLOB')return {line,issue:'Binary · configure upload manually'};
   const existing=matches[0];
   if(existing?.inputTemplate)return {line,issue:'Custom input · kept'};
   const system=c.auto||keys.has(key)||/^(id|date_created|date_updated|created_at|updated_at|deleted_at|password|password_hash|remember_token|token|is_admin|role|role_id|permissions|created_by|updated_by)$/.test(key)||/^CURRENT_TIMESTAMP$/i.test(c.value);
   const label=c.name.replace(/_/g,' ').replace(/\b\w/g,x=>x.toUpperCase()).replace(/\bId\b/g,'ID');
   return {line,c,existing,label:existing?existing.p.label:label,type:suggestedFieldType(c),required:c.nullable==='NOT NULL'&&(!c.value||/^NULL$/i.test(c.value)),checked:!existing&&!system,system};
 });
}
function tableInputPlan(form,rows,g=graphNow()){
 const inputs=formFields(g,form),selected=rows.filter(r=>!r.issue&&r.checked);
 if(!selected.length)return [];
 if(form.mute)throw Error('Enable the form before importing fields.');
 const byNode=new Map(selected.filter(r=>r.existing).map(r=>[r.existing,r]));
 const arranged=inputs.map(n=>byNode.get(n)).concat(selected.filter(r=>!r.existing));
 const script=['name','label','type','validation','defaultValue','errorKey'].map(k=>[macroNames[k],...arranged.map(r=>{
   if(!r)return '~';
   const {c,existing,type,required,label}=r;
   if(existing&&!['type','validation'].includes(k))return '~';
   const values={name:c.name,label,type,validation:tableFieldRules(c,type,required),errorKey:'errors.'+c.name,defaultValue:['password','file'].includes(type)?'':'old.'+c.name};
   return macroLine(values[k]);
 })].join('\n')).join('\n\n');
 return formPlan(inputs,script,form,g);
}
function tableFormModal(form){
 const sources=formTableSources(project),inputs=formFields(graphNow(),form);
 if(!sources.length)return modal('Import from table','<p>Add a Create Table node inside a Migration File first. Enable both nodes, then return to this Form.</p>');
 modal('Import from table',`<div id="tableForm">
 <label>Table · Migration file<select id="tfSource">${sources.map((s,i)=>`<option value="${i}">${esc(s.label)}</option>`).join('')}</select></label>
 <p>New inputs connect in column order. Tick a matching input to replace its type and validation only. Check sensitive fields before importing.</p>
 <div class="tfBar"><button id="tfSuggested">Suggested</button><button id="tfNone">Clear selection</button></div>
 <div id="tfRows"></div>
 <div class="tfBar"><span role="status" id="tfCount"></span><button id="tfApply">Apply to form</button></div></div>`);
 let rows=[];
 const list=$('#tfRows'),apply=$('#tfApply'),status=$('#tfCount');
 function count(){
   const selected=rows.filter(r=>r.checked),updates=selected.filter(r=>r.existing).length;
   status.textContent=(selected.length-updates)+' new · '+updates+' matching inputs selected';
   apply.disabled=!selected.length;
 }
 function show(){
   rows=tableFieldRows(sources[+$('#tfSource').value].table,inputs);
   list.innerHTML=rows.map((r,i)=>{
     if(r.issue)return `<div><span>${esc(r.line)}</span><small>${esc(r.issue)}</small></div>`;
     const name=esc(r.c.name);
     return `<div data-index="${i}"><label><input type="checkbox" data-k="checked" ${r.checked?'checked':''}><span>${name}<small>${esc(r.c.type+(r.c.size?'('+r.c.size+')':''))} · ${r.existing?'Update':r.system?'Opt in':'New'}</small></span></label>
     <input data-k="label" aria-label="Label for ${name}" value="${esc(r.label)}" ${r.existing?'disabled':''}>
     <select data-k="type" aria-label="Type for ${name}">${choices.type.map(t=>`<option ${r.type===t?'selected':''}>${t}</option>`).join('')}</select>
     <label><input type="checkbox" data-k="required" ${r.required?'checked':''}>Required</label>
     <small>${esc(tableFieldRules(r.c,r.type,r.required))}</small></div>`;
   }).join('')||'<p>No columns in this table.</p>';
   list.scrollTop=0;count();
 }
 list.oninput=e=>{
   const el=e.target,k=el.dataset.k;if(!k)return;
   const row=el.closest('[data-index]'),r=rows[+row.dataset.index];
   r[k]=el.type==='checkbox'?el.checked:el.value;
   row.lastElementChild.textContent=tableFieldRules(r.c,r.type,r.required);count();
 };
 $('#tfSource').onchange=show;
 $('#tfSuggested').onclick=show;
 $('#tfNone').onclick=()=>{
   rows.forEach(r=>r.checked=false);
   list.querySelectorAll('[data-k="checked"]').forEach(el=>el.checked=false);count();
 };
 apply.onclick=()=>{
   try{
     const plan=tableInputPlan(form,rows);
     if(!plan.length){status.textContent='Selected inputs already match.';return}
     commitBulk(plan);
   }catch(e){status.textContent=e.message}
 };
 show();
}

'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const icons={
 findText:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0M14 14l7 7M7 10h6',
 terminal:'M3 4h18v16H3zM6 8l4 4-4 4m6 0h6',
 shrink:'M4 10h6V4M14 4v6h6M20 14h-6v6M10 20v-6H4',
 more:'M4 12h.5M12 12h.5M20 12h.5',
 zap:'M14 2 4 14h7l-1 8 10-13h-7z',bolt:'M14 2 4 14h7l-1 8 10-13h-7z',
 layers:'M2 7 12 2l10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 palette:'M13 21a9 9 0 1 1 8-9q0 4-5 3t-3 6M7 10h.2M10 7h.2M15 8h.2',
 fork:'M6 3v13m0-4q12 0 12-6M4 17h4v4H4zM16 2h4v4h-4z',
 braces:'M9 3Q6 3 6 6v3l-3 3 3 3v3q0 3 3 3M15 3q3 0 3 3v3l3 3-3 3v3q0 3-3 3',
 window:'M3 4h18v16H3zM3 9h18M7 6.5h.2',
 play:'M6 3v18l14-9z',box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
 code:'m7 7-5 5 5 5M17 7l5 5-5 5M14 3l-4 18',type:'M4 7V4h16v3M12 4v16M8 20h8',
 new:'M12 4v16M4 12h16',open:'M2 18V5h7l3 3h9v3M2 19l3-8h17l-3 8z',
 save:'M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8',
 down:'M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5',
 close:'M5 5l14 14M19 5 5 19',expand:'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',
 copy:'M8 8h13v13H8zM4 16H3V3h13v1',trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7M14 10v7',
 mute:'M7 4v16M17 4v16',undo:'M8 4 2 10l6 6M3 10h11q7 0 7 9',redo:'M16 4l6 6-6 6M21 10H10q-7 0-7 9',
 back:'M20 12H4m7-7-7 7 7 7',arrow:'M4 12h16m-6-6 6 6-6 6',minus:'M5 12h14',help:'M12 21a9 9 0 1 1 .1 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17h.1',
 star:'m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',eye:'M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const btn=(a,i,title,label='')=>`<button data-act="${a}" title="${title}" aria-label="${title}">${icon(i)}${label}</button>`;
function monster(color){
 return `<svg class="monster" viewBox="0 0 64 58"><path fill="${color}" d="M11 22Q1 1 11 5l13 8Q32 9 40 13L53 5Q63 1 53 22C66 53 49 56 32 54S-1 55 11 22"/><g fill="white"><circle cx="23" cy="28" r="9"/><circle cx="41" cy="28" r="9"/></g><g fill="#282443"><circle cx="25" cy="28" r="4"/><circle cx="39" cy="28" r="4"/></g><path d="M26 41q6 7 12 0" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
}
const key='thunder-studio-v1:'+location.pathname;
let project=starter(),recipes=[],scope='',selected='',tab=0,wire=null,clipboard=null,zoom=1,historyList=[],future=[],dock=true;
const current=owner,graphNow=()=>methodNow()?.child||owner()?.child||project,mode=()=>methodNow()?'controller':subMode(owner()?.t)||'main',sel=()=>find(graphNow(),selected);
let timer;
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('visible'),3800)}
try{
 motionChoice=localStorage.getItem(key+'motion')??null;
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved){validate(saved);project=saved;}
 recipes=JSON.parse(localStorage.getItem(key+'recipes'))||[];
 for(const r of recipes)if(r.node.t==='theme')r.node={...r.node,t:'look',p:{folder:'main',colors:{...themes.Iris,...r.node.p}}};
 dock=localStorage.getItem(key+'dock')!=='off';
}catch{toast('Could not restore browser data. Open a saved JSON project.')}
selected=visibleNode(project,root(project)).id;
function persist(){
 $('#project').textContent=root(project).p.name;
 try{localStorage.setItem(key,json(project));if(!focused)localStorage.setItem(key+'dock',dock?'on':'off');$('#status').textContent='✓ Autosaved'}
 catch{$('#status').textContent='Use Save for a copy'}
}
function remember(withSelection=false){historyList.push(JSON.stringify({project,scope,selected,...(withSelection===true?{multi:[...others]}:{})}));if(historyList.length>60)historyList.shift();future=[]}
function undo(from,to){
 if(!from.length)return;
 to.push(JSON.stringify({project,scope,selected,multi:[...others]}));
 const state=JSON.parse(from.pop());
 ({project,scope,selected}=state);wire=null;others=new Set(state.multi||[]);draw();
}
function download(name,data){
 const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function modal(title,body){
 $('#title').textContent=title;$('#body').innerHTML=body;for(const pre of $$('#body .methodDocs pre'))numberLines(pre,pre.textContent);if(!$('dialog').open)$('dialog').showModal();
}
$('#brand').innerHTML=monster('#a894ff');
$('#tools').innerHTML=btn('new','new','New project')+btn('open','open','Open project','Open')+btn('save','save','Save project JSON','Save')+btn('undo','undo','Undo')+btn('redo','redo','Redo')+btn('dock','code','Toggle code panel')+btn('files','layers','Inspect files or find a node by error line','Files')+btn('debug','terminal','Debug console','Debug')+focusButtons()+btn('help','help','Quick guide')+btn('run','play','Run in ThunderPHP','Run')+btn('compile','down','Compile plugin ZIP','Compile ZIP');
$('#clear').innerHTML=$('#close').innerHTML=icon('close');$('#expand').innerHTML=icon('expand');
const combos={migration:[['Create table','createTable']],main:[['Page with logic','route','controller','view','script']],controller:[['Read page data','param','value']],view:[['Contact form','input','input','form']],script:[['Click and log','event','log']]};
for(const [kind,items] of Object.entries(extraCombos))combos[kind].push(...items);
function library(){
 $('#tabs').innerHTML=['Nodes','Combos','My recipes'].map((t,i)=>`<button data-tab="${i}" class="${tab===i?'active':''}">${t}</button>`).join('');
 const entries=tab===0?modes[mode()].map(t=>[types[t][0],t,t]):tab===1?combos[mode()].map(([name,t],i)=>[name,t,i]):recipes.map((r,i)=>[r.name,r.node.t,i,r.mode]).filter(r=>r[3]===mode());
 if(!tab&&mode()==='main')entries.splice(entries.findIndex(e=>e[1]==='pagination')+1,0,['Custom Pagination','pagination','customPagination']);
 if(!tab&&mode()==='view')entries.splice(entries.findIndex(e=>e[1]==='input')+1,0,['Textarea Input','input','textarea']);
 if(!tab&&mode()==='main')entries.splice(entries.findIndex(e=>e[1]==='view')+1,0,['Custom View Hook','view','customView']);
 if(!tab&&mode()==='controller')entries.sort((a,b)=>a[0].localeCompare(b[0]));
 const query=$('#search').value.toLowerCase().trim();
 const html=entries.filter(([name,t])=>name.toLowerCase().includes(query)||!tab&&nodeAliases[t]?.some(alias=>alias.toLowerCase().includes(query))||!tab&&t==='hasFiles'&&'!empty($_files) file upload'.includes(query)||!tab&&libraryFunction(t)?.includes(query.replace(/[\s_()]+/g,'_').replace(/_$/,''))).map(([name,t,k])=>`${tab===2?'<div class="recipeCard">':''}<div class="item" draggable="${!pickerState}" data-add="${k}" style="--c:${types[t][2]}"><i>${icon(types[t][1])}</i>${!tab&&libraryFunction(t)?`<span>${esc(name)}<small class="fileSignature">${libraryFunction(t)}()</small></span>`:esc(name)}<button title="Add to canvas">${icon('new')}</button></div>${tab===2?recipeButtons(k)+'</div>':''}`).join('');
 $('#library').innerHTML=(tab===2?recipeTools():'')+(html||'<p>'+(tab===2?'Select nodes or a folder and use the star to save a recipe.' :'No matches')+'</p>');
 if(mode()==='view'&&tab===0&&(!$('#search').value||'html snippets'.includes($('#search').value.toLowerCase())))$('#library').innerHTML=btn('snippets','layers','Browse HTML snippets','HTML snippets')+$('#library').innerHTML;
 $('#hint').innerHTML=monster(types[current()?.t||'plugin'][2])+'<div><b>'+(wire?'Choose an input':'Quick tip')+'</b><br>'+(pickerState?'Click to add more nodes. Press Esc when done.':wire?'Click a top port. Esc cancels.':mode()==='controller'?'Gold ports control flow. Blue ports carry values.':'Drag a node or click to add. Connect bottom to top.')+'</div>';
}
const snap=x=>Math.max(24,Math.round(x/24)*24);
function add(k,x,y,dropped=false){
 const g=graphNow(),before=g.nodes.length;remember();
 x=snap(x??($('#viewport').scrollLeft+60)/zoom);y=snap(y??($('#viewport').scrollTop+48)/zoom);
 const build=tab===1?combos[mode()][k][2]:null;
 if(typeof build==='function'||tab===2&&recipes[k].bundle){
   insertRecipe(g,tab===2?recipes[k]:comboBundle(build),x,y,dropped);
   if(pickerState){props();info();canvas();return}
   $('#left').classList.remove('big');draw();if(!dropped)reveal();return popCards(g.nodes.slice(before));
 }
 const customView=tab===0&&k==='customView';
 const list=tab===0?[k==='customPagination'?'pagination':customView?'view':['textarea','custom'].includes(k)?'input':k]:tab===1?combos[mode()][k].slice(1):[recipes[k].node.t];
 while(!dropped&&visibleList(g).some(n=>Math.abs(n.x-x)<244&&n.y>y-130&&n.y<y+list.length*144))y+=144;
 let last,first;
 for(const [i,t] of list.entries()){
   const n=make(g,t,x,y+144*i);first??=n;
   if(tab===0&&t==='requestInput'&&flowWords($('#search').value)==='get')n.p.source='get';
   if(tab===0&&k==='custom'){
     const used=new Set(nodes(g,'input').map(f=>f.p.name));
     let name='email',i=2;
     while(used.has(name))name='email_'+i++;
     Object.assign(n.p,{name,type:'email',label:'Email',errorKey:'errors.'+name,defaultValue:'old.'+name});
     n.inputTemplate=initialControl(n.p);
   }
   if(tab===0&&k==='textarea'){
     const used=new Set(nodes(g,'input').map(f=>f.p.name));
     let name='notes',i=2;
     while(used.has(name))name='notes_'+i++;
     Object.assign(n.p,{name,type:'textarea',label:'Notes',errorKey:'errors.'+name,defaultValue:'old.'+name});
   }
   if(tab===0&&k==='customPagination')n.pagerParts=newPagerParts();
   if(customView)Object.assign(n.p,{hook:'customers.get',file:'customer-card'});
   if(tab===2){n.p={...n.p,...clone(recipes[k].node.p)};for(const prop of ['child','methods','entries','archiveName','data','label','variables','inputTemplate','inputCss','formTemplate','formCss','pagerParts'])if(recipes[k].node[prop]!==undefined)n[prop]=clone(recipes[k].node[prop]);}
   if(t==='sharedHtml'&&!n.label&&nodes(g,t).length>1)n.p.name='Page shell '+nodes(g,t).length;
   if(t==='model')upgradeWriteLists(n.p);
   if(t==='look')n.p.folder=freeFolder(g,n.p.folder,n);
   if(n.variables&&g.nodes.some(other=>other!==n&&other.variables&&Object.values(other.variables).some(v=>Object.values(n.variables).includes(v))))delete n.variables;
   if(t==='permissions')n.p.permissions=permissionRows(n.p.permissions);
   if(t==='route'||'file' in n.p&&t!=='pagination'){const count=nodes(g,t).length;if(count>1)n.p[t==='route'?'path':'file']+='-'+count;}
   if(tab===1&&mode()==='view'){
     if(i===1)n.p={...n.p,name:'email',label:'Email',type:'email',errorKey:'email_error'};
     if(i===2){link(g,first,n,'content');link(g,last,n,'content');}
   }else if(last)link(g,mode()==='main'&&t==='view'?first:last,n);
   last=n;
 }
 selectNodes([first]);
 if(pickerState){props();info();canvas();return}
 $('#left').classList.remove('big');draw();if(!dropped)reveal();popCards(g.nodes.slice(before));
}
function reveal(){document.querySelector('.chosen')?.scrollIntoView({block:'nearest',inline:'nearest'})}
function summary(n){
 const p=n.p;
 if(n.t==='folder')return p.name+' · '+members(graphNow(),n).length;
 if(calls.includes(n.t))return previewSnippet(n);
 if(p.name&&n.t!=='plugin'&&n.t!=='input')return p.name;
 if(n.t==='routeScope')return p.list+' · '+p.prefixes;
 if(n.t==='permissions')return p.permissions.length+(p.permissions.length===1?' permission':' permissions');
 if(n.t==='step')return p.up||p.down;
 if(p.table||p.expression||'filename' in p)return p.table||p.expression||p.filename||'Choose a file';
 return n.t==='route'?p.method+' '+p.path:n.child?p.file+(n.t==='script'?'.js':'.php'):p.id||p.key||p.folder||p.title||p.label||p.selector||p.text||p.message||p.code?.split('\n')[0]||({start:'Execution flow',theme:'Shared palette',form:p.method})[n.t]||'';
}
// Scrollbars can change the viewport while transforms are in flight.
// Keep the existing cards and SVG paths alive for the entire drag.
let graphWidth=0,graphHeight=0;
function resizeCanvas(){
 const view=$('#viewport'),style=$('#canvas').style;
 const width=Math.max(graphWidth,view.clientWidth/zoom),height=Math.max(graphHeight,view.clientHeight/zoom);
 style.width=width+'px';style.height=height+'px';
}
function canvasCard(n,g,hints){
 const [title,i,c]=n.t==='pagination'&&n.pagerParts?['Custom Pagination',...types.pagination.slice(1)]:n.t==='form'&&n.formTemplate?['Custom Form',...types.form.slice(1)]:n.t==='input'&&n.inputTemplate?['Custom Input',...types.input.slice(1)]:n.t==='input'&&n.p.type==='textarea'?['Textarea Input',...types.input.slice(1)]:types[n.t],ins=ports(n),controller=hints&&n.t!=='folder',hint=controller?hints(n):null,heading=esc(nodeTitle(n));
 return `<div data-node="${n.id}" style="left:${n.x}px;top:${n.y}px;--c:${c}" class="node ${controller?"flowCard":""} ${picked(n.id)?'chosen':''} ${n.mute?'muted':''}">
 ${controller?controllerButtons(n,true,hint):`<div class="inputs">${ins.map(port=>`<button class="port" data-port="${port}" title="${sharedInput(mode(),n)?'Shared input · connect multiple sources':port}">${port==='in'?'':esc(port)}</button>`).join('')}</div>`}
 <div class="head">${icon(i)}<b title="${heading}">${heading}</b>${n.mute?icon('mute'):''}${btn('edit','code','Show code')}</div>
 <div class="desc"><span title="${title}">${title}${n.t==='view'?' · '+esc(n.p.look)+(n.p.hook!=='view'?' · '+esc(n.p.hook):''):isCallback(n)&&g.edges.some(e=>e.a===n.id)?' · Before view':isCallback(n)&&!g.edges.some(e=>e.b===n.id)?' · Global':n.t==='look'&&n.p.folder===root(project).p.look?' · Active':''}</span>${hint?executionBadge(hint):''}${n.t==='look'?`<div class="chips">${Object.values(n.p.colors).slice(0,7).map(color=>`<i style="background:${/^#\w{6}$/.test(color)?color:'#ccc'}"></i>`).join('')}</div>`:''}${n.t==='folder'?btn('toggle',n.collapsed?'expand':'minus',n.collapsed?'Expand folder':'Minimize folder',n.collapsed?'Expand':'Minimize'):n.child||n.methods?.length?btn('enter','arrow','Open graph','Open'):''}</div>
 ${controller?controllerButtons(n,false,hint):['plugin','output','filterListener','sharedHtml','pagination','script','asset','permissions','routeScope','model','classDef','migration','functionDef','codeAsset','zipPackage','folder'].includes(n.t)?'':`<button class="port out ${wire===n.id?'armed':''}" title="${isCallback(n)?'Connect to a View to run PHP before rendering':'Connect output'}" data-out></button>`}</div>`;
}
function canvas(){
 hideWireTip();
 stopMotion();wirePoints=[];
 const g=graphNow(),el=$('#canvas'),visible=visibleList(g),visibleIds=new Set(visible.map(n=>n.id));
 const hints=mode()==='controller'?executionHints(g):null;
 el.style.zoom=zoom;
 graphWidth=Math.max(0,...visible.map(n=>n.x+320));
 graphHeight=Math.max(0,...visible.map(n=>n.y+270));
 resizeCanvas();
 el.innerHTML='<svg class="lines"></svg>'+nodes(g,'folder').map(f=>folderFrame(g,f)).join('')+visible.map(n=>canvasCard(n,g,hints)).join('');
 const rect=el.getBoundingClientRect();
 function point(port){const r=port.getBoundingClientRect();return [(r.left+r.width/2-rect.left)/zoom,(r.top+r.height/2-rect.top)/zoom]}
 // Each redraw creates a new SVG, including the first draw at startup.
 const lines=$('.lines');
 lines.onpointermove=hoverWire;
 lines.onpointerout=hideWireTip;
 lines.innerHTML=g.edges.map((e,i)=>{
   // A minimized folder has no ports. Hide every wire with a hidden endpoint.
   if(!visibleIds.has(e.a)||!visibleIds.has(e.b))return '';
   const from=mode()==='controller'?`[data-out="${outName(e)}"]`:'[data-out]';
   const [x,y]=point($(`[data-node="${e.a}"] ${from}`));
   const [u,v]=point($(`[data-node="${e.b}"] [data-port="${e.port}"]`));
   wirePoints[i]=[x,y,u,v];const curve=wireCurve(x,y,u,v);
   return `<g data-edge="${i}"><path d="${curve}" stroke="${mode()==='controller'?(isControl(outName(e))?'#f0b857':'#68caff'):types[find(g,e.a).t][2]}"/><path d="${curve}" stroke="transparent" stroke-width="14"/></g>`;
 }).join('');
 paintDebugCards();
 $('#zoom').innerHTML=(focused?btn('libraryCenter','new','Node library (N)')+btn('properties','window','Properties (P)')+focusButtons():'')+motionButton()+btn('canvasMenu','more','Canvas actions')+btn('minus','minus','Zoom out')+`<button data-act="reset">${Math.round(zoom*100)}%</button>`+btn('plus','new','Zoom in')+btn('fit','expand','Fit graph');
}
function connect(n,port){
 const g=graphNow(),a=find(g,wire);
 if(a&&mode()==='controller')return tryControllerWire(g,a,n,port,activeSocket);
 if(!a)return toast('Choose a bottom output first.');
 if(!canLink(g,mode(),a,n,port))return toast(n.t==='output'&&port==='title'?'Connect a Variable or String for the page title.':n.t==='output'&&port==='head'?'Connect Custom HTML or inline PHP to head.':'Incompatible ports. Try another input.');
 const old=g.edges;
 if(old.some(e=>e.a===a.id&&e.b===n.id&&e.port===port)){wire=null;canvas();return}
 const replaceInput=mode()==='view'?port==='title':!sharedInput(mode(),n);
 g.edges=old.filter(e=>!(e.a===a.id&&!fanOut(a)||e.b===n.id&&replaceInput&&(mode()!=='view'||e.port===port)));
 link(g,a,n,port);const next=g.edges;
 try{validate(project)}catch(e){g.edges=old;return toast(e.message)}
 g.edges=old;remember();g.edges=next;wire=null;others.clear();draw();
}
const viewLayouts=[['auto','Automatic · page for view, fragment for custom actions'],['page','Full page'],['fragment','HTML fragment']];
const choices={list:['on','off'],method:['GET','POST'],type:['text','textarea','email','number','date','tel','url','password','file','hidden','search'],level:['h1','h2','h3','h4']};
function propertyMarkup(n,k,v){
 if(n.t==='heading'||n.t==='text'){
   if(k==='class')return '<label>Additional classes<input data-key="class" placeholder="title text-center" spellcheck="false" value="'+esc(v)+'"></label>';
   if(k==='style')return '<label>Additional styles<textarea data-key="style" rows="3" spellcheck="false" placeholder="color: var(--primary); margin-bottom: 1rem;">'+esc(v)+'</textarea></label>';
 }
 if(n.t==='functionDef'&&k==='functionFile')return functionFileField(n);
 if(n.t==='functionDef'&&k==='parameters')return '<label>Parameters<input data-key="parameters" placeholder="name, count = 1" value="'+esc(v)+'"></label><p id="fnSignature">'+esc(functionPortHint(n))+'</p>';
 if(n.t==='invoke'&&k==='args')return '<p id="fnSignature">'+esc(functionPortHint(n))+'</p><label>PHP arguments · optional<input data-key="args" placeholder="Used when no ports are wired" value="'+esc(v)+'"></label>';
 if(k==='file'&&(isCallback(n)||['view','script','pagination'].includes(n.t))){
   const folder=isCallback(n)?'controllers/':'looks/'+(n.t==='view'?esc(n.p.look):'&lt;look&gt;')+'/'+(n.t==='script'?'assets/':n.t==='pagination'?'pagination/':'');
   return `<label>File<input data-key="file" value="${esc(v)}" placeholder="admin/list" spellcheck="false"></label><p>Relative to <code>${folder}</code>. Enter <code>list</code> or <code>admin/list</code>. The IDE adds ${n.t==='script'?'.js':'.php'}.</p>`;
 }
 if(n.t==='forLoop'&&k==='repetitions'&&graphNow().edges.some(e=>e.b===n.id&&e.port==='count'))return '<p>Repetitions come from the connected count. Disconnect it to use the fixed value.</p>';
 if(n.t==='forLoop'||n.t==='whileLoop')return `<label>${n.t==='forLoop'?'Repetitions':'Maximum iterations'}<input type="number" step="1" min="${n.t==='forLoop'?0:1}" data-key="${k}" value="${esc(v)}" placeholder="${n.t==='forLoop'?'3':'Unlimited'}"></label>`;
 if(n.t==='arrayMap'&&k==='mapMode')return chooseField(k,'Operation',v,[['trim','Trim text'],['lower','Lowercase'],['upper','Uppercase'],['integer','To integer'],['custom','Custom PHP expression']]);
 if(n.t==='arrayMap'&&k==='mapExpression'&&n.p.mapMode!=='custom')return '';
 if(uploadNode(n))return uploadProperty(n,k,v);
 if(n.t==='viewString')return `<label>Literal text<textarea data-key="text" spellcheck="false">${esc(v)}</textarea></label>`;
 if(n.t==='push'&&k==='key')return `<label>Key (optional)<input data-key="key" placeholder="role" value="${esc(v)}"></label>`;
 if(Object.hasOwn(alterKinds,n.t))return alterField(n,k,v);
 if(n.t==='step')return `<label>${k==='up'?'Up · apply':'Down · roll back'}<textarea data-key="${k}" rows="6" spellcheck="false">${esc(v)}</textarea></label>`;
 if(k==='class'&&['form','input'].includes(n.t))return `<label>Class<input data-key="class" value="${esc(v)}" placeholder="Space-separated CSS classes" spellcheck="false"></label>`;
 if(n.t==='form'){
   if(k==='enctype')return chooseField(k,'Enctype',v,formEncodings)+'<p>Use POST for uploads. Select multipart for file fields inside Custom HTML.</p>';
   if(k==='showButton')return `<label class="upTick"><input data-key="showButton" type="checkbox" ${v==='true'?'checked':''}>Show default submit button</label><p>Connect Custom HTML to <code>buttons</code> to add actions below the default button or replace it.</p>`;
   if(k==='button'&&n.p.showButton==='false')return '';
 }
 if(n.t==='setExpression'&&k==='expression'&&graphNow().edges.some(e=>e.b===n.id&&e.port==='expression'))return '<label>Expression · using connected value<textarea disabled>'+esc(v)+'</textarea></label>';
 if(n.t==='filterKeys'){
   if(k==='keyAction')return chooseField(k,'Action',v,[['keep','Keep only listed keys'],['remove','Remove listed keys']]);
   if(k==='numericKeys')return chooseField(k,'Numeric keys',v,[['reindex','Reindex from 0'],['preserve','Preserve original keys']]);
   return '<label>Keys (comma-separated)<input data-key="keyList" value="'+esc(v)+'" placeholder="name, email, phone or 0, 2" spellcheck="false"></label>';
 }
 if(n.t==='viewHtml'&&k==='viewId')return chooseField(k,'View · active Look at runtime',v,[['','Choose a View…'],...nodes(project,'view').filter(x=>!x.mute).map(x=>[x.id,x.p.look+' / '+x.p.file])]);
 if(k==='includeStyles')return chooseField(k,'Include custom CSS',v,[['true','Yes'],['false','No']]);
 if(k==='orientation')return chooseField(k,'Orientation',v,[['P','Portrait'],['L','Landscape']]);
 if(k==='pdfMode')return chooseField(k,'Destination',v,[['I','Open in browser'],['D','Download']]);
 if(n.t==='defaultValue')return defaultField(n,k,v);
 if(k==='sharedHook'){
   if(n.t==='actionListener'&&project.edges.some(e=>e.a===n.id))return '<p>Set sharing on the connected View.</p>';
   return `<label class="sharedHook"><input type="checkbox" data-key="sharedHook" ${sharedHook(n)?'checked':''}>Available to other plugins</label><p>Registers this custom hook in callbacks.php on any URL. Route connections do not restrict it. Check permissions inside the callback. Lifecycle hooks must stay local.</p>`;
 }
 if(dispatchView(n)&&k==='payload')return `<label>Data · PHP expression<input data-key="payload" value="${esc(v)}" placeholder="[] or get_val('customer')"></label>`;
 if(n.t==='viewFilter'&&k==='displayMode')return chooseField(k,'Filter result',v,filterModes);
 if(n.t==='viewFilter'&&k==='resultName'&&n.p.displayMode!=='store')return '';
 if(n.t==='view'&&k==='unwired')return sharedHook(n)||project.edges.some(e=>e.b===n.id)?'':chooseField(k,'When unconnected',v,[['global','Register hook globally'],['file','File only · no automatic hook']]);
 if(n.t==='view'&&k==='layout')return chooseField(k,'Render as',v,viewLayouts);
 if(n.t==='view'&&k==='hook')return `<label>Hook name<input data-key="hook" value="${esc(v)}" spellcheck="false" placeholder="view or customers.get"></label>`;
 if(isCallback(n)&&['priority','hook'].includes(k)&&project.edges.some(e=>e.a===n.id))return '';
 if((isCallback(n)||n.t==='view')&&k==='priority')return `<label>Priority<input type="number" step="1" data-key="priority" value="${esc(v)}"></label><p>Lower numbers run first. Default 10.</p>`;
 if(isCallback(n)&&k==='hook')return `<label>Hook name<input data-key="hook" value="${esc(v)}" spellcheck="false"></label>`;
 if(n.t==='zipPackage')return `<label>Extract to · plugin-relative folder<input data-key="path" value="${esc(v)}" placeholder="e.g. vendor/bootstrap"></label><p>Leave blank for the plugin root. Folders inside the ZIP are preserved.</p>`;
 if(n.t==='route'&&k==='routeName'){
   const auto=defaultRouteName(project,n);
   return `<label>Route name<input data-key="routeName" value="${esc(v||auto)}" placeholder="${esc(auto)}" spellcheck="false"></label><p>Clear to restore ${esc(auto)} automatically.</p>`;
 }
 if(n.t==='model'&&writeLists.includes(k))return fieldPanel(n,k);
 if(n.t==='input'&&k==='rows')return n.p.type==='textarea'?`<label>Rows<input data-key="rows" type="number" min="1" step="1" value="${esc(v)}"></label>`:'';
 if(n.t==='input'&&k==='defaultValue'&&n.p.type==='textarea')return `<label>Default value<textarea data-key="defaultValue" rows="4">${esc(v)}</textarea></label>`;
 if(n.t==='input'&&Object.hasOwn(fieldWidths,k))return !n.inputTemplate&&k==='width'?widthPanel(n):'';
 if(n.t==='createFolder'&&k==='recursive')return chooseField(k,'Create missing parent folders',v,[['true','Yes'],['false','No']]);
 if(n.t==='createFolder'&&k==='folderMode')return '<label>Folder permissions (octal)<input data-key="folderMode" type="text" inputmode="numeric" maxlength="4" placeholder="0755" value="'+esc(v)+'"></label>';
 if(n.t==='redirect'&&k==='url')return `<label>Destination path or PHP variable<input data-key="url" value="${esc(v)}" placeholder="dashboard or $url"></label><p>Thunder adds ROOT to the path. A connected URL takes precedence. Use Refresh to reload the current page.</p>`;
 if(n.t==='createTable'&&k==='columns')return columnPanel(n);
 if(n.t==='dropTable'&&k==='direction')return chooseField(k,'Drop during',v,[['up','Up · apply migration'],['down','Down · roll back']]);
 if(n.t==='importHtml')return sharedPicker(n);
 if(n.t==='imagePreview'&&k==='shape')return chooseField(k,'Shape',v,['circle','rounded','square'].map(x=>[x,x]));
 if(n.t==='viewAsset')return assetField(n,k,v);
 if(n.t==='loop')return loopProps(n,k,v);
 if(n.t==='input'&&k==='validation')return rulesPanel(n);
 if(n.t==='pagination'&&k==='design')return templateGallery(n);
 if(n.t==='view'&&k==='pagination'||n.t==='viewPager'&&k==='template')return templateField(n);
 if(n.t==='validateForm'&&k==='formId')return chooseField(k,'Form',v,[['','Choose a form…'],...projectForms(project).map(f=>[f.id,f.label])]);
 if(n.t==='permissions')return permissionsEditor(n);
 if(n.t==='permission'&&k==='permission')return permissionPicker(v);
 if(['modelCall','classCall'].includes(n.t)&&k==='instanceMode')return '';
 if(calls.includes(n.t)&&k.endsWith('Id'))return selectField(n,k);
 if(n.t==='look'&&k==='colors')return '<label>Preset<select id="preset"><option value="">Custom</option><option>Iris</option><option>Forest</option><option>Midnight</option></select></label>'+btn('palette','down','Export palette','Palette JSON')+Object.entries(v).map(([name,color])=>paletteField(name,color)).join('');
 if(k==='look'&&['plugin','view'].includes(n.t)){
   const folders=nodes(project,'look').filter(activeDefinition).map(l=>l.p.folder);
   return `<label>${n.t==='plugin'?'Active Look':'Look'}<select data-key="look">${folders.includes(v)?'':'<option selected disabled>Choose a Look…</option>'}${folders.map(f=>`<option value="${esc(f)}" ${v===f?'selected':''}>${esc(f)}</option>`).join('')}</select></label>`;
 }
 if(['html','htmlString','sharedHtml'].includes(n.t)&&['code','css','js'].includes(k)){
   const title={code:'HTML',css:'CSS',js:'JavaScript'}[k];
   return `<div class="codeField"><div><label for="field-${k}">${title}</label>${btn('expand-'+k,'expand','Expand '+title,'Expand')}</div><textarea id="field-${k}" data-key="${k}" spellcheck="false">${esc(v)}</textarea></div>`;
 }
 const options=(mode()==='controller'?controllerChoices(n,k):null)||(Object.hasOwn(choices,k)?choices[k]:null);
 const tag=options?`<select data-key="${k}">${options.map(o=>`<option value="${esc(o)}" ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select>`:['css','js','code','sql','args','parameters','description','up','down','columns','permissions','prefixes','rules','expression'].includes(k)?`<textarea spellcheck="false" data-key="${k}">${esc(v)}</textarea>`:`<input data-key="${k}" type="text" value="${esc(v)}">`;
 if(k==='method'&&dataSpec(n)?.service)return `<div class="methodPick"><label>Method${tag}</label>${btn('methodHelp','help','Method reference','Help')}</div><div class="methodSummary">${methodBrief(n)}</div>`;
 return `<label>${n.t==='jsonDecode'&&k==='assoc'?'Associative arrays':k.replace(/[A-Z]/g,l=>' '+l.toLowerCase())}${tag}</label>`;

}
function props(){
 const n=sel(),box=$('#props');
 if(!n){
   if(mode()!=='controller')setInspector(false);
   box.innerHTML='<p>Select a node to change its properties.</p>'+flowMacroButton();return;
 }
 const [name,i,c]=n.t==='pagination'&&n.pagerParts?['Custom Pagination',...types.pagination.slice(1)]:n.t==='form'&&n.formTemplate?['Custom Form',...types.form.slice(1)]:n.t==='input'&&n.inputTemplate?['Custom Input',...types.input.slice(1)]:types[n.t];
 if(selection().length>1){box.innerHTML=groupProps()+'<p>Drag any selected node to move the group. Shift-click to adjust selection.</p>';return}
 box.innerHTML=`<h3 style="color:${c}">${icon(i)} ${name}</h3><div class="actions">${btn('edit','code','Show code','Code')+(fixed(n)?'':copyTools())+(fixed(n)?'':n.t==='folder'?btn('recipe','star','Save folder as recipe','Save recipe'):btn('mute',n.mute?'play':'mute','Mute or enable')+btn('recipe','star','Save recipe')+btn('delete','trash','Delete'))}</div>`+
 (n.t==='start'?flowMacroButton():'')+btn('findUsages','findText','Find references across the project','Find Usages')+
 (['form','html','sharedHtml','folder','view'].includes(n.t)?'<div class="batchTools">'+batchButtons([n])+'</div>':'')+
 (n.t==='folder'?'':`<label>Node name<input id="nodeLabel" value="${esc(n.label||'')}" placeholder="${esc(nodeTitle(n))}"></label>`)+
 (n.t==='output'?'<p>Connect a Variable or String to <b>title</b>. The title below is used when the value is missing. Connect Custom HTML to <b>head</b> for metadata, links or styles. Multiple blocks render from top to bottom. Use <b>content</b> for the body.</p>':'')+
 (mode()==='controller'?controllerHint(n)+probeFields(n):'')+
 (['modelCall','classCall'].includes(n.t)?modelModeField(n):'')+namePanel(n)+(n.t==='input'?inputTools(n):n.t==='form'?formTools(n):'')+
 (n.child?btn('enter','arrow','Open graph','Open '+name):'')+
 Object.entries(n.p).map(([k,v])=>propertyMarkup(n,k,v)).join('')+
 (n.t==='look'?'<label>Custom color name<input id="colorName" placeholder="warning-text"></label><div class="row newColor"><input type="color" aria-label="New color" id="colorValue" value="#fc9751">'+hexInput('','#fc9751')+btn('addColor','new','Add color','Add color')+'</div>':'')+
 (n.t==='loop'?'<p class="loopHint">'+loopHint(n.p)+'</p>':'')+
 (['html','sharedHtml'].includes(n.t)?btn('saveSnippet','save','Save HTML snippet','Save as snippet'):'')+
 (mode()==='view'||['html','sharedHtml'].includes(n.t)?btn(['html','sharedHtml'].includes(n.t)?'snippetForNode':'snippets','layers','Browse HTML snippets','HTML snippets'):'')+
 (['html','sharedHtml'].includes(n.t)?'<details><summary>Port-free templates</summary><p>Use {{ user.name }} for escaped page data and {{ const: ROOT }} for an escaped PHP constant. Missing constants render as empty text. Use <code>{{ image: user.image }}</code> in an image src to resolve a stored path with get_image(). Inside a loop, user refers to the current row. Conditions use PHP. You can also use @elseif and @else.</p><pre style="white-space:pre-wrap">'+esc('@foreach ($users as $user)\n  <p>{{ user.name }}</p>\n@endforeach\n@if (!empty($user))\n  {{ user.name }}\n@endif')+'</pre></details>':'')+
 specialProps(n)+groupProps()+
 (mode()==='view'?btn('preview','eye','Preview page','Preview page'):'')+
 '<p>'+({plugin:'Plugin-wide nodes are included automatically. Mute a node to exclude it. Each active route needs a view.',route:'Connect to a controller or directly to a view.',controller:'Double-click to edit the PHP execution flow.',view:'Connect JavaScript below this view.',start:'Only connected nodes run. Muted steps are skipped.',html:'Use @include:header@, @php:calc@ or @var:message@ to create inputs. Use {{ user.name }} for escaped text without a port.',form:'Connect fields to content in top-to-bottom order. Verify POST requests in your controller.',input:'Add a rule to set up old values and errors. Choose this form in Validate Form in your controller.',output:'Connect page elements here. Higher nodes appear first.'}[n.t]||'')+'</p>';
 colorProperties(n);
}
function info(){
 persist();
 const n=sel(),path=selectedFile();
 $('#paths summary').textContent=path;
 try{const warnings=[],result=compile(project,{warnings});$('#paths div').textContent=[...warnings,...Object.keys(result)].join('\n')}catch(e){$('#paths div').textContent=e.message}
 $('#dock').hidden=!dock;$('#dockSpace').hidden=!dock;
 $('#caption').textContent=n?types[n.t][0]+(mode()==='main'?' · Node JSON':' · Code'):'Node code';
 let language=n?.t==='html'&&mode()==='controller'?'php':n?editorLanguage(n):'plain';
 let code=n?previewSnippet(n):'Select a node to see its code.';
 if(n&&mode()==='main'){
   try{
     const generated=compile(project);
     const target=path;
     if(n.t!=='zipPackage'&&generated[target]){
       language=codeLanguage(target);code=displayFile(generated[target]);$('#caption').textContent=target+' · Generated';
     }
   }catch{}
 }
 paintCode($('#source'),code,language);
 updateDockTools();
}
function updateDockTools(){
 const n=sel();
 $('#dock').classList.toggle('full',maximized&&dock);
 $('#viewport').inert=$('#zoom').inert=$('.path').inert=maximized&&dock;
 $('#docktools').innerHTML=(n?btn('edit','code','Show code','Inspect'):'')+expandCodeButton('source',true)+btn('maximize',maximized?'minus':'window',maximized?'Minimise code':'Maximise code')+btn('dock','close','Hide panel');
}
function draw(){
 $('section').style.setProperty('--accent',types[current()?.t||'plugin'][2]);
 $('#crumb').innerHTML=(scope?btn('home','back','Back to plugin architecture'):'')+btn('home','layers','Plugin architecture','Plugin architecture')+(scope?' / '+esc((methodNow()?'Method':current().t==='functionDef'?'Function':isCallback(current())?types[current().t][0]:labels[mode()])+' · '+summary(current())+(methodNow()?' → '+methodNow().name:'') ):'');
 library();props();info();canvas();
}
function enter(id=''){
 const [parentId,methodId]=id.split(':');
 const parent=find(project,parentId),chain=parent?.methods?.find(m=>m.id===methodId&&m.chain);
 if(chain){if(scope)enter();selectNodes([parent]);draw();return openChain(parent,chain)}
 setInspector(false);const prev=scope.split(':')[0];scope=id;others.clear();maximized=false;selected=scope?root(graphNow()).id:prev||root(project).id;
 if(sel())selected=visibleNode(graphNow(),sel()).id;
 tab=0;wire=null;$('#search').value='';$('#viewport').scrollTo(0,0);zoom=Math.min(1,$('#viewport').clientWidth/(scope?600:805));draw();reveal();
}
function preview(){
 const css=new Set([themeCss(colorsFor(project,current()?.p.look)),viewBaseCss(graphNow())]),js=new Set();
 const {title,head,body}=pageParts(graphNow(),css,js,true);
 const html=`<title>${title}</title><style>${[...css].join('\n')}</style>${head}</head><body>${body}</body></html>`;
 modal('Page preview',`<div id="pagePreview">
   <div id="previewBar">
     <select id="pageWidth" aria-label="Preview width"><option value="">Fit window</option><option value="1080">Desktop · 1080px</option><option value="768">Tablet · 768px</option><option value="390">Phone · 390px</option></select>
     <button id="previewWindow" type="button"></button>
     <button id="previewFull" type="button"></button>
     <button id="previewClose" type="button" title="Close preview" aria-label="Close preview">${icon('close')}</button>
   </div>
   <p id="previewNotice" role="status"></p>
   <p id="previewTip">Static preview · Template loops show sample rows and conditions show the first branch. PHP and scripts are disabled.</p>
   <div id="pageFrame"><iframe title="Page preview" sandbox></iframe></div>
 </div>`);
 const panel=$('#pagePreview'),frame=$('#pageFrame iframe'),dialog=$('dialog');
 const win=$('#previewWindow'),full=$('#previewFull'),notice=$('#previewNotice');
 let expanded=false,busy=false;
 const native=()=>document.fullscreenElement===panel;
 function sync(){
   const active=native(),windowed=expanded&&!active;
   panel.classList.toggle('expandedPreview',expanded);
   win.innerHTML=windowed?icon('shrink')+'Restore':icon('window')+'Window view';
   full.innerHTML=active?icon('shrink')+'Exit full screen':icon('expand')+'Full screen';
   win.title=windowed?'Restore preview dialog':'Fill the browser window';
   full.title=active?'Leave browser full screen':'Fill the entire screen';
   win.disabled=full.disabled=busy;
 }
 // The preview owns only its wrapper. Leaving it preserves an existing canvas full screen.
 async function resizePreview(mode){
   if(busy)return;
   notice.textContent='';
   busy=true;
   try{
     if(mode==='window')expanded=native()||!expanded;
     if(native())await document.exitFullscreen();
     else if(mode==='full'){
       if(!panel.requestFullscreen||document.fullscreenEnabled===false)throw Error();
       await panel.requestFullscreen();
     }
   }catch{
     if(native())notice.textContent='Press Escape to leave full screen.';
     else{expanded=true;notice.textContent='Browser full screen is unavailable. Window view is active.'}
   }finally{busy=false;sync()}
 }
 win.onclick=()=>resizePreview('window');
 full.onclick=()=>resizePreview('full');
 panel.onfullscreenchange=sync;
 $('#previewClose').onclick=async()=>{
   if(busy)return;
   if(native())await resizePreview('full');
   if(!native())dialog.close();
 };
 dialog.oncancel=e=>{
   if(native()||busy){e.preventDefault();return}
   if(expanded){e.preventDefault();resizePreview('window')}
 };
 dialog.onclose=()=>{
   dialog.oncancel=dialog.onclose=null;
   panel.onfullscreenchange=null;
   if(native())document.exitFullscreen().catch(()=>{});
 };
 sync();
 $('#pageWidth').onchange=e=>{const value=e.target.value;frame.style.width=value?value+'px':'100%'};
 frame.srcdoc=`<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; media-src data:">${html.replace(/<\?[\s\S]*?\?>/g,'') }`;
}
function edit(field='code',line=0){
 if(sel()?.t==='pagination')return editPagerParts(sel(),field==='css'?'css':'layout');
 if(['form','input'].includes(sel()?.t))return editControlTemplate(sel(),field);
 if(['html','htmlString','sharedHtml'].includes(sel()?.t)&&['code','css','js'].includes(field)){
   const n=sel(),title={code:'HTML',css:'CSS',js:'JavaScript'}[field];
   modal((n.label||'Custom HTML')+' · '+title,`<textarea id="editor" aria-label="${title}" spellcheck="false"></textarea><p id="problem"></p>${btn('apply','save','Apply edits','Apply edits')}`);
   const area=$('#editor');area.value=n.p[field]||'';
   colorEditor(area,field==='code'?'mixed':field);
   area.focus?.();
   if(line&&area.setSelectionRange){
     const rows=area.value.split('\n'),start=rows.slice(0,line-1).reduce((sum,row)=>sum+row.length+1,0);
     area.setSelectionRange(start,start+(rows[line-1]?.length||0));
     area.scrollTop=Math.max(0,(line-1)*21-area.clientHeight/2);
   }
   $('[data-act=apply]').onclick=()=>{
     if(area.value!==n.p[field]){
       remember();n.p[field]=area.value;
       if(field==='code'&&n.t==='html'){
         const g=graphNow();
         g.edges=g.edges.filter(e=>e.b!==n.id||ports(n).includes(e.port));
       }
     }
     $('dialog').close();draw();
   };
   return;
 }
 const n=sel(),structured=mode()==='controller'&&!['php','folder','start'].includes(n.t)&&
   (dataSpec(n)?.style!=='action'||graphNow().edges.some(e=>e.port!=='in'&&(e.a===n.id||e.b===n.id))),settings=(mode()==='main'&&n.t!=='codeAsset')||mode()==='migration'||n.t==='folder';
 const before=settings?json(n.p):previewSnippet(n),locked=dispatchView(n)||['loop','viewAsset','importHtml','imagePreview','confirmDialog'].includes(n.t)||structured||fixed(n)&&mode()!=='main';
 const hint=n.phpPins?'Edit the PHP block. Keep the variable names used by its input and output ports.':structured?'This node uses named ports. Edit its fields in Properties or use Custom PHP for a free-form block.':locked?'This anchor is managed by the editor.':settings?'Edit node settings as JSON. Use Files to see generated source.':n.t==='codeAsset'?'Edit this look asset.':'Applying edits converts built-in code into a custom block. Removed ports disconnect their wires.';
 modal(types[n.t][0]+' · '+labels[mode()],`<p>${hint}</p><textarea id="editor" spellcheck="false" ${locked?'readonly':''}>${esc(before)}</textarea><p id="problem"></p>${locked?'':btn('apply','save','Apply edits','Apply edits')}`);
 $('#editor').value=before;
 colorEditor($('#editor'),settings?'json':editorLanguage(n));
 if(locked)return;
 $('[data-act=apply]').onclick=()=>{
 const code=$('#editor').value;
 if(code!==before){
   const old=clone(n),g=graphNow(),edges=g.edges,refBefore=refSnapshot(g,n);remember();
   try{
     if(settings)n.p=JSON.parse(code);
     else if(n.t==='codeAsset')n.p.code=code;
     else if(['inline','php','js','html','custom'].includes(n.t))n.p.code=code;
     else {
       const t=({controller:'php',script:'js',view:'html'})[mode()];
       n.t=t;n.p={...types[t][3],code};
     }
     if(mode()==='controller')pruneInputs(g,project);else g.edges=g.edges.filter(e=>(e.b!==n.id&&e.a!==n.id)||canLink(g,mode(),find(g,e.a),find(g,e.b),e.port));
     validate(project);
     if(mode()==='migration')offerModelTables([{n,before:old.p.table}]);
     if(n.t==='look'){
       if(!validFolder(n,n.p.folder))throw Error('Use a unique, valid Look folder.');
       retargetLook(old.p.folder,n.p.folder);
     }
     if(settings)queueMicrotask(()=>reviewReferences(g,n,refBefore));
   }catch(e){Object.assign(n,old);g.edges=edges;$('#problem').textContent=e.message;return}
 }
 $('dialog').close();draw();
 };
}
function selectedFile(){
 const n=current()||sel();
 if(!n)return 'config.json';
 if(n.t==='sharedHtml'){
   const v=nodes(project,'view').find(v=>v.child.nodes.some(a=>a.t==='importHtml'&&a.p.sharedId===n.id));
   if(v)return 'looks/'+v.p.look+'/'+viewFile(v.p.file);
 }
 if(!current()&&sharedHook(n)&&!project.edges.some(e=>e.a===n.id&&isCallback(n)))return 'callbacks.php';
 const sources=project.edges.filter(e=>e.b===n.id).map(e=>find(project,e.a)).filter(x=>x&&!x.mute);
 const active=root(project).p.look;
 const parents=sources.filter(x=>x.t==='view');
 const folder=n.t==='look'?n.p.folder:n.t==='view'?n.p.look:
   sources.find(x=>x.t==='look')?.p.folder??parents.find(x=>x.p.look===active)?.p.look??parents[0]?.p.look??active;
 const base='looks/'+folder+'/';
 return extraPath(n,folder)||({route:'plugin.php',controller:controllerFile(n.p.file),
   view:base+viewFile(n.p.file),script:base+'assets/'+n.p.file+'.js',look:base+'look.json'})[n.t]||'config.json';
}
function lookWarnings(warnings){
 if(!warnings.length)return '';
 return `<div class="lookWarnings" role="alert"><strong>Missing views in some Looks</strong><ul>${warnings.map(w=>'<li>'+esc(w)+'</li>').join('')}</ul>ThunderPHP will skip missing files. If a route has no remaining view, it may show a blank page.</div>`;
}
function exportPlugin(){
 const warnings=[],result=compile(project,{warnings}),id=root(project).p.id;
 const save=()=>download(id+'.zip',zip(result,id));
 if(!warnings.length)return save();
 modal('Compile ZIP',lookWarnings(warnings)+btn('exportAnyway','down','Download ZIP anyway','Download ZIP anyway')+btn('close','close','Cancel','Cancel'));
 $('[data-act=exportAnyway]').onclick=()=>{$('dialog').close();save()};
}
function files(){
 const warnings=[],result=compile(project,{warnings});
 openSourceFinder(result,warnings);
}
function replaceProject(g){
 validate(g);remember();resetConsole();project=g;scope='';enter();$('dialog').close();
}
function action(a){
 const n=sel(),g=graphNow(),id=root(project).p.id;
 if(a.startsWith('expandCode-'))return expandGeneratedCode(a.slice(11));
 if((n?.t==='input'&&a==='inputCss')||(n?.t==='form'&&a==='formCss'))return editControlTemplate(n,'css');
 if(n?.t==='form'&&a==='resetForm'){
   if(confirm('Remove the custom form HTML and CSS? Connected fields, buttons and settings will stay.')){
     remember();delete n.formTemplate;delete n.formCss;draw();
   }
   return;
 }
 if(n?.t==='input'&&a==='resetInput'){
   if(confirm('Remove custom HTML and CSS and restore the responsive input?')){
     remember();delete n.inputTemplate;delete n.inputCss;draw();
   }
   return;
 }
 if(a==='attachView'&&n?.t==='actionListener'&&mode()==='main'){
   let y=n.y+192;
   while(visibleList(g).some(o=>Math.abs(o.x-n.x)<252&&Math.abs(o.y-y)<144))y+=168;
   if(y>=100000||g.nodes.length>=1000)return toast('Make space on this canvas first.');
   const base=n.p.file||'hook-view';
   let file=base,i=2;
   while(nodes(g,'view').some(v=>v.p.file.toLowerCase()===file.toLowerCase()))file=base+'-'+i++;
   remember(true);
   const v=make(g,'view',n.x,y,{file,hook:n.p.hook,priority:n.p.priority,sharedHook:n.p.sharedHook});
   link(g,n,v);wire=null;selectNodes([v]);draw();reveal();popCards([v]);return;
 }
 if(a==='importColumns'&&n?.t==='createTable')return importFormColumns(n);
 if(/^recipe(Export|Import|Delete)/.test(a))return recipeAction(a);
 if(a==='flowMacro'||a==='flowMacroHere')return openFlowMacro(a==='flowMacroHere'?menuPoint:null);
 if(a==='findUsages'&&n)return findUsages(n);
 if(a==='gotoShared'&&n?.t==='importHtml'){
   return focusDebug(['/'+n.p.sharedId]);
 }
 if(a.startsWith('visitImports-')&&n?.t==='sharedHtml'){
   const v=find(project,a.slice(13));
   if(v?.child)return focusDebug(nodes(v.child,'importHtml').filter(i=>i.p.sharedId===n.id).map(i=>v.id+'/'+i.id));
   return;
 }
 if(a==='bulkFind')return batchModal();
 if(a==='fromTable'&&n?.t==='form')return tableFormModal(n);
 if(a==='formMacro'&&n?.t==='form')return batchModal(n);
 if(['expand-code','expand-css','expand-js'].includes(a)&&['html','htmlString','sharedHtml'].includes(n?.t))return edit(a.slice(7));
 if(a==='snippetFromMenu')return openSnippets(null,find(g,menuSnippetId));
 if(a==='snippetForNode')return openSnippets(null,n);
 if(a==='snippets'||a==='snippetsHere')return openSnippets(a==='snippetsHere'?menuPoint:null);
 if(a==='saveSnippet')return saveSnippet(n);
 if(a.startsWith('ruleHelp-'))return ruleHelp(n,Number(a.slice(9)));
 if(a.startsWith('allowField-')&&n?.t==='model'){
   const [prop,key]=a.slice(11).split('-');
   if(!writeLists.includes(prop)||!migrationFields(n).includes(key))return;
   const list=unique(splitList(n.p[prop]));
   remember();n.p[prop]=(list.includes(key)?list.filter(x=>x!==key):[...list,key]).join(', ');
   const scroll=$('#props').scrollTop;draw();$('#props').scrollTop=scroll;return;
 }
 if(a==='modelDefaults'&&n?.t==='model'){remember();addModelDefaults(n);return draw()}
 if(n?.t==='model'&&a==='modelMacro')return openModelMacro(n);
 if(n?.t==='model'&&(a==='newChain'||a.startsWith('chain-')))return openChain(n,n.methods.find(m=>m.id===a.slice(6)));
 if(a==='modelHelp')return modelHelp(n);
 if(a.startsWith('column-'))return columnAction(n,a);
 if(a==='methodHelp')return methodHelp(n);
 if(n?.t==='input'&&(a==='addRule'||a.startsWith('removeRule-')))return ruleAction(n,a);
 if(n?.t==='pagination'&&a==='pagerCss')return editPagerParts(n,'css');
 if(n?.t==='pagination'&&a==='pagerReset'){
   if(confirm('Discard custom pagination HTML and CSS and restore the previous design?')){
     remember();delete n.pagerParts;draw();
   }
   return;
 }
 if(n?.t==='pagination'&&a.startsWith('pickDesign-')){remember();n.p.design=a.slice(11);return draw()}
 if(n?.t==='permissions'&&a==='addPermission'){
   remember();const i=n.p.permissions.push({name:'',slug:'',group:'',description:''})-1;
   draw();$('#props [data-permission="'+i+'"][data-field="name"]').focus?.();return;
 }
 if(n?.t==='permissions'&&a.startsWith('deletePermission-')){
   remember();n.p.permissions.splice(Number(a.split('-')[1]),1);return draw();
 }
 if(a.startsWith('removeColor-')&&n?.t==='look'){
   const k=a.slice(12);if(Object.hasOwn(themes.Iris,k))return;
   remember();delete n.p.colors[k];return draw();
 }
 if(a.startsWith('addInto-')){$('dialog').close();return moveToFolder(a.slice(8))}
 if(a.startsWith('method-'))return enter(n.id+':'+a.slice(7));
 if(a.startsWith('remove-')){remember();n.methods=n.methods.filter(m=>m.id!==a.slice(7));eachPHP(project,child=>pruneInputs(child,project));return draw()}
 switch(a){
 case 'maximize':maximized=!maximized;return updateDockTools();
 case 'motion':
   motionChoice=motionEnabled()?'off':'on';
   try{localStorage.setItem(key+'motion',motionChoice)}catch{}
   canvas();return toast('Node motion '+motionChoice);
 case 'canvasMenu':{
   const target=$('[data-act=canvasMenu]'),pos=target.getBoundingClientRect();
   return contextMenu({target,clientX:pos.left,clientY:pos.top});
 }
 case 'chooseFolder':return chooseFolder();
 case 'newFolderFromSelection':$('dialog').close();return groupSelection();
 case 'newMethod':remember();n.methods.push(newMethod('method'+(n.methods.length+1)));return draw();
 case 'group':return groupSelection();
 case 'toggle':return toggleFolder(n);
 case 'ungroup':return ungroup(selection().length===1?n:null);
 case 'selectAll':selectNodes(visibleList(g));return draw();
 case 'new':return modal('New project','<p>This replaces the current browser draft. Save a JSON copy first if you want to keep it.</p>'+btn('blank','new','Blank project','Blank project')+btn('demo','zap','Example','Hello Thunder example'));
 case 'blank':case 'demo':return replaceProject(starter(a==='demo'));
 case 'open':return $('#file').click();
 case 'save':return download(id+'.thunder.json',json(project));
 case 'debug':return openDebugConsole();
 case 'traceRun':return buildAction(()=>prepareRun(true));
 case 'deleteBuild':return confirmDeleteBuild();
 case 'run':return buildAction(()=>prepareRun());
 case 'compile':return buildAction(exportPlugin);
 case 'files':return buildAction(files);
 case 'edit':if(n)edit();return;
 case 'close':return $('dialog').close();
 case 'home':return enter();
 case 'enter':if(n?.methods?.length)return enter(n.id+':'+n.methods[0].id);if(n?.child)enter(n.id);return;
 case 'preview':return preview();
 case 'expand':case 'libraryCenter':return openLibrary();
 case 'library':return openLibrary(menuPoint);
 case 'windowMode':return toggleFocus('window');
 case 'normalMode':return toggleFocus('normal');
 case 'focus':return toggleFocus();
 case 'hideProperties':return setInspector(false);
 case 'properties':props();setInspector(true);return;
 case 'undo':return undo(historyList,future);
 case 'redo':return undo(future,historyList);
 case 'dock':maximized=false;dock=!dock;break;
 case 'clear':setInspector(false);maximized=false;selectNodes([]);break;
 case 'addColor':return paletteAdd(n);
 case 'palette':return download('palette.json',json(n.p.colors));
 case 'joinAfter':return joinAfter(g,n);
 case 'collapsePHP':return previewCollapse();
 case 'copy':case 'duplicate':case 'paste':case 'pasteHere':return clipboardAction(a);
 case 'recipe':return saveRecipe();
 case 'mute':case 'delete':{
   const list=selection().filter(x=>!fixed(x));
   if(!list.length)return;
   remember();wire=null;
   if(a==='mute')list.filter(x=>x.t!=='folder').forEach(x=>x.mute=!x.mute);
   else{
     for(const folder of list.filter(n=>n.t==='folder'&&n.collapsed)){
       folder.collapsed=false;canvas();reflowFolder(g,folder,false);
     }
     const ids=new Set(list.map(x=>x.id));
     g.nodes=g.nodes.filter(x=>!ids.has(x.id));if(mode()==='main')eachPHP(project,child=>pruneInputs(child,project));
     g.nodes.forEach(x=>{if(ids.has(x.group))delete x.group});
     if(mode()==='controller')pruneInputs(g,project);else g.edges=g.edges.filter(e=>!ids.has(e.a)&&!ids.has(e.b));selectNodes([]);
   }
   break;
 }
 case 'minus':case 'plus':case 'fit':case 'reset':
   zoom=a==='fit'?Math.min(1,$('#viewport').clientWidth/Math.max(...visibleList(g).map(n=>n.x+270)),$('#viewport').clientHeight/Math.max(...visibleList(g).map(n=>n.y+132))):a==='reset'?1:Math.max(.3,Math.min(1.7,zoom+(a==='plus'?.1:-.1)));
   if(a==='fit')$('#viewport').scrollTo(0,0);return canvas();
 case 'help':return modal('Getting started',`<h3>Controller loops</h3><p>For Each reads an iterable. For Loop repeats a count. While checks a condition before each pass. Connect repeated steps to Loop Body and leave the last step free. Empty runs only for zero passes. After Loop continues once. Break exits the nearest loop and Continue skips the rest of one pass. Connect Collect Results inside the body and wire Results to a step after the loop. Use Trace Run for iteration numbers.</p><h3>PHP execution</h3><p>Orange Flow steps run in execution order. Blue Data nodes supply values when needed. Purple Dual nodes support both. A dot on Dual and dimmed flow ports indicate on-demand use. Hover the ports or select a card for details. Connect flow to control when a file write or database change happens.</p><h3>Canvas zoom</h3><p>Right-drag to pan the graph. Right-click without dragging for the canvas menu. Roll the mouse wheel over the graph to zoom around the pointer. Hold Alt for vertical scrolling or Shift for horizontal scrolling. Click the percentage for 100% or use Fit graph.</p><h3>Canvas modes</h3><p>Press W for Window mode with browser controls visible. Press F for full screen. F or Escape returns to the previous layout. Choose Restore editor to leave either mode. Click a card to inspect it. Drag Properties by the header and close it with ×. Right-click for the node library (N), Properties (P), graph navigation, files, saving, running and export. Press Enter in library search to insert the first result.</p><h3>Organise your workspace</h3><p>Drag empty space to select a rectangle. Ctrl or Shift clicks toggle cards. Right-click or use the three dots beside zoom. Choose Add to folder to pick an existing folder, or Group as folder to make a new one. Drag its header to move the contents. Double-click to expand or collapse and make room. Use the star to save a folder or selection with its internal wires in My recipes. Use the square on the code dock to maximise it and the minus to restore.</p><h3>Locate an error</h3><p>Open Files and paste a PHP error or a path with a line number. You can also click a line and choose Go to node. Use Debug → Trace Run for PHP execution, warnings and errors. Debug Log records checkpoints during traced runs. Display Data · dd() stops execution.</p><h3>Build a page</h3><p>Choose New (+) for a blank project or the example. Plugin settings and definitions apply automatically. Connect Route separately to Views and Controllers. Unconnected controllers run globally. Choose the active Look on Plugin and the target Look on each View. Connect scripts to View and assets to Look.</p><p>Click a bottom port and then a top port. Click a wire to disconnect. Double-click a controller, view or script to open it. Click Plugin architecture to return.</p><h3>Build the flow</h3><p>Follow Start for PHP and JavaScript. Gold ports connect execution steps. Blue ports pass values to one or more consumers. On a branch, Next runs after either branch finishes. In a view, connect elements to Page output. Order them vertically. Custom HTML accepts @include:header@, @php:calc@ and @var:message@. Use @var:user.name@ to read a page value with get_val(). Inside a loop the item name takes precedence. Choose a text or number field for display.</p><p>Use Ctrl+C, V, D, Z, Y and S for copy, paste, duplicate, undo, redo and save. Delete removes a node. Escape deselects.</p><p>Save keeps editable JSON. Files shows the generated code. Compile ZIP includes active definitions and connected flows. Review custom code before installation.</p>`);
 default:return;
 }
 draw();
}
$('#file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{replaceProject(JSON.parse(await f.text()))}catch(err){toast('Cannot open project. '+err.message)}
};
$('#search').oninput=library;
const pendingTables=new WeakMap();
$('#props').onkeydown=e=>{
 if(e.key==='Enter'&&e.target.tagName==='INPUT'&&pendingRefs.has(e.target)){
   e.preventDefault();e.target.blur();return;
 }
 if(e.key==='Enter'&&mode()==='migration'&&e.target.dataset.key==='table'){
   e.preventDefault();e.target.blur();return;
 }
 if(e.key==='Enter'&&e.target.dataset.hex!==undefined){
   e.preventDefault();syncPalette(sel(),e.target,true);
 }
};
$('#props').onfocusin=e=>{if(e.target.dataset.hex||e.target.dataset.varKey||e.target.dataset.rule!==undefined||e.target.dataset.permission!==undefined||e.target.id==='nodeLabel'||e.target.dataset.key||e.target.dataset.method)remember()};
$('#props').oninput=e=>{
 const n=sel(),k=e.target.dataset.key,g=graphNow();
 if(mode()==='migration'&&k==='table'&&n&&!pendingTables.has(n))pendingTables.set(n,n.p.table);
 if(n?.t==='look'&&(e.target.dataset.hex!==undefined||e.target.type==='color'))return syncPalette(n,e.target);
 if(e.target.dataset.probe){
   if(e.target.dataset.probe==='watch')n.watch=e.target.value;
   else n.breakpoint=e.target.checked;
   persist();paintDebugCards();return;
 }
 trackRefEdit(g,n,e.target);
 if(e.target.dataset.varKey)return renameVariable(g,n,e.target);
 if(e.target.dataset.rule!==undefined)return updateRule(n,e.target);
 if(e.target.dataset.permission!==undefined)return updatePermission(n,e.target);
 if(e.target.id==='nodeLabel'){n.label=e.target.value;info();canvas();return}
 if(e.target.id==='uploadPackage')return loadPackage(n,e.target.files[0]);
 if(e.target.id==='uploadAsset')return loadAsset(n,e.target.files[0]);
 if(e.target.id==='assign'&&e.target.value){
   return moveToFolder(e.target.value);
 }
 if(e.target.dataset.method){
   const m=n.methods.find(m=>m.id===e.target.dataset.method);
   m[e.target.dataset.field]=e.target.value;info();return;
 }
 if(e.target.id==='preset'&&e.target.value){remember();Object.assign(n.p.colors,themes[e.target.value]);return draw()}
 if(!k)return;
 if(mode()==='controller'&&k==='count')return;
 if(n.t==='look'&&k==='folder'){
   // Commit a complete folder name so typing through another folder can't steal its views.
   return;
 }else{
   if(n.t==='input'&&k==='name'){
     if(n.p.defaultValue==='old.'+n.p.name)n.p.defaultValue='old.'+e.target.value;
     if(n.p.errorKey==='errors.'+n.p.name)n.p.errorKey='errors.'+e.target.value;
     if(n.p.errorKey===n.p.name+'_error')n.p.errorKey=e.target.value+'_error';
     for(const field of ['errorKey','defaultValue'])$('#props [data-key="'+field+'"]').value=n.p[field];
   }
   if(uploadNode(n)&&k==='formats'){
     const checked=new Set(n.p.formats.split(' ').filter(Boolean));
     if(e.target.checked)checked.add(e.target.value);else checked.delete(e.target.value);
     n.p.formats=[...checked].join(' ');
   }else n.p[k]=(uploadNode(n)&&e.target.type==='checkbox')||k==='sharedHook'||k==='showButton'?String(e.target.checked):e.target.value;
   if(uploadNode(n)&&['transform','outputFormat','privateUpload'].includes(k))return draw();
 }
 if(n.t==='model'&&['table',...writeLists].includes(k)){
   for(const prop of writeLists){
     $('#chips-'+prop).innerHTML=fieldChips(n,prop);
     $('#status-'+prop).textContent=fieldStatus(n,prop);
   }
 }
 if(n.t==='functionDef'&&['name','functionFile'].includes(k)){
   $('#fnFile').placeholder=n.p.name+'.php';
   $('#fnPath').textContent=functionFileHint(n);
 }
 if(n.t==='functionDef'&&['name','parameters'].includes(k))$('#fnSignature').textContent=functionPortHint(n);
 if(n.t==='plugin'&&k==='id')$('#props .namespace').textContent=phpNamespace(project);
 if(n.t==='input'&&k==='type')return draw();
 if(k==='showButton'||k==='sharedHook'||k==='displayMode')return draw();
 if(['modelCall','classCall'].includes(n.t)&&k==='instanceMode')return draw();
 if(n.t==='arrayMap'&&k==='mapMode')return draw();
 if(n.t==='importHtml'&&k==='sharedId')return draw();
 if(n.t==='viewAsset'&&['assetId','display'].includes(k))return draw();
 if(n.t==='defaultValue'&&k==='fallbackType')return draw();
 if(n.t==='loop'&&k==='repeat')return draw();
 if(n.t==='loop')$('#props .loopHint').innerHTML=loopHint(n.p);
 if(k==='method'&&dataSpec(n)?.service)$('#props .methodSummary').innerHTML=methodBrief(n);
 if(n.t==='codeAsset'&&k==='filename')refreshAssetLanguage(n);
 if(n.t==='view'&&k==='look'){n.p.pagination='auto';for(const pager of nodes(n.child,'viewPager'))pager.p.template='inherit';return draw()}
 if(calls.includes(n.t)&&k.endsWith('Id')){if(k!=='methodId'&&'methodId' in n.p)n.p.methodId=['modelId','classId'].includes(k)&&n.p[k]?(defaultModelMethod(find(project,n.p[k]))?.id||''):'';pruneInputs(g,project);return draw()}

 if(k==='code'&&(mode()==='view'||n.t==='html'))g.edges=g.edges.filter(edge=>edge.b!==n.id||ports(n).includes(edge.port));
 info();canvas();
};
function retargetLook(old,folder){
 for(const n of project.nodes)if(['plugin','view'].includes(n.t)&&n.p.look===old)n.p.look=folder;
}
function validFolder(n,folder){
 return /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(folder)&&freeFolder(project,folder,n)===folder;
}
$('#props').onchange=e=>{
 finishRefEdit(e.target);
 if(mode()==='migration'&&e.target.dataset.key==='table'){
   const n=sel();
   if(!n||!pendingTables.has(n))return;
   if(!ident(n.p.table)){toast('Use a table name starting with a letter or underscore, followed by letters, digits or underscores.');return}
   const before=pendingTables.get(n);pendingTables.delete(n);
   offerModelTables([{n,before}]);info();canvas();return;
 }
 if(sel()?.t==='look'&&(e.target.dataset.hex!==undefined||e.target.type==='color'))return syncPalette(sel(),e.target,true);
 if(sel()?.t==='createTable'&&e.target.dataset.key==='columns')refreshColumns(sel());
 if(sel()?.t==='look'&&e.target.dataset.key==='folder'&&e.target.type!=='color'){
   const n=sel(),folder=e.target.value.trim();
   if(!validFolder(n,folder)){e.target.value=n.p.folder;return toast('Choose a unique folder starting with a letter. Use letters, numbers, _ or -.')}
   retargetLook(n.p.folder,folder);n.p.folder=folder;e.target.value=folder;info();canvas();return;
 }
 if(mode()==='controller'&&e.target.dataset.key==='count'){
   const n=sel(),min=dataSpec(n).min;
   if(!/^\d+$/.test(e.target.value)||+e.target.value<min||+e.target.value>64){
     e.target.value=n.p.count;return toast('Choose '+min+' to 64 ports.');
   }
   n.p.count=String(Number(e.target.value));pruneInputs(graphNow(),project);info();canvas();return;
 }
 if(e.target.dataset.field==='parameters'||e.target.dataset.key==='parameters'){
   eachPHP(project,g=>pruneInputs(g,project));info();canvas();
 }
};
document.onclick=e=>{
 $('#menu').hidden=true;
 if(ignoreClick)return;
 const target=e.target,b=target.closest('[data-act]'),item=target.closest('[data-add]'),t=target.closest('[data-tab]'),edge=target.closest('[data-edge]'),node=target.closest('[data-node]'),g=graphNow();
 try{
 if(node){
   const id=node.dataset.node;
   if(!target.closest('button')){setInspector(true,e);if(id!==selected)$('#props').scrollTop=0}
   if(!target.closest('button')&&(e.ctrlKey||e.metaKey||e.shiftKey)){
     selectNodes(picked(id)?selection().filter(x=>x.id!==id):[...selection(),find(g,id)]);
     props();info();$$('.node').forEach(c=>c.classList.toggle('chosen',picked(c.dataset.node)));return;
   }
   others.clear();selected=id;
 }
 if(b){if(node){$$('.chosen').forEach(el=>el.classList.remove('chosen'));node.classList.add('chosen');props();info()}return action(b.dataset.act)}
 if(t){tab=+t.dataset.tab;$('#search').value='';return library()}
 if(item)return chooseLibraryItem(item.dataset.add);
 if(edge){
   const connection=g.edges[+edge.dataset.edge];
   const folded=[connection.a,connection.b].map(id=>find(g,id)).some(x=>visibleNode(g,x)!==x);
   if(folded)return toast('Expand the folder before disconnecting its wires.');
   remember();g.edges.splice(+edge.dataset.edge,1);return draw();
 }
 if(node){
   if(target.closest('[data-out]')){
     const k=target.closest('[data-out]').dataset.out||'next';
     wire=wire===selected&&activeSocket===k?null:selected;activeSocket=k;
   }
   else if(target.closest('[data-port]'))return connect(sel(),target.closest('[data-port]').dataset.port);
   else wire=null;
   $$('.chosen').forEach(el=>el.classList.remove('chosen'));node.classList.add('chosen');
   $$('.out').forEach(el=>el.classList.toggle('armed',el.closest('[data-node]').dataset.node===wire&&(el.dataset.out||'next')===activeSocket));
   props();info();library();
 }else if(target.closest('#canvas'))action('clear');
 }catch(err){toast(err.message)}
};
$('#canvas').ondblclick=e=>{
 if(!e.target.closest('[data-node]')||e.target.closest('button'))return;
 if(sel()?.t==='folder')toggleFolder(sel());else action('enter');
};
// Stop native text dragging before it competes with card and marquee drags.
$('#canvas').onselectstart=e=>e.preventDefault();
$('#canvas').onmousedown=e=>{
 if(e.button!==0||e.target.closest('button,input,textarea,select,[contenteditable]'))return;
 e.preventDefault();
 // Preserve the blur/change that commits edits in Properties.
 if($('#props').contains(document.activeElement))document.activeElement.blur();
};
$('#viewport').addEventListener?.('scroll',hideWireTip,{passive:true});
$('#canvas').onpointerdown=e=>{hideWireTip();canvasPointer(e)};
installCanvasMenu(globalThis);
document.onpointerdown=e=>{if(!e.target.closest('#menu'))$('#menu').hidden=true};
$('#viewport').onscroll=()=>$('#menu').hidden=true;
$('#library').ondragstart=e=>{const item=e.target.closest('[data-add]');if(item)e.dataTransfer.setData('application/thunder',item.dataset.add)};
$('#viewport').ondragover=e=>e.preventDefault();
$('#viewport').ondrop=e=>{
 e.preventDefault();const k=e.dataTransfer.getData('application/thunder');if(!k||!$$('[data-add]').some(item=>item.dataset.add===k))return;
 const r=$('#canvas').getBoundingClientRect();add(k,(e.clientX-r.left)/zoom-108,(e.clientY-r.top)/zoom-36,true);
};
document.onkeydown=e=>{
 if($('dialog').open)return;
 if($('#picker').open){
   if(e.key==='Enter'&&e.target===$('#search')){
     const first=$('#library [data-add]');
     if(first){e.preventDefault();chooseLibraryItem(first.dataset.add)}
   }
   return;
 }
 const mod=e.ctrlKey||e.metaKey;
 if(e.target.matches('input,textarea,select')&&!(mod&&e.key==='s'))return;
 if(mod&&e.key.toLowerCase()==='h'&&selection().length){e.preventDefault();return batchModal()}
 if(!mod&&!e.altKey&&!e.repeat){
   const hot={w:'windowMode',f:'focus',n:'libraryCenter',p:focused?'properties':null}[e.key.toLowerCase()];
   if(hot){e.preventDefault();$('#menu').hidden=true;action(hot);return}
 }
 if(e.key==='Escape'&&!$('#menu').hidden){clearPendingMenu();$('#menu').hidden=true;return}
 if(e.key==='Escape'&&focused&&!maximized){
   if(!ownsFullscreen)toggleFocus('normal');
   return;
 }
 if(e.key==='Escape'){clearPendingMenu();$('#menu').hidden=true;if(maximized){action('maximize');return}}
 if(mod&&e.key.toLowerCase()==='c'&&globalThis.getSelection?.()?.isCollapsed===false)return;
 const a=mod?({a:'selectAll',g:'group',c:'copy',v:'paste',d:'duplicate',s:'save',z:e.shiftKey?'redo':'undo',y:'redo'})[e.key.toLowerCase()]:({Delete:'delete',Escape:'clear'})[e.key];
 if(a){e.preventDefault();$('#left').classList.remove('big');action(a)}
};
setupFocusMode();
zoom=Math.min(1,$('#viewport').clientWidth/805);draw();
new ResizeObserver(resizeCanvas).observe($('#viewport'));

// Resolve the destination from exactly the route nodes emitted by the compiler.
function runPlan(g, selectedId) {
 const warnings=[],files=compile(g,{allowEmpty:true,warnings});
 const routes=globals(g).setting('route');
 const route=routes.find(r=>r.id===selectedId)||routes[0];
 const {method,path}=route?.p||{method:'GET',path:'/home'};
 const params=[...new Set([...path.matchAll(/\{(\w+)\}/g)].map(m=>m[1]))];
 return {files,id:root(g).p.id,path,method,params,warnings};
}
function destination(plan,values,base){
 const path=plan.path.replace(/\{(\w+)\}/g,(_,k)=>{
   const v=values[k]?.trim();
   if(!v||/[\/\\]/.test(v)||v==='.'||v==='..')throw Error('Enter one valid URL segment for '+k+'.');
   return encodeURIComponent(v);
 });
 return base.replace(/\/+$/,'')+path;
}
function migrationReport(rows,error=''){
 let applied=0,skipped=0;
 for(const {file,status} of rows){
   const node=nodes(project,'migration').find(n=>extraPath(n)===file);
   const ids=node?['/'+node.id]:[];
   const failed=status==='failed',skip=status==='skipped';
   if(failed)ids.forEach(id=>consoleState.failed.add(id));
   else if(skip)skipped++;
   else applied++;
   const message=failed?error:skip?'Already applied. Thunder skipped this filename. Create a new migration for schema changes.':'Migration applied';
   consoleEvent(failed?'error':skip?'warning':'build',message,ids,file);
 }
 if(!rows.length&&!error)consoleEvent('build','Migrations unchanged · no database work requested');
 paintDebugCards();
 return rows.length?applied+' applied'+(skipped?' · '+skipped+' already applied · see Debug':''):'Migrations unchanged';
}
let running=false,runTab=null;
function availableRunTab(){
 try{return runTab&&!runTab.closed&&runTab.document.body?runTab:null}
 catch{return null} // The previous test may have redirected to a different origin.
}
function prepareRun(trace=false){
 if(running)return toast('A build is already running.');
 const {run,root:base}=document.body.dataset;
 if(!run){
   const reason=run===undefined?'Open the installed plugin at /visual-ide to run a project. The standalone editor can still export a ZIP.':'Run requires a local ThunderPHP session. Open /visual-ide on localhost or 127.0.0.1 with sessions enabled.';
   return modal('Run in ThunderPHP','<p>'+reason+'</p>');
 }
 const plan=runPlan(project,selected);
 const paths=Object.keys(plan.files);
 const migrations=paths.filter(path=>/^migrations\/[^/]+\.php$/.test(path));
 if(migrations.length&&plan.id.toLowerCase()==='all')throw Error('Choose another plugin ID. Thunder reserves all for every plugin.');
 const fields=plan.params.map(k=>'<label>'+esc(k)+'<input required autocomplete="off" name="'+k+'" placeholder="Route value"></label>').join('');
 modal('Run in ThunderPHP',`<form id="runForm">
 <div class="run-target"><b>plugins/${esc(plan.id)}/</b><code>${plan.method} ${esc(plan.path)}</code></div>
 <p class="warning"><strong>Existing files with matching names will be replaced.</strong> Manual changes to those files will be lost. An IDE-generated callbacks.php will be removed if no hooks are shared. Other files will remain in the folder. Run only projects you trust.</p>
 ${migrations.length?`<div class="warning"><strong>Run can change your database.</strong> Thunder will check new or edited migration files for this plugin before opening the route. Pending migrations can change or delete data. Already applied filenames are skipped. Create a new migration for later changes.<pre>${esc(migrations.sort().join('\n'))}</pre></div>`:''}
 ${lookWarnings(plan.warnings)}
 <details><summary>Review ${paths.length} files</summary><pre>${esc(paths.join('\n'))}</pre></details>
 ${fields}
 <label class="traceOption"><input type="checkbox" id="traceRun" ${trace?'checked':''}> Trace PHP execution and collect errors for 15 minutes</label>
 <small>Local session only. Watches, SQL, logs and errors may contain private values. Breakpoints pause for up to 20 seconds per request. Run again without tracing to replace the debug build.</small>
 <p>${plan.method==='POST'?'This submits an empty POST request in the test tab.':'The page will open in the test tab after installation.'} Run reuses the same test tab until you close it.</p>
 <p id="runError" role="alert"></p><button type="button" id="runLocate" hidden>Find error in generated files →</button>
 <div class="run-actions"><button type="button" data-act="deleteBuild">Delete plugin folder…</button><button type="button" data-act="close">Cancel</button><button type="submit" id="confirmRun">${icon('play')}Write files &amp; run</button></div></form>`);
 $('#runForm').onsubmit=async event=>{
   event.preventDefault();
   if(running)return;
   const form=event.currentTarget,error=$('#runError'),confirm=$('#confirmRun'),dialog=$('dialog');
   const locate=$('#runLocate');locate.hidden=true;
   const bundle={};
   let tab,fresh=false,installed=false,url,debugId=null,output=plan.files;
   try{
     if($('#traceRun').checked){debugId=traceId();output=debugFiles(project,debugId,bundle)}
     url=destination(plan,Object.fromEntries(new FormData(form)),base);
     if(new URL(url,location.href).origin!==location.origin)throw Error('Open the IDE at your configured ThunderPHP ROOT URL.');
     tab=availableRunTab();
     if(!tab){
       tab=window.open('about:blank','_blank');
       if(!tab)throw Error('Allow new tabs for this site and try again. No files were written.');
       fresh=true;
       tab.opener=null;
       tab.document.title='Thunder Visual IDE';
       tab.document.body.style.cssText='background:#141624;color:#d3d5f1;font:16px system-ui;padding:8vh';
       tab.document.body.textContent=migrations.length?'Installing '+plan.id+' and checking migrations…':'Building '+plan.id+'…';
     }
     running=true;
     dialog.oncancel=e=>e.preventDefault();
     dialog.querySelectorAll('button').forEach(b=>b.disabled=true);
     confirm.textContent=migrations.length?'Installing and checking migrations…':'Writing files…';error.textContent='';
     const response=await fetch(location.href,{method:'POST',credentials:'same-origin',redirect:'error',
       headers:{'Content-Type':'application/json','X-Thunder-Run':run},
       body:JSON.stringify({overwrite:true,files:output,...(migrations.length?{migrateChanged:true}:{}),...(debugId?{debugId}:{})})});
     const result=await response.json().catch(()=>{throw Error('Unexpected ThunderPHP response. Check the PHP log and POST size limit.')});
     if(!response.ok||!result.ok){
       if(result.migrations?.length)migrationReport(result.migrations,result.error);
       throw Error(result.error||'ThunderPHP could not install the plugin.');
     }
     installed=true;
     startConsoleRun(debugId,plan,bundle.index);
     const status=migrations.length?(Array.isArray(result.migrations)?migrationReport(result.migrations):'Migration status unavailable · update the IDE runner') : '';
     if(tab.closed)throw Error('The test tab was closed.');
     if(plan.method==='POST'){
       const post=tab.document.createElement('form');
       post.method='POST';post.action=new URL(url,location.href).href;
       tab.document.body.append(post);
       try{post.submit()}finally{post.remove()}
     }else tab.location.replace(new URL(url,location.href).href);
     runTab=tab;
     try{tab.focus()}catch{}
     dialog.close();toast('Installed '+plan.id+' · '+paths.length+' files'+(status?' · '+status:''));
   }catch(e){
     if(fresh&&tab&&!tab.closed)tab.close();
     if(e.cards?.length){reportBuildError(e);return}
     error.textContent=(installed?'Files were written. Open '+url+' manually. ':'')+e.message;
     try{
       const hit=errorLocation(e.message,paths);
       if(hit.paths.length===1){
         const origins=(bundle.index||sourceIndex(project,plan.files)).lookup(hit.paths[0],hit.line);
         e.installer=true;e.cards=origins.map(o=>o.node);
         reportBuildError(e);
         return;
       }
       locate.hidden=false;
       locate.onclick=()=>openSourceFinder(plan.files,plan.warnings,e.message);
     }catch{consoleEvent('error',e.message)}
   }finally{
     running=false;dialog.oncancel=null;
     dialog.querySelectorAll('button').forEach(b=>b.disabled=false);
     confirm.textContent='Write files & run';
   }
 };
}

// CSS zoom scales the existing cards and SVG together. Keep the graph point
// under the pointer fixed, subject to the viewport's native scroll limits.
let wheelFrame=0,wheelTarget=0;
function canvasWheel(e){
 if(e.altKey||e.shiftKey||!e.deltaY||document.onpointermove||e.buttons||$('#viewport').inert)return;
 e.preventDefault();
 const view=$('#viewport'),el=$('#canvas'),old=zoom;
 const pixels=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?view.clientHeight:1);
 const minimum=Math.min(.3,old);
 wheelTarget=Math.max(minimum,Math.min(1.7,(wheelFrame?wheelTarget:old)*Math.exp(-Math.max(-180,Math.min(180,pixels))*.0012)));
 if(wheelFrame)cancelAnimationFrame(wheelFrame);
 const id=scope;
 wheelFrame=requestAnimationFrame(()=>{
   wheelFrame=0;
   if(scope!==id||zoom!==old||view.inert||document.onpointermove||old===wheelTarget)return;
   const rect=el.getBoundingClientRect(),ratio=wheelTarget/old-1;
   const left=view.scrollLeft+(e.clientX-rect.left)*ratio;
   const top=view.scrollTop+(e.clientY-rect.top)*ratio;
   el.style.zoom=zoom=wheelTarget;
   resizeCanvas();
   view.scrollLeft=left;view.scrollTop=top;
   $('#zoom [data-act="reset"]').textContent=Math.round(zoom*100)+'%';
 });
}
$('#viewport').addEventListener?.('wheel',canvasWheel,{passive:false});

function confirmDeleteBuild(){
 if(running)return toast('Wait for the current operation to finish.');
 const run=document.body?.dataset?.run,id=root(project).p.id;
 if(!run)return modal('Delete plugin folder','<p>Open the installed IDE at /visual-ide on localhost to manage generated plugin folders. Compile ZIP always exports a fresh set of files.</p>');
 if(!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(id)||id.toLowerCase()==='thunder-visual-ide')return toast('Choose a valid project plugin ID first.');
 const target='plugins/'+id+'/';
 modal('Delete plugin folder','<form id="removeBuild">'+
   '<p class="warning"><strong>Permanently delete '+esc(target)+' and everything inside it?</strong></p>'+
   '<p>This includes renamed files, manual edits, uploads and any other files in this folder. Back up anything you need first. This cannot be undone.</p>'+
   '<p>Your IDE project, database and migration history stay intact. Use Run afterwards to recreate the folder from this project.</p>'+
   '<label>Type <strong>'+esc(id)+'</strong> to confirm<input id="deleteId" autocomplete="off" spellcheck="false" required></label>'+
   '<p id="deleteError" role="alert"></p><div class="run-actions"><button type="button" data-act="close">Cancel</button>'+
   '<button id="deleteConfirm" type="submit" disabled>Delete folder permanently</button></div></form>');
 const field=$('#deleteId'),button=$('#deleteConfirm'),dialog=$('dialog'),error=$('#deleteError');
 field.oninput=()=>button.disabled=running||field.value!==id;
 $('#removeBuild').onsubmit=async event=>{
   event.preventDefault();
   if(running||field.value!==id||root(project).p.id!==id)return;
   running=true;dialog.oncancel=e=>e.preventDefault();
   const controls=dialog.querySelectorAll('button,input');
   controls.forEach(el=>el.disabled=true);
   error.textContent='';button.textContent='Deleting…';
   try{
     const response=await fetch(location.href,{method:'POST',credentials:'same-origin',redirect:'error',
       headers:{'Content-Type':'application/json','X-Thunder-Run':run},
       body:JSON.stringify({deleteBuild:id,confirmId:field.value})});
     const result=await response.json();
     if(!response.ok||!result.ok||result.deleted!==id)throw Error(result.error||'Could not confirm deletion. Check the plugin folder.');
     dialog.close();toast('Deleted '+target+' · Use Run to rebuild');
   }catch(e){error.textContent=e.message}
   finally{
     running=false;dialog.oncancel=null;controls.forEach(el=>el.disabled=false);
     field.value='';button.disabled=true;button.textContent='Delete folder permanently';
   }
 };
 field.focus();
}

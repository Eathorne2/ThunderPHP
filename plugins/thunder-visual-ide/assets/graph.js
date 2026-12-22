'use strict';
const types = {
 plugin:['Plugin','zap','#7353dd',{name:'Hello Thunder',id:'hello-thunder',author:'',version:'1.0.0',description:'My first ThunderPHP plugin',look:'main'}],
 look:['Look','layers','#1589a6',{folder:'main',colors:{}}],
 theme:['Theme colors','palette','#de6088',{primary:'#7353dd',background:'#f3f5ff',surface:'#ffffff',text:'#242341',secondary:'#1589a6',accent:'#de6088',border:'#ccd2e7'}],
 route:['Route','fork','#d67b25',{path:'/hello',method:'GET',routeName:''}],
 controller:['Controller','braces','#2788d4',{file:'hello',hookVariable:'data',priority:'10'}],
 view:['View','window','#109879',{file:'welcome',look:'main',hook:'view',priority:'10',layout:'auto',unwired:'global'}],
 script:['JavaScript','bolt','#ba7c12',{file:'welcome'}],
 start:['Start','play','#308b72',{}],
 value:['Set value','box','#307fd2',{key:'message',value:'Hello, Thunder!'}],
 param:['Route parameter','fork','#8a5acc',{key:'slug'}],
 query:['Database query','layers','#1a9694',{key:'posts',sql:'SELECT * FROM posts LIMIT 10'}],
 php:['Custom PHP','code','#6758cc',{code:"// Write PHP without opening tags\n"}],
 output:['Page output','window','#0b9879',{title:'Welcome'}],
 html:['Custom HTML','code','#7555db',{code:'<article>\n  @include:header@\n  <p>@var:message@</p>\n</article>',css:'',js:''}],
 heading:['Heading','type','#248ac5',{text:'Welcome',level:'h1',class:'',style:''}],
 text:['Paragraph','type','#5772cd',{text:'Write something here.',class:'',style:''}],
 form:['Form','window','#17978f',{action:'',method:'GET',class:'',enctype:'auto',showButton:'true',button:'Submit'}],
 input:['Input','box','#d97944',{label:'First name',name:'firstname',class:'',type:'text',rows:'4',defaultValue:'',errorKey:'firstname_error'}],
 custom:['Custom input','code','#c55a91',{code:'<label>Email <input name="email" type="email"></label>'}],
 viewString:['String','box','#3387bf',{text:'Hello'}],
 variable:['Variable','box','#3387bf',{key:'message'}],
 viewAction:['Run Action Hook','play','#128c80',{hook:'customers.get',payload:''}],
 viewFilter:['Run Filter Hook','fork','#8252c2',{hook:'customers.title',payload:'',displayMode:'escape',resultName:'filtered'}],
 inline:['Inline PHP','braces','#556acd',{code:'echo date("Y");'}],
 js:['Custom JavaScript','code','#b57b16',{code:"console.log('Hello Thunder');"}],
 event:['Click listener','play','#ca6446',{selector:'#hello',code:"alert('Hello!');"}],
 log:['Console log','type','#9360c0',{message:'Page ready'}]
};
const callbackTypes=['controller','actionListener','filterListener'];
const isCallback=n=>callbackTypes.includes(n?.t);
const modes={main:['route','controller','view','script','look'],controller:['value','param','query','php'],view:['html','heading','text','form','input','custom','variable','viewString','inline','viewAction','viewFilter'],script:['event','log','js']};
const labels={main:'Plugin architecture',controller:'Controller',view:'View builder',script:'JavaScript'};
Object.assign(types.theme[3],{danger:'#b4233f',warning:'#a95a00',success:'#137347'});
const themes={Iris:types.theme[3],Forest:{danger:'#b71e42',warning:'#935400',success:'#12683c',primary:'#147658',background:'#edf7ef',surface:'#ffffff',text:'#16372e',secondary:'#457457',accent:'#d99233',border:'#b7d9c2'},Midnight:{danger:'#ff92a7',warning:'#ffd078',success:'#62e4a6',primary:'#8860df',background:'#14172c',surface:'#272945',text:'#f5f5ff',secondary:'#6296ed',accent:'#58d8ae',border:'#474d69'}};
const clone=x=>JSON.parse(JSON.stringify(x));
const uid=()=>Math.random().toString(36).slice(2,12);
const nodes=(g,t)=>g.nodes.filter(n=>n.t===t);
const find=(g,id)=>g.nodes.find(n=>n.id===id);
const root=g=>g.nodes.find(n=>fixed(n));
const pluginWide=new Set(['zipPackage','look','theme','route','classDef','functionDef','permissions','migration','model','routeScope']);
const fixed=n=>['plugin','start','output'].includes(n.t);
const graph=()=>({nodes:[],edges:[]});
function make(g,t,x,y,p={}){
 const n={id:uid(),t,x,y,p:{...types[t][3],...p}};
 if(t==='input')n.p.validation=clone(p.validation||[]);
 if(t==='pagination'&&!p.file)n.p.file='buttons'+(nodes(g,t).length?'-'+(nodes(g,t).length+1):'');
 if(t==='look'){
   n.p.colors={...themes.Iris,...p.colors};
   if(!p.folder)n.p.folder=freeFolder(g,'main');
 }
 if(t==='view'&&!p.look)n.p.look=defaultLook(g);
 if(subMode(t)){
   n.child=graph();
   make(n.child,t==='view'?'output':'start',192,t==='view'?480:48);
 }
 if(t==='permissions')n.p.permissions=permissionRows(n.p.permissions);
 initDefinition(n);g.nodes.push(n);return n;
}
const link=(g,a,b,port='in',out='next')=>g.edges.push({a:a.id,b:b.id,port,...(out==='next'?{}:{out})});
function starter(demo=true){
 const g=graph();g.format='thunder-studio-1';
 make(g,'plugin',288,48,demo?{}:{name:'New plugin',id:'new-plugin'});
 make(g,'look',24,192);
 if(!demo)return g;
 const r=make(g,'route',288,192),c=make(g,'controller',24,384),v=make(g,'view',552,384),s=make(g,'script',552,552);
 link(g,r,c);link(g,r,v);link(g,v,s);
 link(c.child,root(c.child),make(c.child,'value',192,192));
 const h=v.child;
 const card=make(h,'html',192,240,{code:'<article class="welcome">\n  @include:header@\n  <p>@var:message@</p>\n  <button id="hello">Say hello</button>\n</article>',css:'.welcome {text-align:center; padding:3rem; background:var(--surface);border-radius:22px}'});
 link(h,make(h,'heading',48,48,{text:'My first plugin'}),card,'include:header');
 link(h,make(h,'variable',336,48),card,'var:message');
 link(h,card,root(h),'content');
 link(s.child,root(s.child),make(s.child,'event',192,192));return g;
}
const slotRE=/@(include|php|var):([a-zA-Z_]\w*(?:\.[\w-]+)*)@/g;
function ports(n,ctx){
 if(n.t==='importHtml')return importPorts(n,ctx||project);
 if(['confirmDialog','imagePreview'].includes(n.t))return ['content'];
 if(n.t==='folder'||pluginWide.has(n.t))return [];
 if(dispatchView(n))return ['data'];
 if(n.t==='output')return ['title','head','content'];
 if(n.t==='form')return ['content','buttons'];
 if(n.t==='loop')return ['content'];
 if(['html','custom'].includes(n.t))return [...new Set([...n.p.code.matchAll(slotRE)].map(m=>m[1]+':'+m[2]))];
 return ['plugin','start','viewAsset','viewPager','input','heading','variable','viewString','text','inline'].includes(n.t)?[]:['in'];
}
// Architecture paths may converge, but each route still resolves to one page.
const sharedInput=(mode,n)=>mode==='main'&&[...callbackTypes,'view','script'].includes(n?.t);
function canLink(g,mode,a,b,port,ctx){
 if(!a||!b||a.t==='folder'||a===b||!ports(b,ctx).includes(port))return false;
 if(mode==='main')return ({look:['asset','codeAsset','pagination','sharedHtml'],route:[...callbackTypes,'view'],controller:['view'],actionListener:['view'],view:['script']})[a.t]?.includes(b.t);
 if(mode==='view'){
   if(a.t==='output')return false;
   if(dispatchView(b))return ['variable','viewString'].includes(a.t);
   if(dispatchView(a))return port==='head'||port==='content'||port.startsWith('include:')||port.startsWith('php:');
   if(b.t==='output'&&port==='title')return ['variable','viewString'].includes(a.t);
   if(b.t==='output'&&port==='head')return ['html','inline','importHtml'].includes(a.t);
   if(port.startsWith('var:'))return ['variable','viewString'].includes(a.t);
   if(port.startsWith('php:'))return a.t==='inline';
   return true;
 }
 return b.t!=='start';
}
// Automatic layout must not change the HTML or form field order.
function ordered(g,b,port){
 return g.edges.filter(e=>e.b===b.id&&e.port===port).map(e=>find(g,e.a)).sort((a,b)=>{
   const p=a.orderPos||a,q=b.orderPos||b;
   return p.y-q.y||p.x-q.x;
 });
}
function freeFolder(g,base,except){
 const inUse=f=>nodes(g,'look').some(n=>n!==except&&n.p.folder.toLowerCase()===f.toLowerCase());
 if(!inUse(base))return base;
 let i=2;while(inUse(base+'-'+i))i++;
 return base+'-'+i;
}
function defaultLook(g){
 const looks=nodes(g,'look').filter(activeDefinition);
 return looks.find(l=>l.p.folder==='main')?.p.folder??looks[0]?.p.folder??'main';
}
function upgradeArchitecture(g){
 const plugin=root(g),legacy=nodes(g,'theme');
 if(plugin.p.look!==undefined&&!legacy.length)return;
 if(!nodes(g,'look').length)make(g,'look',24,192);
 const colors=legacy.find(n=>!n.mute)?.p;
 for(const l of nodes(g,'look'))l.p.colors??={...themes.Iris,...colors};
 plugin.p.look??=defaultLook(g);
 for(const v of nodes(g,'view'))v.p.look??=plugin.p.look;
 // Expand each old controller-to-view edge for every route that used it.
 const old=g.edges.filter(e=>find(g,e.a)?.t==='controller'&&find(g,e.b)?.t==='view');
 g.edges=g.edges.filter(e=>!old.includes(e)&&!legacy.some(n=>e.a===n.id||e.b===n.id));
 for(const edge of old)for(const r of nodes(g,'route')){
   if(g.edges.some(e=>e.a===r.id&&e.b===edge.a)&&!g.edges.some(e=>e.a===r.id&&e.b===edge.b))
     link(g,r,find(g,edge.b));
 }
 g.nodes=g.nodes.filter(n=>n.t!=='theme');
}
function validate(g,mode='main',ctx=g){
 if(!g||!Array.isArray(g.nodes)||!Array.isArray(g.edges)||g.nodes.length>1000||mode==='main'&&g.format!=='thunder-studio-1')throw Error('Invalid project format.');
 verifyVariableMap(g);
 if(g.phpBase!==undefined&&(!Number.isSafeInteger(g.phpBase)||g.phpBase<1||g.phpBase>1e12))throw Error('Invalid PHP numbering.');
 const anchor=mode==='main'?'plugin':mode==='view'?'output':'start';
 if(nodes(g,anchor).length!==1)throw Error('Missing or duplicate '+anchor);
 if(mode==='main')upgradeArchitecture(g);
 const ids=new Set();
 for(const n of g.nodes){
   if(![anchor,...modes[mode]].includes(n.t)||!/^[a-z0-9]+$/.test(n.id)||typeof n.id!=='string'||ids.has(n.id)||![n.x,n.y].every(v=>Number.isFinite(v)&&v>=0&&v<100000)||fixed(n)&&n.mute)throw Error('Invalid node');
   if(n.orderPos&&(!Number.isFinite(n.orderPos.x)||!Number.isFinite(n.orderPos.y)))throw Error('Invalid view order.');
   ids.add(n.id);
   try{
   verifyVariableMap(n);
   if(n.phpIndex!==undefined&&(!Number.isSafeInteger(n.phpIndex)||n.phpIndex<1||n.phpIndex>1e12))throw Error('Invalid PHP node number.');
   if(n.phpPins!==undefined){
     const p=n.phpPins;
     if(mode!=='controller'||n.t!=='php'||!p||!Number.isSafeInteger(p.count)||p.count<2||
       typeof p.end!=='boolean'||typeof p.lazy!=='boolean'||![p.inputs,p.outputs].every(list=>Array.isArray(list)&&list.every(v=>typeof v==='string'&&/^\$[a-zA-Z_]\w*$/.test(v)&&phpVariable(v)===v)))
       throw Error('Invalid collapsed PHP ports.');
   }
   if(n.watch!==undefined&&(typeof n.watch!=='string'||n.watch.length>300)||n.breakpoint!==undefined&&typeof n.breakpoint!=='boolean')throw Error('Invalid debugging options.');
   const fields=Object.keys(types[n.t][3]);
   if(n.label!==undefined&&typeof n.label!=='string')throw Error('Invalid card name.');
   if(n.t==='model')upgradeWriteLists(n.p);
   if(['modelCall','classCall'].includes(n.t)){
     // Older explicitly named constructors may be referenced in handwritten PHP.
     n.p.instanceMode??=n.variables?.instance?.trim()?'fresh':'shared';
     if(!['shared','fresh'].includes(n.p.instanceMode))throw Error('Choose a valid model or class instance mode.');
   }
   if(['actionListener','filterListener','view'].includes(n.t)){
     n.p.sharedHook??='false';
     if(!['true','false'].includes(n.p.sharedHook))throw Error('Invalid callback visibility.');
   }
   if(n.t==='heading'||n.t==='text'){n.p.class??='';n.p.style??=''}
   if(n.t==='functionDef')n.p.functionFile??='';
   if(n.t==='route')n.p.routeName??='';
   if(n.t==='view'){n.p.pagination??='auto';n.p.hook??='view';n.p.priority??='10';n.p.layout??='auto';n.p.unwired??='global';if(!['global','file'].includes(n.p.unwired))throw Error('Invalid unconnected View setting.')}
   if(n.t==='push')n.p.key??='';
   if(['uploadImage','uploadFile'].includes(n.t)&&Object.hasOwn(n.p,'storageArea')){
     const p=n.p;
     p.storage=p.uploadFolder??('uploads/'+p.folder);
     p.privateUpload=p.storageArea==='private'?'true':'false';
     delete p.uploadFolder;delete p.folder;delete p.storageArea;
   }
   if(n.t==='uploadImage')n.p.outputFormat??='source';
   if(n.t==='pager')n.p.pageKey??='';
   if(n.t==='input'||n.t==='form')n.p.class??='';
   if(n.t==='form'){
     if(n.formTemplate!==undefined)inspectForm(n.formTemplate);
     if(n.formCss!==undefined&&(typeof n.formCss!=='string'||/<\/style\b/i.test(n.formCss)))throw Error('Invalid form CSS.');
     n.p.enctype??='auto';n.p.showButton??='true';
     if(!['auto','multipart/form-data'].includes(n.p.enctype)||!['true','false'].includes(n.p.showButton))throw Error('Invalid form settings.');
   }
   if(n.t==='pagination'&&n.pagerParts!==undefined)checkPagerParts(n.pagerParts);
   if(n.t==='input')checkFieldRules(n);
   if(isCallback(n)){n.p.hookVariable??='data';n.p.priority??='10'}
   if(n.t==='look'){
     const colors=n.p.colors;
     if(!colors||Array.isArray(colors)||typeof colors!=='object')throw Error('Invalid Look colors.');
     const base=Object.values(themes).find(t=>t.background===colors.background)||themes.Iris;
     for(const k of Object.keys(themes.Iris))colors[k]??=base[k];
     for(const [k,v] of Object.entries(colors))if(!validColorName(k)||typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))throw Error('Invalid palette variable.');
   }
   if(n.t==='permissions')n.p.permissions=permissionRows(n.p.permissions);
   if((Object.keys(n.p).length!==fields.length)||fields.some(k=>k!=='permissions'&&!(k==='validation'&&n.t==='input')&&!(k==='colors'&&n.t==='look')&&typeof n.p[k]!=='string'))throw Error('Invalid properties');
   if(n.t==='heading'&&!/^h[1-4]$/.test(n.p.level))throw Error('Invalid heading level');
   if(n.t==='form'&&!['GET','POST'].includes(n.p.method))throw Error('Invalid form method');
   verifyExtras(g,n,ctx);
   if(mode==='main'&&subMode(n.t))validate(n.child,subMode(n.t),ctx);
   else if(n.child)throw Error('Unexpected subgraph');
   }catch(e){if(!e.cards?.length)e.cards=[n];throw e}
 }
 // Previous project files stored explicit links from Plugin. Keep all other edges intact.
 if(mode==='main'){
   const plugin=root(g);
   if(g.edges.some(e=>e.a===plugin.id))g.edges=g.edges.filter(e=>e.a!==plugin.id||!pluginWide.has(find(g,e.b)?.t));
 }
 const seen=new Set(),active=new Set(),occupied=new Set();
 if(mode==='controller'){
   // Old Return blocks could have an unreachable successor. Keep the cards.
   if(g.edges.some(e=>e.port==='in'&&find(g,e.a)?.t==='returnValue'))
     g.edges=g.edges.filter(e=>e.port!=='in'||find(g,e.a)?.t!=='returnValue');
   validateController(g,ctx);
 }
 else for(const e of g.edges){
   const key=mode==='view'?e.a:sharedInput(mode,find(g,e.b))?'link:'+e.a+':'+e.b:e.b;
   if(!canLink(g,mode,find(g,e.a),find(g,e.b),e.port,ctx)||occupied.has(key))throw buildFailure('Invalid connection.',find(g,e.a),find(g,e.b));
   if(mode==='view'&&e.port==='title'){
     if(occupied.has('page:title'))throw buildFailure('Connect only one title source.',find(g,e.b));
     occupied.add('page:title');
   }
   occupied.add(key);
   if(mode!=='view'&&!(mode==='main'&&fanOut(find(g,e.a)))){
     if(occupied.has('out:'+e.a))throw Error('Duplicate output');
     occupied.add('out:'+e.a);
   }
 }
 function visit(id){
   if(active.has(id))throw Error('Circular connections are not allowed.');
   if(seen.has(id))return;
   active.add(id);g.edges.filter(e=>e.a===id).forEach(e=>visit(e.b));active.delete(id);seen.add(id);
 }
 g.nodes.forEach(n=>visit(n.id));
}

'use strict';
function buildFailure(message,...cards){
 return Object.assign(Error(message),{cards:[...new Set(cards.filter(Boolean))]});
}
function buildAt(node,fn){
 try{return fn()}catch(e){if(!e.cards?.length&&node)e.cards=[node];throw e}
}
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const quote=s=>"'"+s.replaceAll('\\','\\\\').replaceAll("'","\\'")+"'";
const json=o=>JSON.stringify(o,null,4);
const guard="<?php\ndefined('ROOTPATH') or die('Direct script access denied');\n\n";
const fieldPaths=path=>'get_val('+quote(path)+')';
const safeOutput=expr=>'<?=esc('+expr+')?>';
const readValue=(path,fallback='')=>safeOutput(fieldPaths(path)+(fallback?' ?? '+quote(fallback):''));
const themeCss=p=>':root {\n'+Object.entries(p).map(([k,v])=>'  --'+k+': '+v+';').join('\n')+'\n}';
const baseCss=`body {font: 17px/1.5 system-ui; margin: 6vh auto; width: min(90%, 1000px); background: var(--background); color: var(--text)}
form {background:var(--surface); padding:2rem; border-radius:1rem}
.tv-fields {display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); column-gap:clamp(4px,1.2vw,14px); align-items:start}
.tv-fields > * {grid-column:1 / -1; min-width:0; overflow-wrap:anywhere}
.tv-fields > .tv-input {grid-column:span var(--tv-phone,12)}
.tv-fields input {min-width:0; max-width:100%}
.tv-fields input[type=hidden] {display:none}
@media (min-width:600px) {.tv-fields > .tv-input {grid-column:span var(--tv-tablet,12)}}
@media (min-width:900px) {.tv-fields > .tv-input {grid-column:span var(--tv-desktop,12)}}
@media (max-width:599px) {form:has(> .tv-fields) {padding:1rem}}
.tv-field-error {color:var(--danger)}
label, input, small {display:block; margin:.5rem 0}
input, button {font:inherit; border-radius:.55rem; padding:.6rem 1rem}
input {box-sizing:border-box; width:100%; border:1px solid var(--border); background:var(--surface); color:var(--text)}
button {cursor:pointer; border:0; background:var(--primary); color:var(--surface)}`;
function hasCustomFields(g){
 return g.nodes.some(n=>!n.mute&&(n.t==='input'&&n.inputTemplate||n.t==='form'&&n.formTemplate));
}
function viewBaseCss(g){
 if(!hasCustomFields(g))return baseCss;
 const base=g.nodes.some(n=>n.t==='form'&&n.formTemplate&&!n.mute)?baseCss.replace('form {','form:not([data-tv-custom]) {').replace('form:has','form:not([data-tv-custom]):has'):baseCss;
 return base.replace('label, input, small {','.tv-input, .tv-input input, .tv-input small {')
   .replace('input, button {','.tv-input input, .tv-submit {')
   .replace('\ninput {','\n.tv-input input {').replace('\nbutton {','\n.tv-submit {')
   .replaceAll('.tv-fields input','.tv-fields .tv-input input');
}
function snippet(n,context=project){
 if(calls.includes(n.t))return callSource(n,context);
 if(n.t==='returnValue')return 'return '+n.p.expression+';';
 if(modes.migration.includes(n.t)&&n.t!=='folder')return '// up\n'+migrationStep(n,'up')+'\n\n// down\n'+migrationStep(n,'down');
 const p=n.p;
 switch(n.t){
 case 'start':return '// Execution starts here';
 case 'output':return '<body>\n@include:content@\n</body>';
 case 'value':return `set_value([${quote(p.key)} => ${quote(p.value)}]);`;
 case 'param':return `set_value([${quote(p.key)} => get_param(${quote(p.key)})]);`;
 case 'query':return `$db = new \\Core\\Database;\nset_value([${quote(p.key)} => $db->query(${quote(p.sql)})]);`;
 case 'heading':case 'text':{
   const tag=n.t==='heading'?p.level:'p';
   const style=p.style?.trim()?' style="'+esc(p.style.trim())+'"':'';
   return '<'+tag+classAttribute(p)+style+'>'+esc(p.text)+'</'+tag+'>';
 }
 case 'form':return n.formTemplate?customFormMarkup(n):formMarkup(p);
 case 'input':return inputMarkup(p,n);
 case 'viewPager':return pagerMarkup(n,context,current(),new Set(),false);
 case 'viewString':return esc(p.text);
 case 'variable':return viewValue(p.key,new Map(),false);
 case 'log':return 'console.log('+JSON.stringify(p.message)+');';
 case 'event':return `document.querySelector(${JSON.stringify(p.selector)})?.addEventListener('click', () => {\n${p.code}\n});`;
 default:return p.code??json(p);
 }
}
function flow(g,context=project,hook='data'){
 if(!g.nodes.some(n=>['event','log','js'].includes(n.t)))return controllerSource(g,context,hook);
 let n=root(g),parts=[];
 while(n){
   if(!n.mute&&n.t!=='start')parts.push(sourceSpan(n,buildAt(n,()=>snippet(n,context))));
   n=find(g,g.edges.find(e=>e.a===n.id)?.b);
 }
 return parts.join('\n\n')+'\n';
}
function pageParts(g,css,js,preview=false,ctx=project,view=current()){
 const output=root(g),fallback=output.p.title;
 const variable=ordered(g,output,'title').find(n=>!n.mute);
 let title=esc(fallback);
 if(variable?.t==='viewString')title=sourceSpan(variable,esc(variable.p.text));
 else if(variable){
   const path=variable.p.key;
   title=sourceSpan(variable,buildAt(variable,()=>preview?viewValue(path,new Map(),true):
     safeOutput(viewExpression(path,new Map())+' ?? '+quote(fallback))));
 }
 const render=n=>renderView(g,css,js,preview,ctx,view,n);
 const head=ordered(g,output,'head').filter(n=>!n.mute).map(render).filter(Boolean).join('\n');
 return {title:sourceSpan(output,title),head,body:render(output)};
}
const dispatchView=n=>['viewAction','viewFilter'].includes(n?.t);
const filterModes=[['escape','Display escaped text'],['store','Save to PHP variable'],['html','Display trusted HTML']];
function dispatchSource(g,n,scope,preview){
 const {hook,payload,displayMode,resultName}=n.p;
 if(!hook.trim()||/[\x00-\x1f]/.test(hook))throw Error('Enter a hook name.');
 if(preview)return '<span>['+esc(types[n.t][0])+' · '+esc(hook)+']</span>';
 const input=ordered(g,n,'data').find(x=>!x.mute);
 const value=input?.t==='viewString'?quote(input.p.text):input?viewExpression(input.p.key,scope):payload.trim();
 if(n.t==='viewAction')return '<?php do_action('+quote(hook.trim())+(value?', '+value:'')+'); ?>';
 const call='do_filter('+quote(hook.trim())+', '+(value||"''")+')';
 if(displayMode==='store')return '<?php '+phpVariable(resultName)+' = '+call+'; ?>';
 if(displayMode==='html')return '<?='+call+'?>';
 if(displayMode!=='escape')throw Error('Choose a filter output format.');
 return safeOutput(call);
}
function renderView(g,css,js,preview=false,ctx=project,view=nodes(ctx,'view').find(v=>v.child===g),entry=root(g)){
 let previewBudget=500;
 const valueFor=(path,scope)=>viewValue(path,scope,preview);
 function render(n,scope=new Map()){
   return sourceSpan(n,buildAt(n,()=>renderNode(n,scope)),n.t==='html'?'code':'');
 }
 function renderNode(n,scope){
   if(n.mute)return '';
   if(n.p.css)collectSource(css,n.p.css,n,'css');
   if(n.p.js)collectSource(js,n.p.js,n,'js');
   if(dispatchView(n))return dispatchSource(g,n,scope,preview);
   if(n.t==='input'&&n.inputTemplate){
     if(n.inputCss)collectSource(css,n.inputCss,n,'css');
     return inputMarkup(n.p,n,preview);
   }
   if(n.t==='input'&&n.p.type==='textarea')css.add('.tv-input > textarea {display:block;box-sizing:border-box;width:100%;min-width:0;resize:vertical;margin:.5rem 0;padding:.6rem 1rem;font:inherit;border:1px solid var(--border);border-radius:.55rem;background:var(--surface);color:var(--text)}');
   if(n.t==='inline'&&preview&&/^\s*\$pager\s*->\s*display\s*\(\s*\)\s*;?\s*$/.test(n.p.code))return pagerMarkup({p:{key:'$pager',template:'inherit'}},ctx,view,css,true);
   if(n.t==='inline')return preview?'[PHP]':'<?php\n'+n.p.code+'\n?>';
   if(n.t==='viewAsset')return assetMarkup(n,ctx,view,preview);
   if(n.t==='variable')return valueFor(n.p.key,scope);
   const children=(port,locals=scope)=>ordered(g,n,port).map(child=>render(child,locals)).join('\n');
   if(n.t==='loop'){
     const aliases=preview?new Map([...scope.keys()].map(key=>[key,'$'+key])):scope;
     const p=n.p,loop=loopInfo(n,g,aliases);
     if(preview){
       const parts=[];
       for(const [key,item] of previewRows(p,scope)){
         if(--previewBudget<0)break;
         const local=new Map(scope);local.set(p.index,parts.length+1);
         if(p.repeat==='Array'){local.set(p.item,item);local.set(p.key,key)}
         parts.push(children('content',local));
       }
       return parts.join('\n');
     }
     return loop.open+'\n'+children('content',loop.vars)+'\n'+loop.close;
   }
   if(n.t==='output')return children('content');
   if(n.t==='viewPager')return pagerMarkup(n,ctx,view,css,preview);
   if(n.t==='form'){
     const upload=n.p.enctype==='multipart/form-data'||formFields(g,n,ctx).some(x=>x.p.type==='file');
     if(upload&&n.p.method!=='POST'&&!preview)throw Error('Use POST on forms that upload files.');
     if(n.formTemplate||formFields(g,n,ctx).some(x=>x.inputTemplate)){
       if(n.formTemplate&&n.formCss)collectSource(css,n.formCss,n,'css');
       // Keep consecutive stock inputs on their grid. Custom wrappers own their layout.
       const blocks=[];let row=[];
       function flush(){
         if(row.length)blocks.push('<div class="tv-fields">\n'+row.join('\n')+'\n</div>');
         row=[];
       }
       for(const child of ordered(g,n,'content')){
         if(child.mute)continue;
         const html=render(child,scope);
         if(child.t==='input'&&!child.inputTemplate)row.push(html);
         else{flush();blocks.push(html)}
       }
       flush();
       if(n.formTemplate)return customFormMarkup(n,blocks.join('\n'),children('buttons'),upload,preview);
       return formMarkup(n.p,blocks.join('\n'),children('buttons'),upload,'mixed');
     }
     return formMarkup(n.p,children('content'),children('buttons'),upload,hasCustomFields(g)?'scoped':'standard');
   }
   if(['imagePreview','confirmDialog'].includes(n.t))return viewControl(n,children('content'),js);
   if(!['html','custom','importHtml'].includes(n.t))return snippet(n);
   const slots=(text,locals)=>text.replace(slotRE,(_,type,key)=>{
     const port=type+':'+key;
     if(!ordered(g,n,port).length&&type==='var')return valueFor(key,locals);
     return children(port,locals);
   });
   if(n.t==='importHtml')return sharedBody(ctx,view,g,n,scope,preview,slots,css,js);
   return n.t==='html'?renderTemplate(n.p.code,scope,preview,slots):slots(n.p.code,scope);
 }
 const html=render(entry);
 // A standalone PHP display statement uses the same Look selection as a Display Pager card.
 return html.replace(/<\?php\s+\$pager\s*->\s*display\s*\(\s*\)\s*;?\s*\?>/gi,
   ()=>pagerMarkup({p:{key:'$pager',template:'inherit'}},ctx,view,css,preview));
}
function colorsFor(g,folder){
 return nodes(g,'look').find(l=>!l.mute&&l.p.folder===folder)?.p.colors??themes.Iris;
}
function globals(g){
 const setting=t=>nodes(g,t).filter(activeDefinition);
 const p=root(g).p,look=p.look,theme=colorsFor(g,look);
 return {setting,p,look,theme};
}
function defaultRouteName(g,r){
 const page=nodes(g,'route').filter(n=>n===r||activeDefinition(n)).indexOf(r)+1;
 return root(g).p.id+'.page'+page;
}
// File properties are relative to the owning output directory.
function validFileStem(path){
 return typeof path==='string'&&path.length<=1024&&path.split('/').every(part=>
   /^[A-Za-z][A-Za-z0-9_-]*$/.test(part)&&part.length<=246&&!/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(part));
}
const fileStemHelp='Use a relative filename such as list or admin/list without an extension. Start each part with a letter and use letters, digits, hyphens or underscores. Avoid reserved device names.';
const controllerFile=name=>'controllers/'+name+'.php';
const viewFile=name=>name+'.php';
function viewHookLines(names,missing){
 const lines=[];
 if(names.length===1){
   const file=`current_look('${viewFile(names[0])}')`;
   return missing.size?[`if (is_file(${file})) {`,`    require ${file};`,'}']:[`require ${file};`];
 }
 if(!missing.size){
   lines.push('$tvStyles = ['+names.map(n=>quote('assets/'+n+'.css')).join(', ')+'];');
   names.forEach((name,i)=>{
     lines.push(`$tvFirst = ${i===0}; $tvLast = ${i===names.length-1};`,
       `require current_look('${viewFile(name)}');`);
   });
   return lines;
 }
 // Optional sections must not leave a missing document header, footer or stylesheet.
 lines.push('$tvViews = [];');
 for(const name of names){
   const file=`current_look('${viewFile(name)}')`;
   const entry=`$tvViews['assets/${name}.css'] = ${file};`;
   if(missing.has(name))lines.push(`if (is_file(${file})) {`,'    '+entry,'}');
   else lines.push(entry);
 }
 lines.push('$tvStyles = array_keys($tvViews);',
   'foreach (array_values($tvViews) as $tvIndex => $tvView) {',
   '    $tvFirst = $tvIndex === 0;', '    $tvLast = $tvIndex === count($tvViews) - 1;',
   '    require $tvView;', '}');
 return lines;
}
function compile(g,{allowEmpty=false,warnings=[]}={}){
 validate(g);
 const {setting,p,look}=globals(g),files={},routes=[],used=new Set(['config.json','plugin.php']),directories=new Set();
 let responsible=root(g);
 const written=new Map([['config.json',root(g)],['plugin.php',root(g)]]);
 const check=(ok,msg,...cards)=>{if(!ok)throw buildFailure(msg,...(cards.length?cards:[responsible]))};
 const slug=s=>/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(s);
 check(slug(p.id)&&p.id.toLowerCase()!=='thunder-visual-ide'&&slug(look),'Use a unique plugin ID and look folder starting with a letter. Use letters, digits, - or _.');
 check(p.name.trim()&&/^\d+\.\d+\.\d+$/.test(p.version),'Enter a name and a version such as 1.0.0.');
 const looks=setting('look'),folders=new Set();
 for(const l of looks){
   responsible=l;
   const folder=l.p.folder;
   check(slug(folder),'Enter a valid Look folder name.');
   check(![...folders].some(f=>f.toLowerCase()===folder.toLowerCase()),'Duplicate Look folder '+folder+'. Rename one Look.',...looks.filter(v=>v.p.folder.toLowerCase()===folder.toLowerCase()));
   folders.add(folder);
 }
 check(folders.has(look),'Select an available Look on the Plugin node.',root(g));
 const header='<?php\nnamespace '+phpNamespace(g)+';\n\n'+guard.slice(6);
 let hooks=header+traceBootstrap(),lazy='';
 const manifest={filters:new Set(),actions:new Set()};
 function publish(n,registration){
   const hook=n.p.hook.trim();
   check(!lifecycleHooks.has(hook.toLowerCase()),'ThunderPHP lifecycle hooks must stay in plugin.php. Clear “Available to other plugins” on '+hook+'.',n);
   manifest[n.t==='filterListener'?'filters':'actions'].add(hook);
   lazy+=registration;
 }
 function add(path,body,owner){
   if(debugTrace&&owner)debugTrace.files.set(path,owner);
   responsible=owner||root(g);
   const parts=path.toLowerCase().split('/');
   check(!directories.has(path.toLowerCase()),'File conflicts with a folder at '+path);
   parts.pop();
   let prefix='';
   for(const part of parts){
     prefix+=part;
     check(!used.has(prefix),'Folder conflicts with a file at '+prefix);
     directories.add(prefix);prefix+='/';
   }
   check(!used.has(path.toLowerCase()),'Duplicate file '+path+'. Rename one node.',written.get(path.toLowerCase()),owner);
   written.set(path.toLowerCase(),owner);
   used.add(path.toLowerCase());files[path]=body;
 }
 const {includes,permissions,scopes}=compileExtras(g,add);
 hooks+=includes;
 const output=n=>g.edges.filter(e=>e.a===n.id).map(e=>find(g,e.b)).filter(x=>!x.mute);
 const controllers=g.nodes.filter(c=>isCallback(c)&&!c.mute);
 const standalone=c=>!g.edges.some(e=>e.a===c.id);
 // Providers can load before plugin.php. Load declarations only at invocation.
 const lazySetup=[traceBootstrap(),includes.trimEnd()].filter(Boolean).join('\n').replaceAll('\n','\n    ');
 const setup=lazySetup?lazySetup+'\n    ':'';
 const globalControllers=controllers.filter(c=>standalone(c)&&!sharedHook(c)&&!g.edges.some(e=>e.b===c.id));
 function controllerHook(c,name,routeNode){
   const arg=buildAt(c,()=>phpVariable(c.p.hookVariable||'data'));
   const file=controllerFile(c.p.file);
   const filter=c.t==='filterListener',hook=c.t==='controller'?'controller':c.p.hook.trim();
   const route=name?', '+quote(name):'';
   return `${filter?'add_filter':'add_action'}(${quote(hook)}, function (${arg} = []) {\n    ${sharedHook(c)?setup:''}${traceCall(routeNode,'route')}${filter?'return ':''}require plugin_path(${quote(file)});\n}, ${Number(c.p.priority)}${route});\n\n`;
 }
 for(const c of controllers){
   responsible=c;
   check(validFileStem(c.p.file),fileStemHelp);
   if(standalone(c))check(/^-?\d+$/.test(c.p.priority)&&Number.isSafeInteger(Number(c.p.priority)),'Enter a whole-number priority for '+c.p.file+'.');
   if(standalone(c)&&c.t!=='controller')check(c.p.hook.trim()&&!/[\x00-\x1f]/.test(c.p.hook),'Enter a hook name for '+c.p.file+'.');
   const arg=c.p.hookVariable||'data';
   const body=buildAt(c,()=>controllerSource(c.child,g,arg,null,c.t==='filterListener'));
   add(controllerFile(c.p.file),guard+traceCall(c,'enter')+body,c);
 }
 for(const c of controllers.filter(c=>standalone(c)&&sharedHook(c)))publish(c,sourceSpan(c,controllerHook(c)));
 for(const c of globalControllers)hooks+=sourceSpan(c,controllerHook(c));
 // Build every view, including unrouted pages and inactive Look alternatives.
 const views=nodes(g,'view').filter(v=>!v.mute),emitted=new Set();
 // A route selects relative filenames. current_look resolves their folder at runtime.
 const captures=new Set();
 eachPHP(g,child=>{
   // A collapsed Custom PHP block can still require a captured view.
   for(const card of nodes(child,'php').filter(n=>!n.mute)){
     for(const hit of card.p.code.matchAll(/current_look\('fragments\/([a-zA-Z][\w-]*(?:\/[a-zA-Z][\w-]*)*)\.php'\)/g))captures.add(hit[1]);
   }
   for(const card of nodes(child,'viewHtml').filter(n=>!n.mute)){
     const selected=views.find(v=>v.id===card.p.viewId);
     if(selected)captures.add(selected.p.file);
   }
 });
 const incoming=new Map(),composed=new Set(),bindings=new Map(),fragments=new Set();
 const variants=new Map(views.map(v=>[v.p.look+'/'+v.p.file,v]));
 const sources=n=>g.edges.filter(e=>e.b===n.id).map(e=>find(g,e.a));
 const groups=new Map();
 function bind(route,v,c){
   if(route&&sharedHook(v))return;
   const hook=v.p.hook.trim(),priority=Number(v.p.priority);
   const key=JSON.stringify([route?.id,hook,priority,sharedHook(v)]);
   if(!groups.has(key)){
     const group={hook,priority,names:[],steps:new Set(),owner:v};
     groups.set(key,group);
     const id=route?.id||'';
     if(!bindings.has(id))bindings.set(id,[]);
     bindings.get(id).push(group);
   }
   const group=groups.get(key);
   if(c)group.steps.add(c);
   if(!group.names.includes(v.p.file))group.names.push(v.p.file);
 }
 for(const v of views){
   check(v.p.hook.trim()&&!/[\x00-\x1f]/.test(v.p.hook),'Enter a View hook name such as customers.get.',v);
   check(/^-?\d+$/.test(v.p.priority)&&Number.isSafeInteger(Number(v.p.priority)),'Enter a whole-number View priority.',v);
   check(['auto','page','fragment'].includes(v.p.layout),'Choose a View output format.',v);
   const inputs=sources(v),direct=inputs.filter(r=>r.t==='route');
   if(sharedHook(v)){
     bind(null,v);
     for(const c of inputs.filter(x=>isCallback(x)&&!x.mute))bind(null,v,c);
     continue;
   }
   for(const c of inputs.filter(x=>isCallback(x)&&!x.mute&&!sources(x).length)){
     if(direct.length){for(const r of direct)if(!r.mute)bind(r,v,c)}
     else bind(null,v,c);
   }
   // Look variants share one runtime path. An alternate template must not widen a routed binding.
   if(!inputs.length&&v.p.unwired!=='file'&&!views.some(other=>other.p.file===v.p.file&&sources(other).length))bind(null,v);
 }
 for(const r of setting('route'))for(const target of output(r)){
   if(target.t==='view')bind(r,target);
   else if(isCallback(target))for(const v of output(target))bind(r,v,target);
 }
 const pageFiles=new Set();
 for(const group of groups.values()){
   for(const folder of folders){
     const list=group.names.map(name=>variants.get(folder+'/'+name)).filter(Boolean);
     for(const v of list){
       const fragment=v.p.layout==='fragment'||v.p.layout==='auto'&&group.hook!=='view';
       (fragment?fragments:pageFiles).add(v.id);
       check(!(fragments.has(v.id)&&pageFiles.has(v.id)),'Choose an explicit Render as format for '+v.p.file+' in every Look. This file has both page and custom hook bindings.',v);
     }
     check(!list.some(v=>fragments.has(v.id))||list.every(v=>fragments.has(v.id)),'Choose the same Render as format for Views combined in one callback.',...list);
     if(list.length>1)for(const v of list)composed.add(v.id);
   }
 }
 function renderHooks(r,name){
   for(const {hook,priority,names,steps,owner} of bindings.get(r?.id||'')||[]){
     const missing=new Set();
     for(const file of names)for(const folder of folders){
       const relative='looks/'+folder+'/'+viewFile(file);
       if(!Object.hasOwn(files,relative)){
         warnings.push((r?r.p.method+' '+r.p.path:hook)+' · Missing '+relative);
         missing.add(file);
       }
     }
     const lines=[],args=new Set(['$data']);
     for(const c of steps){
       const arg=buildAt(c,()=>phpVariable(c.p.hookVariable||'data'));
       if(!args.has(arg)){lines.push(arg+' = $data;');args.add(arg)}
     }
     for(const c of steps)lines.push(sourceSpan(c,"require plugin_path("+quote(controllerFile(c.p.file))+");"));
     // Fragments supply their own assets and never need page composition flags.
     if(names.length>1&&names.every(file=>views.filter(v=>v.p.file===file).every(v=>fragments.has(v.id)))){
       for(const file of names)lines.push(...viewHookLines([file],new Set(missing.has(file)?[file]:[])));
     }else lines.push(...viewHookLines(names,missing));
     const route=name?', '+quote(name):'';
     const registration=sourceSpan(r||owner,`add_action(${quote(hook)}, function ($data = []) {\n    ${sharedHook(owner)?setup:''}${traceCall(r,'route')}${lines.join('\n    ')}\n}, ${priority}${route});\n\n`);
     if(sharedHook(owner))publish(owner,registration);
     else hooks+=registration;
   }
 }
 for(const v of views)for(const s of output(v)){
   const key=v.p.look+'/'+s.id;
   incoming.set(key,(incoming.get(key)||0)+1);
 }
 for(const v of views){
     responsible=v;
     check(folders.has(v.p.look),'Choose an available Look for view '+v.p.file+'.');
     const base='looks/'+v.p.look+'/',theme=colorsFor(g,v.p.look),s=output(v)[0];
     check(validFileStem(v.p.file)&&(!s||validFileStem(s.p.file)),fileStemHelp,...[v,s].filter(n=>n&&!validFileStem(n.p.file)));
     const view=viewFile(v.p.file);
     const scriptKey=v.p.look+'/'+s?.id;
     const css=new Set(),js=new Set();
     const fragment=fragments.has(v.id)||v.p.layout==='fragment';
     const selector='.tv-hook-'+v.p.file.replaceAll('/','\\/');
     collectSource(css,fragment?themeCss(theme).replace(':root',selector):themeCss(theme),setting('look').find(l=>l.p.folder===v.p.look),'colors');
     const defaults=viewBaseCss(v.child);
     css.add(fragment?defaults.split('\n').slice(1).map(line=>line.replace(/(^|\{)([^{}@]+)\s*\{/g,(_,lead,selectors)=>lead+selectors.split(',').map(x=>selector+' '+x.trim()).join(', ')+' {')).join('\n'):defaults);
     const {title,head,body}=pageParts(v.child,css,js,false,g,v);
     if(captures.has(v.p.file)){
       // Reuse the body and build a print-friendly stylesheet without the outer page.
       const printCss=[...css].slice(2).join('\n\n').replace(/var\(--([\w-]+)\)/g,(m,key)=>theme[key]||m);
       const inline=printCss?'if ($withStyles) echo '+quote('<style>'+printCss+'</style>')+';\n':'';
       add(base+'fragments/'+v.p.file+'.php',guard+traceCall(v,'view')+inline+'?>\n'+body,v);
       for(const folder of folders)if(!variants.has(folder+'/'+v.p.file))warnings.push('View to HTML · Missing '+folder+'/'+viewFile(v.p.file));
     }
     const style='assets/'+v.p.file+'.css',scripts=[];
     const shared=s&&incoming.get(scriptKey)>1;
     // Keep page-specific JavaScript out of a script used by other views.
     if(s&&!shared)js.add(flow(s.child,g));
     add(base+style,joinSources(css,'\n\n'),v);
     if(js.size){
       const script='assets/'+(shared?v.p.file+'.view':(s||v).p.file)+'.js';
       add(base+script,joinSources(js,'\n;\n'),s||v);
       scripts.push(script);
     }
     if(shared){
       const script='assets/'+s.p.file+'.js';
       if(!emitted.has(scriptKey)){
         add(base+script,flow(s.child,g),s);
         emitted.add(scriptKey);
       }
       scripts.push(script);
     }
     if(fragment){
       const tags=scripts.map(src=>`<script src="<?= current_look_http('${src}') ?>"></script>`).join('\n');
       add(base+view,guard+traceCall(v,'view')+`?>
<link rel="stylesheet" href="<?= current_look_http('${style}') ?>">
<div class="tv-hook-${v.p.file}">
${body}
</div>
${tags}\n`,v);
       continue;
     }
     const multi=composed.has(v.id);
     const styles=multi?`<?php foreach ($tvStyles ?? ['${style}'] as $tvHref): ?>
  <link rel="stylesheet" href="<?= current_look_http($tvHref) ?>">
  <?php endforeach ?>`:`<link rel="stylesheet" href="<?= current_look_http('${style}') ?>">`;
     const tags=multi?`<?php foreach (array_unique($tvScripts) as $tvSrc): ?>
<script src="<?= current_look_http($tvSrc) ?>"></script>
<?php endforeach ?>`:scripts.map(script=>`<script src="<?= current_look_http('${script}') ?>"></script>`).join('\n');
     const setup=multi?`if ($tvFirst ?? true) $tvScripts = [];\n${scripts.map(src=>`$tvScripts[] = '${src}';\n`).join('')}if ($tvFirst ?? true): `:'';
     add(base+view,guard+traceCall(v,'view')+`${setup}?>\n<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  ${styles}${head?'\n'+head:''}
</head>
<body>
${multi?'<?php endif ?>\n':''}${body}
${multi?'<?php if ($tvLast ?? true): ?>\n':''}${tags}
</body>
</html>${multi?'\n<?php endif ?>':''}\n`,v);
 }
 for(const r of setting('route')){
   responsible=r;
   const {path,method}=r.p;
   check(/^\/[a-zA-Z0-9_-]+(?:\/(?:[a-zA-Z0-9_-]+|\{[a-zA-Z_]\w*\}))*$/.test(path)&&['GET','POST'].includes(method),'Use a path like /hello or /posts/{slug}.');
   check(!routes.some(x=>x.pattern===path&&x.method===method),'Duplicate route '+path,...setting('route').filter(n=>n.p.path===path&&n.p.method===method));
   const name=r.p.routeName.trim()||defaultRouteName(g,r);
   check(/^[a-zA-Z_][a-zA-Z0-9_.-]*$/.test(name),'Use a route name such as blog.posts or posts-list, starting with a letter or underscore.');
   check(!routes.some(x=>x.name===name),'Duplicate route name '+name+'. Choose a unique name.',...setting('route').filter(n=>(n.p.routeName.trim()||defaultRouteName(g,n))===name));
   routes.push({method,pattern:path,name});
   const targets=output(r);
   for(const c of targets.filter(isCallback).filter(c=>standalone(c)&&!sharedHook(c)))hooks+=sourceSpan(c,controllerHook(c,name,r));
   renderHooks(r,name);
 }
 renderHooks(null);
 const callbacks={};
 if(lazy){
   callbacks.callbacks={filters:[...manifest.filters],actions:[...manifest.actions]};
   add('callbacks.php',header+"// Generated by Thunder Visual IDE · shared hooks\n\n"+lazy,root(g));
 }
 check(allowEmpty||routes.length||Object.keys(files).length||permissions.length||scopes.on.length||scopes.off.length,'Add a Route and a View or a plugin definition first.',root(g));
 for(const name of folders)add('looks/'+name+'/look.json',json({name,plugin:p.id,version:p.version,plugin_requires:'^'+p.version,author:p.author,description:p.description}),setting("look").find(l=>l.p.folder===name));
 // Don't narrow global callbacks to the named routes. Explicit scopes still apply.
 const inferred=(globalControllers.length||bindings.get('')?.some(b=>!sharedHook(b.owner)))&&!scopes.on.length?[]:routes.map(r=>r.pattern.split('/')[1]);
 return {'config.json':json({...p,type:'Plugin',active:true,core_requires:'^1.0.0',look,index:20,permissions,dependencies:{},...callbacks,routes:{on:unique([...inferred,...scopes.on]),off:unique(scopes.off),routes}}),
 'plugin.php':hooks,...files};
}
// Stored ZIP entries, UTF-8 names and CRC-32. No server or external library required.
function zipCRC(bytes){
 let crc=-1;
 for(const b of bytes){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 return (~crc)>>>0;
}
function zip(files,prefix){
 if(Object.keys(files).length>=65535)throw Error('Too many files for a standard ZIP.');
 const enc=new TextEncoder(),local=[],central=[];
 const u16=v=>[v&255,(v>>>8)&255],u32=v=>[...u16(v),...u16(v>>>16)];
 let offset=0,size=0;
 for(const [path,body] of Object.entries(files)){
   const bytes=typeof body==='string'?enc.encode(body):binaryBytes(body),name=enc.encode(prefix+'/'+path);
   const crc=zipCRC(bytes);
   const info=[...u16(20),...u16(2048),0,0,0,0,33,0,...u32(crc),...u32(bytes.length),...u32(bytes.length),...u16(name.length),0,0];
   const head=Uint8Array.from([80,75,3,4,...info,...name]);
   const dir=Uint8Array.from([80,75,1,2,20,0,...info,...Array(10).fill(0),...u32(offset),...name]);
   local.push(head,bytes);central.push(dir);offset+=head.length+bytes.length;size+=dir.length;
 }
 const count=u16(central.length);
 return new Blob([...local,...central,Uint8Array.from([80,75,5,6,0,0,0,0,...count,...count,...u32(size),...u32(offset),0,0])],{type:'application/zip'});
}

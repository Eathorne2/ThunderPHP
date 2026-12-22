'use strict';
// Tokenize raw source before escaping. Never feed source text directly to innerHTML.
function codeLanguage(file){
 const ext=file?.split('.').pop()?.toLowerCase();
 return ({php:'mixed',html:'mixed',css:'css',js:'js',mjs:'js',json:'json',sql:'sql'})[ext]||'plain';
}
function syntax(source,language='php'){
 const text=String(source??'');
 if(language==='plain')return esc(text);
 const mark=(c,s)=>'<span class="syn-'+c+'">'+esc(s)+'</span>';
 if(language==='mixed'){
   const parts=/<\?(?:php|=)?[\s\S]*?(?:\?>|$)|<!--[\s\S]*?(?:-->|$)|<\/?[a-zA-Z][\w:-]*|\{\{\s*[a-zA-Z_]\w*(?:\.[\w-]+)*\s*\}\}|@(?:foreach|endforeach|if|elseif|else|endif)\b|@(?:var|include|php):[\w.-]+@|[\w:-]+(?=\s*=)|"[^"<\n]*"|'[^'<\n]*'|\/?>/gi;
   let result='',pos=0,embedded='';
   for(const m of text.matchAll(parts)){
     const token=m[0],lower=token.toLowerCase();
     if(embedded&&!lower.startsWith('</'+embedded)&&!token.startsWith('<?'))continue;
     const gap=text.slice(pos,m.index);
     result+=embedded?syntax(gap,embedded==='style'?'css':'js'):esc(gap);
     if(token.startsWith('<?'))result+=syntax(token,'php');
     else{
       result+=mark(token.startsWith('<!--')?'comment':/^['"]/.test(token)?'str':token.startsWith('@')||token.startsWith('{{')?'var':/^[\w:]/.test(token)?'attr':'tag',token);
       if(lower==='<style'||lower==='<script')embedded=lower.slice(1);
       if(lower.startsWith('</'))embedded='';
     }
     pos=m.index+token.length;
   }
   return result+esc(text.slice(pos));
 }
 const tokens=/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|<\?(?:php|=)?|\?>|"(?:\\[\s\S]|[^"\\])*"?|'(?:\\[\s\S]|[^'\\])*'?|`(?:\\[\s\S]|[^`\\])*`?|\$[a-zA-Z_]\w*|#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%)?|--[\w-]+|[a-zA-Z_]\w*|->|=>|::|\?\?|===?|!==?|[{}()[\],;:.=+*<>!?&|/-]/g;
 let result='',pos=0;
 for(const m of text.matchAll(tokens)){
   const t=m[0],end=m.index+t.length,next=text.slice(end,end+32).trimStart();
   let kind='op';
   if(/^\/[/*]/.test(t))kind='comment';
   else if(/^["'`]/.test(t))kind=language==='json'&&next.startsWith(':')?'attr':'str';
   else if(t[0]==='$'||t.startsWith('--'))kind='var';
   else if(/^[\d#]/.test(t)||/^(?:true|false|null|undefined)$/i.test(t))kind='num';
   else if(language==='css'&&next.startsWith(':'))kind='attr';
   else if(/^(?:<\?(?:php|=)?|\?>|if|else|elseif|endif|foreach|endforeach|as|switch|case|break|continue|throw|catch|try|finally|for|while|return|static|fn|function|class|public|protected|private|namespace|use|new|clone|instanceof|extends|require|require_once|include|echo|exit|die|isset|empty|unset|const|let|var|async|await|export|import|select|from|where|order|by|and|or|join|update|insert|into|values|delete|group|limit|offset|asc|desc)$/i.test(t))kind='kw';
   else if(/^\w/.test(t))kind=next.startsWith('(')?'fn':/^[A-Z]/.test(t)?'type':'name';
   result+=esc(text.slice(pos,m.index))+mark(kind,t);pos=end;
 }
 return result+esc(text.slice(pos));
}
function numberLines(el,text){
 const count=String(text).split(/\r\n?|\n/).length;
 el.dataset.lines=Array.from({length:count},(_,i)=>i+1).join('\n');
 el.style.setProperty('--gutter',Math.max(4,String(count).length+2)+'ch');
}
function paintCode(el,text,lang){
 if(!el.ownerDocument){el.textContent=text;return}
 if(el.tagName==='PRE'&&!el.closest('.syntaxBox'))numberLines(el,text);
 el.innerHTML=syntax(text,lang);
}
function editorLanguage(n){
 if(['htmlString','html','sharedHtml','importHtml','imagePreview','confirmDialog'].includes(n.t))return 'mixed';
 if(n.t==='codeAsset')return codeLanguage(n.p.filename);
 if(n.t==='inline')return 'php';
 return mode()==='script'?'js':mode()==='view'?'mixed':'php';
}
function colorEditor(el,lang){
 if(!el?.ownerDocument||el.parentNode.classList.contains('syntaxBox'))return;
 const box=document.createElement('div'),mirror=document.createElement('pre');
 box.className='syntaxBox';mirror.setAttribute('aria-hidden','true');
 el.before(box);box.append(mirror,el);el.wrap='off';el.spellcheck=false;
 function sync(){
   mirror.style.width=el.clientWidth+'px';mirror.style.height=el.clientHeight+'px';
   box.style.setProperty('--scroll',-el.scrollTop+'px');mirror.scrollTop=el.scrollTop;mirror.scrollLeft=el.scrollLeft;
 }
 el.dataset.syntax=lang;
 function repaint(){numberLines(box,el.value);paintCode(mirror,el.value+'\n',el.dataset.syntax);sync()}
 el.addEventListener('syntaxchange',repaint);
 el.addEventListener('scroll',sync);el.addEventListener('input',repaint);
 el.addEventListener('keydown',e=>{
   if(e.key!=='Tab'||el.readOnly||e.shiftKey)return;
   e.preventDefault();el.setRangeText('    ',el.selectionStart,el.selectionEnd,'end');
   el.dispatchEvent(new Event('input',{bubbles:true}));
 });
 new ResizeObserver(sync).observe(el);repaint();
}
function refreshAssetLanguage(n){
 const field=$('#props textarea[data-key="code"]');
 if(!field?.ownerDocument)return;
 field.dataset.syntax=editorLanguage(n);field.dispatchEvent(new Event('syntaxchange'));
}
function colorProperties(n){
 if(!$('#props').ownerDocument)return;
 for(const input of $$('#props input[data-field="parameters"]')){
   const area=document.createElement('textarea');
   area.value=input.value;Object.assign(area.dataset,input.dataset);area.placeholder=input.placeholder;
   input.replaceWith(area);colorEditor(area,'php');
 }
 for(const el of $$('#props textarea[data-key]')){
   const k=el.dataset.key;
   if(['description','allowedInsert','allowedUpdate','prefixes','permissions'].includes(k))continue;
   colorEditor(el,k==='columns'?'sql':k==='sample'?'json':k==='code'?editorLanguage(n):['css','js','sql'].includes(k)?k:'php');
 }
 for(const el of $$('#props pre.reference, #props .namespace, #props .validationRule code'))paintCode(el,el.textContent,el.tagName==='CODE'?'json':'php');
}

// Files builds an isolated, instrumented copy alongside the real compiler output.
// Markers never reach preview text, Run, project JSON or exported files.
let debugTrace=null;
function sourceSpan(node,text,field=''){
 if(!debugTrace||!node||!text)return text;
 const id=debugTrace.spans.push({node,field})-1;
 const mark=debugTrace.mark;
 return mark+id+'>'+text+mark+'->';
}
function collectSource(set,text,node,field){
 set.add(text);
 if(!debugTrace)return;
 if(!debugTrace.parts.has(set))debugTrace.parts.set(set,new Map());
 const owners=debugTrace.parts.get(set);
 if(!owners.has(text))owners.set(text,new Map());
 owners.get(text).set(node,field);
}
function joinSources(set,separator){
 if(!debugTrace)return [...set].join(separator);
 return [...set].map(text=>{
   let result=text;
   for(const [node,field] of debugTrace.parts.get(set)?.get(text)||[])result=sourceSpan(node,result,field);
   return result;
 }).join(separator);
}
function sourceIndex(g,files){
 const trace={mark:'\uE000'+uid()+':',spans:[],parts:new WeakMap(),files:new Map()};
 const scopes=new WeakMap(),cache=new Map();
 for(const n of g.nodes){
   scopes.set(n,'');
   for(const child of n.child?.nodes||[])scopes.set(child,n.id);
   for(const method of n.methods||[])for(const child of method.child.nodes)scopes.set(child,n.id+':'+method.id);
 }
 let tagged;
 debugTrace=trace;
 try{tagged=compile(g,{allowEmpty:true})}finally{debugTrace=null}
 const token=new RegExp(trace.mark+'(\\d+|-)>','g');
 function index(path){
   if(cache.has(path))return cache.get(path);
   const map=new Map(),source=files[path],marked=tagged[path];
   const record=(line,node,field='',local=0)=>{
     if(!node||!scopes.has(node))return;
     if(!map.has(line))map.set(line,new Map());
     map.get(line).set(node,{node,scope:scopes.get(node),field,local});
   };
   if(typeof source==='string'&&typeof marked==='string'){
     const clean=marked.replace(token,'');
     // Fail closed on any line drift. The file owner is still available.
     if(clean===source||clean.replace(/[ \t]+$/gm,'')===source.replace(/[ \t]+$/gm,'')){
       const stack=[];
       let line=1,last=0;
       function read(part){
         const rows=part.split(/\r\n?|\n/);
         for(let i=0;i<rows.length;i++){
           if(i)line++;
           for(let j=stack.length-1;j>=0;j--){
             const span=stack[j],{node,field}=span;
             if(j<stack.length-1&&field!=='css'&&field!=='js')continue;
             if(i)span.local++;
             if(node.t==='output'||(!rows[i].trim()&&(!i||i===rows.length-1)))continue;
             record(line,node,field,span.local);
           }
         }
       }
       for(const match of marked.matchAll(token)){
         read(marked.slice(last,match.index));last=match.index+match[0].length;
         if(match[1]==='-')stack.pop();
         else stack.push({...trace.spans[+match[1]],local:1});
       }
       read(marked.slice(last));
     }
     if(path==='config.json')configOrigins(g,source,record);
   }
   cache.set(path,map);return map;
 }
 function lookup(path,line){
   const direct=index(path).get(line);
   if(direct?.size)return [...direct.values()];
   const node=trace.files.get(path)||root(g);
   return [{node,scope:scopes.get(node)||'',field:'',fallback:true}];
 }
 return {index,lookup};
}
function configOrigins(g,source,record){
 const {setting}=globals(g),routes=setting('route'),scopes=setting('routeScope');
 const permissions=setting('permissions'),config=JSON.parse(source);
 let section='',item=-1,owners=[];
 source.split('\n').forEach((row,i)=>{
   const text=row.trim(),key=text.match(/^"(permissions|routes|on|off|filters|actions)": \[$/);
   if(key){section=key[1];item=-1;owners=[];return}
   if(/^"look":/.test(text))record(i+1,setting('look').find(l=>l.p.folder===config.look));
   if(/^\],?$/.test(text)){section='';owners=[];return}
   if(!section)return;
   if(text==='{'){
     item++;
     if(section==='routes')owners=[routes[item]];
     if(section==='permissions')owners=permissions.filter(n=>n.p.permissions.some(p=>p.slug.trim()===config.permissions[item]?.slug));
   }
   if(['filters','actions'].includes(section)&&text.startsWith('"')){
     const hook=config.callbacks[section][++item];
     owners=g.nodes.filter(n=>!n.mute&&sharedHook(n)&&n.p.hook.trim()===hook&&(n.t==='filterListener')===(section==='filters')&&!(n.t==='actionListener'&&g.edges.some(e=>e.a===n.id)));
   }
   if(['on','off'].includes(section)&&text.startsWith('"')){
     const prefix=config.routes[section][++item];
     owners=scopes.filter(n=>n.p.list===section&&splitList(n.p.prefixes).some(p=>p.replace(/^\/|\/$/g,'')===prefix));
     if(section==='on')owners.push(...routes.filter(r=>r.p.path.split('/')[1]===prefix));
   }
   for(const n of owners)record(i+1,n);
 });
}

function errorLocation(message,paths){
 const input=message.trim().replaceAll('\\','/');
 const hit=/([^/\s:()]+\.[a-z0-9]+)(?:\?[^\s:()]*)?(?:\s+on\s+line\s+|\s+line\s+|:\s*|\()(\d+)/i.exec(input);
 if(!hit)throw Error('Paste a file and line, e.g. welcome.php:18 or welcome.php on line 18.');
 const prefix=input.slice(0,hit.index)+hit[1];
 const matches=paths.filter(path=>prefix===path||prefix.endsWith('/'+path)||prefix.endsWith(' '+path));
 const longest=Math.max(...matches.map(p=>p.length));
 const choices=matches.length?matches.filter(p=>p.length===longest):paths.filter(path=>path.split('/').pop()===hit[1]);
 if(!choices.length)throw Error('That file is missing from this build. Check the project and Look.');
 return {paths:choices,line:Number(hit[2])};
}
function goToOrigin(origin,expanded=false){
 $('dialog').close();
 enter(origin.scope);if(scope!==origin.scope)return;
 const g=graphNow(),n=origin.node,folder=n.group&&find(g,n.group);
 if(folder?.collapsed)toggleFolder(folder);
 selectNodes([n]);draw();setInspector(true);$('#props').scrollTop=0;
 const card=$(`[data-node="${n.id}"]`);
 card?.scrollIntoView({block:'center',inline:'center'});
 if(expanded)edit(origin.field,origin.local);
}
function openSourceFinder(result,warnings,initialError){
 const paths=Object.keys(result),file=selectedFile(),sources=sourceIndex(project,result);
 modal('Generated files · Find a node',`${lookWarnings(warnings)}
 <div id="sourceFinder">
 <form id="traceForm"><input id="traceError" aria-label="Error message" placeholder="Paste a PHP error or path:line, e.g. welcome.php:18" autocomplete="off"><button type="submit">Find error</button></form>
 <div id="traceChoices"></div>
 <form id="lineForm"><select id="pick" aria-label="Generated file">${paths.map(k=>'<option>'+esc(k)+'</option>').join('')}</select>
 <label>Line <input id="traceLine" type="number" min="1" required value="1"></label><button type="submit">Find node</button>${expandCodeButton('full')}</form>
 <div id="traceInfo" role="status"></div>
 <pre id="full" tabindex="0" aria-label="Generated code. Click a line to locate its source."></pre>
 <small>Click a line to locate its source. Line numbers refer to the current build. Use the same project revision that produced the error.</small></div>`);
 const pick=$('#pick'),line=$('#traceLine'),full=$('#full'),info=$('#traceInfo'),choices=$('#traceChoices');
 let rows=[],path='',binary=false;
 function message(text){
   info.textContent=text;
   full.style.removeProperty?.('--trace-y');info.onclick=null;
 }
 function show(number,center=true){
   if(!Number.isInteger(number)||number<1||number>rows.length){
     message('No such line. This file has '+rows.length+' lines.');return;
   }
   line.value=number;
   if(full.ownerDocument){
     const style=getComputedStyle(full),h=parseFloat(style.lineHeight),top=parseFloat(style.paddingTop)+(number-1)*h;
     full.style.setProperty('--trace-y',top+'px');
     full.style.setProperty('--trace-h',h+'px');
     if(center)full.scrollTop=Math.max(0,top-full.clientHeight/2);
   }
   const origins=sources.lookup(path,number);
   const label=binary?'Imported file':origins[0].fallback?'File owner · generated structure':origins.length>1?'Contributing nodes':'Source node';
   info.innerHTML=`<small>${label}</small>`+origins.map(({node:n,scope:id,field,local},i)=>{
     const parent=find(project,id.split(':')[0]),method=parent?.methods?.find(m=>m.id===id.split(':')[1]);
     const title=n.label||n.p.name||n.p.file||n.p.key||n.p.path||n.p.filename||n.p.folder||n.p.expression?.slice(0,80)||types[n.t][0];
     const part={js:'JavaScript',css:'CSS',code:'HTML',colors:'Theme colors'}[field];
     const context=[parent?.p.file||parent?.p.name,method?.name,title!==types[n.t][0]?types[n.t][0]:'',part].filter(Boolean).join(' / ');
     const editable=['html','sharedHtml'].includes(n.t)&&['js','css','code'].includes(field);
     return `<div class="traceRow"><div><b>${esc(title)}</b> <small>${esc(context)}</small></div>
     ${editable?`<button data-expand-origin="${i}">Edit ${part}</button>`:''}<button data-origin="${i}">Go to node →</button></div>`;
   }).join('');
   info.onclick=e=>{
     const item=e.target.closest('[data-origin],[data-expand-origin]');
     if(!item)return;
     const editField=item.dataset.expandOrigin;
     goToOrigin(origins[Number(editField??item.dataset.origin)],editField!==undefined);
   };
 }
 function loadFile(name,number){
   pick.value=path=name;
   binary=typeof result[path]!=='string';
   const text=displayFile(result[path]);
   rows=text.split(/\r\n?|\n/);line.disabled=binary;
   paintCode(full,text,codeLanguage(path));full.scrollLeft=0;full.scrollTop=0;
   if(binary)number=1;
   if(number===undefined){
     const node=sel();
     for(const [i,entries] of sources.index(path))if(entries.has(node)){number=i;break}
   }
   show(number??1);
 }
 pick.onchange=()=>{choices.innerHTML='';loadFile(pick.value)};
 $('#lineForm').onsubmit=e=>{e.preventDefault();show(Number(line.value))};
 function locateError(){
   choices.innerHTML='';
   try{
     const hit=errorLocation($('#traceError').value,paths);
     if(hit.paths.length===1)return loadFile(hit.paths[0],hit.line);
     message('More than one file matches. Choose a path above.');
     choices.innerHTML=hit.paths.map((p,i)=>`<button data-choice="${i}">${esc(p)}</button>`).join('');
     choices.onclick=event=>{
       const b=event.target.closest('[data-choice]');if(!b)return;
       choices.innerHTML='';loadFile(hit.paths[+b.dataset.choice],hit.line);
     };
   }catch(err){message(err.message)}
 };
 full.onclick=e=>{
   if(!globalThis.getSelection().isCollapsed||binary)return;
   const css=getComputedStyle(full);
   const y=e.clientY-full.getBoundingClientRect().top+full.scrollTop-parseFloat(css.paddingTop);
   const row=1+Math.floor(y/parseFloat(css.lineHeight));
   if(row>=1&&row<=rows.length)show(row,false);
 };
 $('#traceForm').onsubmit=e=>{e.preventDefault();locateError()};
 loadFile(Object.hasOwn(result,file)?file:'config.json');
 if(initialError){$('#traceError').value=initialError;locateError()}
}

// Keys include the enclosing method because repeated recipes can share child IDs.
function debugCards(g){
 const byKey=new Map(),byNode=new Map();
 function register(node,scope,parent){
   const id=scope+'/'+node.id;
   const entry={id,node,scope,parent};
   byNode.set(node,entry);byKey.set(id,entry);
 }
 for(const n of g.nodes){
   register(n,'',null);
   for(const child of n.child?.nodes||[])register(child,n.id,n);
   for(const method of n.methods||[])for(const child of method.child.nodes)register(child,n.id+':'+method.id,n);
 }
 return {byKey,byNode};
}
let liveBuild=null;
function traceCall(n,kind='step',message='',value='null'){
 if(!liveBuild||!n)return '';
 const key=liveBuild.byNode.get(n)?.id;
 if(!key)return '';
 return "($GLOBALS['tvi_"+liveBuild.id+"'] ?? null)?->__invoke("+[quote(key),quote(kind),quote(message),value].join(', ')+"); ";
}
function traceBootstrap(){
 if(!liveBuild)return '';
 const id=quote(liveBuild.id),helper="dirname(__DIR__) . '/thunder-visual-ide/debug.php'";
 return "if (($_SESSION['tvi_debug']['id'] ?? null) === "+id+" && is_file("+helper+")) { require_once "+helper+"; \\ThunderVisualIDE\\beginTrace("+id+", __DIR__); } ";
}
function debugFiles(g,id,bundle=null){
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('Invalid trace identifier.');
 liveBuild={...debugCards(g),id};
 try{
   const files=compile(g,{allowEmpty:true});
   if(bundle)bundle.index=sourceIndex(g,files);
   return files;
 }finally{liveBuild=null}
}
function traceId(){
 return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
}
const consoleState={events:[],run:null,marks:new Map(),failed:new Set(),timer:0,status:'',filter:'all'};
function consoleEvent(kind,message,ids=[],location=''){
 const event={kind,message,ids,location};
 consoleState.events.push(event);
 if(consoleState.events.length>600)consoleState.events.shift();
 return event;
}
function debugNodeName(ref){
 const n=ref.node;
 const context=ref.parent?.p.file||ref.parent?.p.name;
 const method=ref.parent?.methods?.find(m=>m.id===ref.scope.split(':')[1])?.name;
 const label=n.label||n.p.name||n.p.file||n.p.key||n.p.path||n.p.filename||n.p.expression||n.p.text||'';
 return [context,method,types[n.t][0],String(label).slice(0,60)].filter(Boolean).join(' · ');
}
function focusDebug(ids,problem=false){
 const refs=debugCards(project).byKey,list=ids.map(id=>refs.get(id)).filter(Boolean);
 if(!list.length)return toast('These nodes are no longer in this project.');
 const dest=list.find(r=>r.scope===scope)?.scope??list[0].scope;
 const same=list.filter(r=>r.scope===dest);
 if($('dialog').open)$('dialog').close();
 if(scope!==dest)enter(dest);if(scope!==dest)return;
 maximized=false;wire=null;
 const g=graphNow(),cards=same.map(r=>r.node);
 for(const f of new Set(cards.map(n=>find(g,n.group)).filter(f=>f?.collapsed)))toggleFolder(f);
 selectNodes(cards);
 if(problem)consoleState.failed=new Set(ids);
 const left=Math.min(...cards.map(n=>n.x)),top=Math.min(...cards.map(n=>n.y));
 const width=Math.max(...cards.map(n=>n.x))-left+300,height=Math.max(...cards.map(n=>n.y))-top+210;
 const view=$('#viewport');
 if(cards.length>1&&view.clientWidth&&view.clientHeight)zoom=Math.min(zoom,view.clientWidth/width,view.clientHeight/height);
 draw();setInspector(true);$('#props').scrollTop=0;
 view.scrollTo(Math.max(0,(left+width/2-36)*zoom-view.clientWidth/2),Math.max(0,(top+height/2-30)*zoom-view.clientHeight/2));
 const animate=()=>{
   for(const ref of same){
     const el=$(`[data-node="${ref.node.id}"]`);
     if(!el)continue;
     if(problem)el.classList.add('diagnostic');
     if(motionEnabled()&&!reducedMotion?.matches)el.animate?.([
       {transform:'none'},{transform:'translateX(-7px) scale(1.04)'},{transform:'translateX(7px) scale(1.04)'},
       {transform:'translateX(-4px)'},{transform:'translateX(3px)'},{transform:'none'}
     ],{duration:470,easing:'ease-out'});
   }
 };
 requestAnimationFrame(animate);
}
function reportBuildError(e){
 const refs=debugCards(project).byNode,errors=[e],ref=refs.get(e.cards?.[0]);
 // After a failed build, check independent steps and both arms in the failing flow.
 if(ref?.parent&&ref.parent.t!=='view'&&ref.parent.t!=='script'&&ref.parent.t!=='migration'&&!e.installer){
   const parent=ref.parent,g=parent.child||parent.methods?.find(m=>m.id===ref.scope.split(':')[1])?.child;
   if(g)try{controllerSource(g,project,isCallback(parent)?parent.p.hookVariable||'data':null,null,parent.t==='filterListener',errors)}catch{}
 }
 const all=new Set(),seen=new Set();
 for(const issue of errors){
   const keys=[...new Set((issue.cards||[]).map(n=>refs.get(n)?.id).filter(Boolean))];
   const key=issue.message+keys.join(',');
   if(seen.has(key))continue;
   seen.add(key);keys.forEach(id=>all.add(id));consoleEvent('error',issue.message,keys);
 }
 if(all.size)focusDebug([...all],true);
 toast(e.message+(all.size>1?' · '+all.size+' related nodes · see Debug':''));
}
function buildAction(fn){
 consoleState.failed.clear();paintDebugCards();
 try{return fn()}catch(e){reportBuildError(e)}
}

function resetConsole(){
 if(consoleState.run)readTrace(true);
 clearTimeout(consoleState.timer);
 Object.assign(consoleState,{events:[],run:null,status:'',filter:'all'});
 consoleState.failed.clear();consoleState.marks.clear();
}
function paintDebugCards(){
 const state=consoleState;
 const button=$('#tools [data-act=debug]');
 button?.classList.toggle('debugActive',!!state.run);
 button?.classList.toggle('debugError',!!state.failed.size);
 const stops=new Set(graphNow().nodes.filter(n=>n.breakpoint).map(n=>n.id));
 for(const card of $$('#canvas [data-node]')){
   const id=scope+'/'+card.dataset.node,mark=state.marks.get(id);
   card.classList.toggle('hasBreakpoint',stops.has(card.dataset.node));
   card.classList.toggle('diagnostic',state.failed.has(id));
   card.classList.toggle('traced',!!mark);
   if(mark)card.dataset.trace=mark;
   else delete card.dataset.trace;
 }
}
function startConsoleRun(id,plan,index){
 consoleState.run=null;resetConsole();paintDebugCards();
 if(!id)return;
 const state=consoleState;
 state.run={id,index,breaks:[...debugCards(project).byNode.keys()].some(n=>n.breakpoint),after:0,busy:false,expires:Date.now()+900000};
 state.status='Tracing '+plan.id+' · latest request highlighted';
 consoleEvent('build','Tracing started · '+plan.method+' '+plan.path);
 paintDebugCards();
 state.timer=setTimeout(()=>readTrace(),1200);
}
function acceptTrace(events,run){
 const state=consoleState,refs=debugCards(project).byKey;
 if(events[0]?.seq>run.after+1)consoleEvent('warning','Older trace events have expired. Showing the latest 300.');
 let errors=0;
 for(const event of events){
   if(event.seq<=run.after)continue;
   run.after=event.seq;
   if(event.kind==='request'){
     state.marks.clear();state.failed.clear();
     consoleEvent('request',event.message);continue;
   }
   const problem=['error','warning'].includes(event.kind);
   let ref=refs.get(event.key);
   if(problem&&event.file&&event.line&&run.index){
     const hit=run.index.lookup(event.file,event.line).find(hit=>!hit.fallback);
     if(hit)ref=refs.get(hit.scope+'/'+hit.node.id)||ref;
   }
   const ids=ref?[ref.id]:[];
   if(ref){
     const marker=event.kind==='iteration'?'#'+event.message.split(' ').pop():event.kind==='branch'?event.message:'✓';
     if(!state.marks.has(ref.id)||event.kind==='branch'||event.kind==='iteration')state.marks.set(ref.id,marker);
     if(ref.parent)state.marks.set('/'+ref.parent.id,'✓');
   }
   if(problem){errors++;for(const id of ids)state.failed.add(id)}
   const location=event.file?event.file+':'+event.line:'';
   const entry=consoleEvent(event.kind,event.message||'',ids,location);
   entry.ms=event.ms;
 }
 if(errors)toast('Debug console · '+errors+' new issue'+(errors===1?'':'s'));
 paintDebugCards();refreshConsole();
}
async function readTrace(stop=false,resume=false){
 const state=consoleState,run=state.run;
 if(!run)return;
 if(run.busy&&!stop){if(resume)run.continueTicket=run.pause?.ticket;return}
 clearTimeout(state.timer);
 if(stop)run.stopping=true;
 run.busy=true;
 try{
   const res=await fetch(location.href,{method:'POST',credentials:'same-origin',redirect:'error',
     headers:{'Content-Type':'application/json','X-Thunder-Run':document.body.dataset.run},
     body:JSON.stringify({traceAction:stop?'stop':resume?'resume':'read',ticket:resume?run.pause?.ticket:undefined,debugId:run.id,after:run.after})});
   const data=await res.json();
   if(state.run!==run||run.stopping&&!stop)return;
   if(!res.ok||!data.ok)throw Error(data.error||'Trace request failed.');
   if(!data.active){
     state.run=null;state.status=stop?'Tracing stopped':'Trace session ended';
     consoleEvent('build',state.status);
   }else{
     run.pause=data.pause||null;
     state.status=run.pause?'Paused · '+(debugCards(project).byKey.has(run.pause.key)?debugNodeName(debugCards(project).byKey.get(run.pause.key)):'Breakpoint')+' · automatic resume within 20 s':'Tracing · latest request highlighted';
     if(run.pause&&!$('dialog').open&&run.shown!==run.pause.ticket){
       run.shown=run.pause.ticket;state.filter='all';openDebugConsole();
     }
   }
   acceptTrace(data.events||[],run);
 }catch(e){
   if(state.run!==run)return;
   run.stopping=false;
   state.status='Could not refresh trace. '+e.message;refreshConsole();
 }finally{
   run.busy=false;
   if(state.run===run&&!run.stopping){
     if(Date.now()>=run.expires){state.run=null;state.status='Trace expired';paintDebugCards();refreshConsole()}
     else if(run.continueTicket&&run.continueTicket===run.pause?.ticket){delete run.continueTicket;readTrace(false,true)}
     else if(run.breaks||$('#debugConsole')?.isConnected&&$('dialog').open)state.timer=setTimeout(()=>readTrace(),run.breaks?1300:2200);
   }
 }
}
globalThis.addEventListener('focus',()=>{if(consoleState.run)readTrace()});
function refreshConsole(){
 const panel=$('#debugConsole');
 if(!panel?.isConnected||!$('dialog').open)return;
 const state=consoleState,refs=debugCards(project).byKey,box=$('#traceEvents');
 const tail=box.scrollHeight-box.clientHeight-box.scrollTop<36;
 $('#debugStatus').textContent=state.status||'Ready · compile errors also appear here';
 $('#traceResume').hidden=!state.run?.pause;
 $('#traceStop').disabled=$('#traceRefresh').disabled=!state.run;
 const selected=state.filter;
 const rows=state.events.map((item,i)=>{
   const problem=['error','warning'].includes(item.kind);
   if(['watch','query','break'].includes(selected)&&selected!==item.kind||selected==='issues'&&!problem||selected==='logs'&&item.kind!=='log'||selected==='trace'&&(!['request','enter','step','branch','iteration','view','route'].includes(item.kind)))return '';
   const nodes=item.ids.map(id=>refs.get(id)).filter(Boolean);
   const labels=nodes.map(n=>debugNodeName(n)).join(' + ');
   const title=[labels,item.message].filter(Boolean).join(' · ');
   return `<div class="eventRow ev-${esc(item.kind)}"><small>${esc(item.kind)}</small><div>${esc(title)}
   ${item.location?'<small>'+esc(item.location)+'</small>':''}</div>
   <small>${item.ms===undefined?'':'+'+esc(item.ms)+' ms'}</small>
   ${nodes.length?`<button data-visit="${i}">${nodes.length>1?'Show '+nodes.length+' nodes':'Go to node'} →</button>`:''}</div>`;
 }).join('');
 box.innerHTML=rows||'<p>No matching events yet. Use Trace Run and exercise your page, or compile to check for errors.</p>';
 if(tail)box.scrollTop=box.scrollHeight;
}
function openDebugConsole(){
 const state=consoleState;
 modal('Debug console',`<div id="debugConsole">
 <div class="debugTools">${btn('traceRun','play','Run with tracing','Trace Run')}
 <button id="traceResume" hidden>▶ Continue</button><button id="preflight">Preflight</button><button id="traceRefresh">Refresh</button><button id="traceStop">Stop tracing</button><button id="traceClear">Clear</button>
 <select id="traceFilter" aria-label="Event filter"><option value="all">All events</option><option value="issues">Errors and warnings</option><option value="trace">Execution trace</option><option value="logs">Debug logs</option><option value="watch">Watches</option><option value="query">SQL queries</option><option value="break">Breakpoints</option></select></div>
 <p id="debugStatus"></p><div id="traceEvents" tabindex="0"></div>
 <p>Preflight checks the graph without running PHP. Set watches and breakpoints under Debug in a PHP node’s properties. Green marks show the latest request. Times are elapsed since tracing began for that request. Trace Run requires local ThunderPHP with sessions enabled. After editing a graph, run it again to refresh the trace.</p></div>`);
 $('#traceFilter').value=state.filter;
 $('#traceFilter').onchange=e=>{state.filter=e.target.value;refreshConsole()};
 $('#traceResume').onclick=()=>readTrace(false,true);
 $('#preflight').onclick=preflight;
 $('#traceRefresh').onclick=()=>readTrace();
 $('#traceStop').onclick=()=>readTrace(true);
 $('#traceClear').onclick=()=>{
   state.events=[];state.failed.clear();state.marks.clear();paintDebugCards();refreshConsole();
 };
 $('#traceEvents').onclick=e=>{
   const btn=e.target.closest('[data-visit]');if(!btn)return;
   const row=state.events[Number(btn.dataset.visit)];
   focusDebug(row.ids,['warning','error'].includes(row.kind));
 };
 refreshConsole();if(state.run)readTrace();
}

function watchPaths(n){
 const paths=[...new Set((n.watch||'').split(',').map(s=>s.trim().replace(/^\$/,'')).filter(Boolean))];
 if(paths.length>10||paths.some(p=>!/^[A-Za-z_]\w*(?:\.\w+)*$/.test(p)||/^(GLOBALS|_SERVER|_SESSION|_ENV|_COOKIE|_FILES|_POST|_GET|_REQUEST)(\.|$)/i.test(p))){
   throw Object.assign(Error('Watch up to ten local variables or dotted paths, separated by commas.'),{cards:[n]});
 }
 return paths;
}
function debugProbe(n,kind){
 if(!liveBuild||kind==='break'&&!n.breakpoint)return '';
 const paths=watchPaths(n);
 if(kind==='watch'&&!paths.length)return '';
 const roots=[...new Set(paths.map(p=>p.split('.')[0]))];
 return traceCall(n,kind,paths.join(','),'['+roots.map(k=>quote(k)+' => $'+k+' ?? null').join(', ')+']');
}
function traceConnection(){
 return liveBuild?`    protected function connect(): \\PDO
    {
        $pdo = parent::connect();
        ($GLOBALS['tvi_db_${liveBuild.id}'] ?? null)?->__invoke($pdo);
        return $pdo;
    }

`:'';
}
function tracedDatabase(){
 return 'new class extends \\Core\\Database { '+traceConnection().replace(/\s+/g,' ')+'}';
}
function probeFields(n){
 if(n.t==='folder')return '';
 return `<details class="probe" ${n.watch||n.breakpoint?'open':''}><summary>Debug · Trace Run</summary>
 <label><input type="checkbox" data-probe="breakpoint" ${n.breakpoint?'checked':''}> Break before this step</label>
 <label>Watch variables<input data-probe="watch" maxlength="300" value="${esc(n.watch||'')}" placeholder="$user.name, total"></label>
 <small>Watch after this step, or before a branch or exit. Breakpoints also show incoming values. Avoid sensitive data.</small></details>`;
}

function preflight(){
 const refs=debugCards(project).byNode,issues=new Map(),warnings=[];
 function report(kind,message,cards=[]){
   const ids=[...new Set(cards.map(n=>refs.get(n)?.id).filter(Boolean))];
   issues.set(kind+message+ids.join(','),{kind,message,ids});
 }
 function fail(e,owner){report('error',e.message,e.cards?.length?e.cards:[owner])}
 try{compile(project,{allowEmpty:true,warnings})}catch(e){fail(e)}
 for(const msg of warnings)report('warning',msg);
 function inspect(g,owner,method){
   const flow=!['view','script','migration'].includes(owner.t);
   const hook=isCallback(owner)?owner.p.hookVariable||'data':null;
   if(flow){
     const errors=[];
     try{controllerSource(g,project,hook,null,owner.t==='filterListener',errors)}catch(e){errors.push(e)}
     errors.forEach(e=>fail(e,owner));
   }
   const next=new Map(g.nodes.map(n=>[n.id,[]]));
   for(const e of g.edges){
     const forward=owner.t!=='view'&&(!flow||e.port==='in');
     next.get(forward?e.a:e.b)?.push(forward?e.b:e.a);
   }
   const reachable=new Set(),queue=[root(g)?.id];
   while(queue.length){
     const id=queue.pop();
     if(reachable.has(id))continue;
     reachable.add(id);queue.push(...(next.get(id)||[]));
   }
   const defined=new Set(['this','_GET','_POST','_SESSION','_SERVER','_COOKIE','_FILES','_REQUEST','_ENV','GLOBALS']);
   const add=v=>v&&defined.add(v.trim().replace(/^\$/,''));
   add(hook);
   for(const arg of (method?.parameters||owner.p.parameters||'').match(/\$[A-Za-z_]\w*/g)||[])add(arg);
   for(const n of g.nodes){
     if(n.mute||n.t==='folder')continue;
     if(!reachable.has(n.id)){report('warning','Disconnected from '+(owner.t==='view'?'Output':'Start')+'. This node may be skipped.',[n]);continue}
     if(!flow)continue;
     try{
       watchPaths(n);
       if(['assign','setExpression'].includes(n.t))add(n.p.variable);
       if(calls.includes(n.t))add(n.p.result);
       for(const f of nameFields(g,n))add(namedVariable(f.shared?g:n,f.key,f.fallback));
     }catch(e){fail(e,n)}
   }
   if(flow)for(const n of nodes(g,'variableRef')){
     if(!n.mute&&reachable.has(n.id)&&n.p.kind==='variable'&&!defined.has(n.p.symbol.trim().replace(/^\$/,'')))
       report('warning','No visible assignment for '+n.p.symbol+'. Check parameters or custom PHP.',[n]);
   }
 }
 for(const n of project.nodes){
   if(n.mute)continue;
   try{
     if(n.child)inspect(n.child,n);
     for(const m of n.methods||[])inspect(m.child,n,m);
   }catch(e){fail(e,n)}
 }
 const state=consoleState;
 state.filter='all';state.failed.clear();
 consoleEvent('build','Preflight · '+root(project).p.name);
 let errors=0;
 for(const {kind,message,ids} of issues.values()){
   consoleEvent(kind,message,ids);
   if(kind==='error'){errors++;ids.forEach(id=>state.failed.add(id))}
 }
 const summary='Preflight · '+errors+' errors · '+(issues.size-errors)+' warnings';
 consoleEvent('build',summary);paintDebugCards();openDebugConsole();
 $('#traceEvents').scrollTop=$('#traceEvents').scrollHeight;
 toast(summary);
 return [...issues.values()];
}

// Put the existing preview on the top layer, keeping its source lookup and highlighting.
function expandCodeButton(id,compact=false){
 return '<button type="button" data-act="expandCode-'+id+'" title="Expand code to fill the window" aria-label="Expand code to fill the window">'+icon('expand')+(compact?'':'Expand')+'</button>';
}
function expandGeneratedCode(id){
 const pre=$('#'+id);
 if(!pre||$('#codeReader')?.open)return;
 const label=id==='source'?$('#caption').textContent:id==='full'?$('#pick').value:id==='chCode'?'Generated PHP · '+$('#chName').value:'Collapse to PHP';
 const reader=document.createElement('dialog'),slot=document.createComment('code position');
 reader.id='codeReader';
 reader.setAttribute('aria-label','Expanded code');
 reader.innerHTML='<div><b></b><button type="button" title="Restore code window (Esc)">'+icon('shrink')+'Restore</button></div>';
 reader.querySelector('b').textContent=label;
 const {scrollTop,scrollLeft,tabIndex}=pre;
 const parent=pre.closest('dialog'),parentY=parent?.scrollTop;
 document.body.append(reader);
 pre.replaceWith(slot);
 reader.append(pre);
 pre.tabIndex=0;
 function restore(){
   if(!reader.isConnected)return;
   const y=pre.scrollTop,x=pre.scrollLeft;
   slot.replaceWith(pre);
   pre.tabIndex=tabIndex;
   reader.close();reader.remove();
   if(parent)parent.scrollTop=parentY;
   pre.scrollTop=y===initialY?scrollTop:y;
   pre.scrollLeft=x===initialX?scrollLeft:x;
 }
 reader.querySelector('button').onclick=restore;
 reader.oncancel=e=>{e.preventDefault();restore()};
 reader.onkeydown=e=>e.stopPropagation();
 reader.showModal();
 pre.focus({preventScroll:true});
 pre.scrollTop=scrollTop;pre.scrollLeft=scrollLeft;
 const initialY=pre.scrollTop,initialX=pre.scrollLeft;
}

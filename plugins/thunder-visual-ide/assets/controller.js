'use strict';
// One registry drives library labels, inspector fields, socket types and PHP output.
const specs=Object.create(null);
const methodList={
 request:'method is_get posted post get all input has_get has_post header server ip uri is_ajax files has_file get_upload_rule get_upload_errors get_upload_error_code has_upload_errors clear_upload_errors set_upload_rule set_upload_extensions set_upload_file_types set_upload_folder set_upload_max_size set_image_dimensions set_verify_images set_file_prefix set_filename_callback upload_files upload_files_detailed',
 session:'get set all has remove clear raw push pop prepend increment decrement flash get_flash has_flash clear_flash old get_old set_old clear_old message auth user pull_user is_admin is_logged_in logout regenerate invalidate',
 database:'table select selectRaw where orWhere whereRaw whereIn whereBetween whereNull whereNested join leftJoin rightJoin groupBy having orderBy limit offset union get first count paginate insert update upsert delete raw reset toSql getBindings getAffectedRows getLastError getLastErrorCode getLastInsertId getLastSqlState',
 image:'resize crop fit_contain process convert_to_webp get_size from_upload from_string save_as output make_thumbnail make_thumbnail_as smart_thumbnail get_thumbnail delete_thumbnails set_thumbnail_dir use_hashed_names set_jpeg_quality set_webp_quality set_png_compression allow_upscale',
 pager:'limit offset current_page get_limit get_offset get_total_rows get_total_pages has_next has_prev next_page prev_page showing_from showing_to is_summary_enabled should_render summary_text render'
};
const configOptions={
 includeStyles:['true','false'],paper:['A4','A3','A5','Letter','Legal'],orientation:['P','L'],pdfMode:['I','D'],
 keyAction:['keep','remove'],numericKeys:['reindex','preserve'],
 fallbackWhen:['falsy','null','nullFalse','blank','false'],fallbackType:['text','number','true','false','array','null'],
 helper:['get_value','set_value','user_can','contains_role','get_param','URL','current_url','current_look_http','plugin_http_path','csrf','csrf_verify','do_action','do_filter','message','dd'],
 source:['post','get','input','all'],literal:['true','false'],cast:['string','int','float','bool','array','object'],
 predicate:['is_array','is_bool','is_callable','is_float','is_int','is_iterable','is_null','is_numeric','is_object','is_resource','is_scalar','is_string'],
 operator:['===','!==','==','!=','>','>=','<','<='],logic:['AND','OR'],kind:['variable','constant'],access:['auto','array','object'],
 chartType:['bar','line','pie','doughnut','radar','polarArea','scatter','bubble'],responsive:['true','false'],legend:['true','false'],beginAtZero:['true','false'],fill:['false','true'],
 prettyPrint:['false','true'],unescapedUnicode:['true','false'],unescapedSlashes:['false','true'],bigIntegersAsStrings:['true','false'],
 origin:['GET','URL','route'],stop:['exit','die'],levelType:['success','fail'],recursive:['true','false'],append:['false','true'],assoc:['true','false'],upscale:['false','true']
};
function define(t,name,p={},inputs=[],outputs=['result'],style='data',options={}){
 const visual={data:['box','#5874c7'],action:['play','#128c80'],branch:['fork','#bb6727'],end:['arrow','#c44966'],dual:['braces','#8252c2']}[style];
 if(!types[t]){types[t]=[name,...visual,p];modes.controller.push(t)}
 else types[t][0]=name;
 specs[t]={inputs,outputs,style,...options};
}
define('helperCall','Helper Call',{helper:'get_value',args:"'message'"},['arguments'],['result'],'dual');
define('permission','Has Permission',{permission:'view-posts'});
define('role','Has Role',{role:'admin'});
define('dataset','Chart Dataset',{label:'Sales',backgroundColor:'#7353dd',borderColor:'#5338bd',borderWidth:'1',fill:'false'},['values']);
define('chart','Chart Builder',{key:'chart',chartType:'bar',title:'',responsive:'true',legend:'true',beginAtZero:'true'},['labels','datasets'],['result'],'action');
for(const [t,name,min] of [['argumentsList','Arguments',0],['arrayBuild','Array',0],['joinValues','Concatenate',2],['maxValue','Maximum',2],['minValue','Minimum',2],['merge','Merge Arrays',2],['conditions','Combine Conditions',2]]){
 const p={count:'2'};
 if(t==='arrayBuild')p.keys='';
 if(t==='joinValues')p.separator='';
 if(t==='conditions')p.logic='AND';
 define(t,name,p,[],['result'],'data',{min});
}
define('column','Array Column',{path:'user.name'},['rows']);
define('filterKeys','Filter Array Keys',{keyAction:'keep',keyList:'',numericKeys:'reindex'},['array']);
define('push','Array Push',{variable:'item',key:''},['array','value','key']);
define('boolean','Boolean',{literal:'true'});
define('cast','Cast Value',{cast:'string'},['value']);
define('emptyCheck','Empty Check',{variable:'user.name'},['value']);
define('property','Get Property',{path:'name',access:'auto'},['value']);
define('hookData','Hook Data Argument');
define('issetCheck','Isset Check',{variable:'user.name'},['value']);
define('nullValue','Null');
define('number','Number',{number:'1'});
define('string','String',{text:'Hello'});
define('pageGet','Page Value Get',{key:'message'});
define('value','Page Value Set',{},['value'],[],'action');
define('requestInput','Request Input',{source:'post',key:'email',fallback:'null'},['request']);
define('typeCheck','Type Check',{predicate:'is_string'},['value']);
define('variableRef','Variable / Constant',{kind:'variable',symbol:'user',path:'',access:'auto'});
define('debugLog','Debug Log',{message:'Checkpoint'},['value'],[],'action');
define('displayData','Display Data · dd()',{},['value'],[],'action');
define('createFolder','Create Folder',{path:'uploads',folderMode:'0755',recursive:'true'},['path'],['created','success'],'dual');
define('deleteFile','Delete File',{folder:'uploads/',path:''},['path'],['success','deleted','error'],'action');
define('arrayMap','Array Map',{mapMode:'trim',mapExpression:'$item'},['array']);
define('tryCatch','Try / Catch',{},[],['error','exception'],'branch',{arms:['pass','fail']});
define('hasFiles','Has Files');
define('fileExists','File Exists',{path:'example.txt'},['path'],['result'],'dual');
modes.controller.push('html');
define('html','Custom HTML',types.html[3],[],['html']);
define('htmlString','HTML String',{code:'<h1>Hello, {{ user.name }}</h1>'},['data'],['html']);
define('viewHtml','View to HTML',{viewId:'',includeStyles:'true'},[],['html'],'dual');
define('pdfCreate','Create PDF · mPDF',{paper:'A4',orientation:'P',pdfTitle:''},[],['pdf'],'dual');
define('pdfWrite','Write PDF HTML · mPDF',{},['pdf','html'],['pdf'],'action');
define('pdfBytes','PDF to String · mPDF',{},['pdf'],['bytes'],'dual');
define('pdfOutput','Output PDF · mPDF',{filename:'report.pdf',pdfMode:'I'},['pdf'],[],'end');
define('readFile','File Get Contents',{path:'example.txt'},['path'],['result','success'],'dual');
define('writeFile','File Put Contents',{path:'example.txt',append:'false'},['path','data'],['bytes','success'],'dual');
define('assign','Assign Variable',{variable:'result'},['value'],['result'],'action');
define('exit','Exit',{stop:'exit'},['value'],[],'end');
define('refresh','Refresh',{},[],[],'end');
define('returnValue','Return',{},['value'],[],'end');
define('unset','Unset Variable',{variable:'user.name'},[],[],'action');
define('actionHook','Run Action Hook',{hook:'after_save'},['data'],[],'action');
define('filterHook','Run Filter Hook',{hook:'format_title'},['data'],['result'],'dual');
define('echo','Echo',{expression:"'Hello!'"},['value'],[],'action');
define('setExpression','Set Variable',{variable:'count',expression:'1'},['expression'],['result'],'action');
define('compare','Compare',{operator:'==='},['left','right']);
define('selectValue','Select Value',{},['condition','ifTrue','ifFalse'],['result']);
define('defaultValue','Default Value',{fallbackWhen:'falsy',fallbackType:'text',fallbackText:''},['value','fallback'],['result']);
define('joinFlow','Join Flow',{},[],[],'action');
define('notGate','NOT Gate',{},['value']);
const repeatSpec={arms:['loopBody','onEmpty'],repeat:true};
define('forEach','For Each',{},['array'],['item','key','index'],'branch',repeatSpec);
define('forLoop','For Loop',{repetitions:'3'},['count'],['index'],'branch',repeatSpec);
define('whileLoop','While',{maximumIterations:'1000'},['condition'],['index'],'branch',repeatSpec);
define('breakLoop','Break',{},[],[],'end');
define('continueLoop','Continue',{},[],[],'end');
define('collectResults','Collect Results',{},['value'],['results'],'action');
const repeatHelp={
 forEach:'Connect an array or iterable. Item, Key and Index (starting at 1) belong to Loop Body. Empty runs once for an empty or non-iterable value. After Loop runs once when finished.',
 forLoop:'Connect a count or set Repetitions. Index starts at 1. Empty runs for zero or negative counts. Connect the next step to After Loop.',
 whileLoop:'The condition is checked before every pass. Use Variable / Constant to read a changing variable. Earlier flow results remain fixed. Leave Maximum iterations blank for no cap. Empty runs if the first test fails.',
 collectResults:'Place inside Loop Body. Each visit appends one value to a new array for this loop. Connect Results to a step on After Loop. Zero visits gives an empty array.',
 breakLoop:'Leave the innermost loop immediately and run After Loop. Already collected values are kept.',
 continueLoop:'Skip the rest of this pass and start the next iteration of the innermost loop.'
};
define('ifElse','If / Else',{},['condition'],[],'branch',{arms:['true','false']});
define('pager','Create Pager',{limit:'20',extras:'2',total:'0'},['limit','extras','total'],['pager','limit','offset','page'],'dual');
define('displayPager','Display Pager',{},['pager'],[],'action');
define('ajax','Is AJAX Request',{},['request']);
define('jsonDecode','JSON to Array',{assoc:'true',bigIntegersAsStrings:'true'},['json'],['result','success','error'],'dual');
define('jsonEncode','Array to JSON',{prettyPrint:'false',unescapedUnicode:'true',unescapedSlashes:'false'},['data'],['json','success','error'],'dual');
define('inputBody','PHP Input',{assoc:'true'},[],['raw','json'],'dual');
define('jsonResponse','JSON Response',{status:'200'},['data'],[],'end');
define('message','Message',{levelType:'success',message:'Saved successfully'},['message'],[],'action');
define('redirect','Redirect',{url:''},['url'],[],'end');
define('urlValue','URL Value',{origin:'GET',key:'id'});
define('csrfVerify','CSRF Verify',{sessionKey:'csrf'},['data'],['valid'],'branch',{arms:['pass','fail']});
define('hash','Password Hash',{},['password']);
define('verifyHash','Password Verify',{},['password','hash']);
define('validate','Validate',{rules:"['email' => ['required', 'email']]"},['data','rules'],['valid','errors','validator'],'branch',{arms:['pass','fail']});
define('sessionGet','Session Get',{key:'username',fallback:'null'},['session']);
define('sessionSet','Session Set',{key:'username'},['session','value'],[],'action');
define('image','Image Processor',{jpeg:'85',png:'7',webp:'80',upscale:'false'},[],['image'],'dual');
for(const [t,label] of Object.entries({request:'Request',session:'Session',database:'Query Builder',image:'Image',pager:'Pager'})){
 if(['request','session','database'].includes(t))define(t+'Service',label+' Service',{},[],[t]);
 define(t+'Method',label+' Method',{method:methodList[t].split(' ')[0],args:t==='database'?"'posts'":''},[t,'arguments'],['result'],'dual',{service:t});
}
for(const t of calls)define(t,types[t][0],{},['arguments'],['result'],'dual');
define('query','Database query',{},[],['result'],'action');
define('param','Route parameter',{},[],[],'action');
define('php','Custom PHP',{},[],[],'action');

const dataSpec=n=>n?.t==='php'&&n.phpPins?{
 inputs:n.phpPins.inputs.map((_,i)=>'input'+i),
 outputs:n.phpPins.outputs.map((_,i)=>'output'+i),
 style:n.phpPins.end?'end':n.phpPins.lazy?'dual':'action'
}:specs[n?.t];
const outName=e=>e.out||'next';
function outputs(n){
 if(n.t==='start')return ['next'];
 const d=dataSpec(n);
 if(!d)return [];
 return [...(d.style==='data'||d.style==='end'?[]:['next']),...(d.arms||[]),...d.outputs];
}
const isControl=out=>['next','true','false','pass','fail','loopBody','onEmpty'].includes(out);
// Split only at list level. A quoted comma or an array default belongs to one parameter.
function functionList(text,kind){
 const s=text.trim(),stack=[],parts=[];
 let start=0,quote='',wrapped=s.startsWith('(');
 const error=msg=>{throw Error('Function '+kind+' · '+msg)};
 for(let i=0;i<s.length;i++){
   const ch=s[i];
   if(quote){if(ch==='\\')i++;else if(ch===quote)quote='';continue}
   if(ch==='"'||ch==="'"){quote=ch;continue}
   if('([{'.includes(ch))stack.push(')]}'['([{'.indexOf(ch)]);
   else if(')]}'.includes(ch)){
     if(stack.pop()!==ch)error('Check the brackets near '+ch+'.');
     if(!stack.length&&i<s.length-1)wrapped=false;
   }else if(!stack.length&&ch===','){
     const part=s.slice(start,i).trim();
     if(!part)error('An entry is missing before a comma.');
     parts.push(part);start=i+1;
   }else if(!stack.length&&ch===';')error('Remove the semicolon.');
 }
 if(stack.length||quote)error('Close the quotation marks and brackets.');
 if(wrapped)return functionList(s.slice(1,-1),kind);
 const last=s.slice(start).trim();if(last)parts.push(last);
 return parts;
}
function functionParams(def){
 const names=new Set(),parts=functionList(def.p.parameters,'parameters');
 let hasDefault=false;
 return parts.map((part,i)=>{
   const eq=part.indexOf('='),head=(eq<0?part:part.slice(0,eq)).trim(),value=eq<0?'':part.slice(eq+1).trim();
   const match=head.match(/^((?:[?\\\w|&()]+(?:\s*[|&]\s*[?\\\w|&()]+)*\s+)?)([&]?\s*(?:\.\.\.)?\s*)\$?([a-zA-Z_]\w*)$/);
   const bad=msg=>{throw Error(def.p.name+' · Parameter '+(i+1)+' · '+msg)};
   if(!match)bad('Use name, $name or string $name, separated by commas.');
   const [,type,modifier,name]=match,variadic=modifier.includes('...');
   if(names.has(name))bad('Duplicate $'+name+'.');
   names.add(name);
   if(hasDefault&&eq<0&&!variadic)bad('Put required parameters before optional parameters.');
   if(eq>=0)hasDefault=true;
   if(eq>=0&&!value)bad('Enter a default value after =.');
   if(variadic&&(eq>=0||i!==parts.length-1))bad('A variadic parameter must be last and cannot have a default.');
   if(/^(void|never|static|self|parent)$/i.test(type.trim()))bad('Invalid function parameter type.');
   const source=type+modifier+phpVariable(name)+(eq<0?'':' = '+value);
   return {name,source,optional:eq>=0||variadic,variadic};
 });
}
function functionPortHint(n){
 const def=n.t==='invoke'?find(project,n.p.functionId):n;
 if(!def)return 'Choose a Function Definition to see its parameter ports.';
 try{
   const params=functionParams(def);
   return def.p.name+'('+params.map(p=>p.source).join(', ')+')';
 }catch(e){return e.message}
}

function signature(n,ctx){
 if(!calls.includes(n.t))return [];
 const def=find(ctx,n.p.modelId||n.p.classId||n.p.functionId);
 if(n.t==='invoke'){
   if(def?.t!=='functionDef')return [];
   try{return functionParams(def).map(p=>p.name)}catch{}
 }
 const params=n.t==='invoke'?def?.p.parameters:availableMethods(def).find(m=>m.id===n.p.methodId)?.parameters;
 if(!params)return [];
 const names=[];let part='',depth=0,q='';
 for(let i=0;i<=params.length;i++){
   const c=params[i]??',';
   if(q){part+=c;if(c==='\\')part+=params[++i]||'';else if(c===q)q='';continue}
   if(c==='"'||c==="'")q=c;
   if('([{'.includes(c))depth++;
   if(')]}'.includes(c))depth--;
   if(c===','&&!depth){
     const match=part.match(/\$([A-Za-z_]\w*)/);
     if(match)names.push(match[1]);part='';
   }else part+=c;
 }
 return names;
}
function controllerInputs(n,ctx){
 if(n.t==='html')return ports(n);
 const d=dataSpec(n);if(!d)return [];
 const inputs=[...(d.style==='data'?[]:['in']),...d.inputs];
 if(d.min!==undefined){
   const count=Math.min(64,Math.max(d.min,parseInt(n.p.count,10)||0));
   for(let i=1;i<=count;i++)inputs.push('item'+i);
 }
 for(const param of signature(n,ctx))inputs.push('arg_'+param);
 if(n.t==='modelCall')inputs.push('model');
 if(n.t==='classCall')inputs.push('object');
 return inputs;
}
function socketLabel(n,key){
 if(dataSpec(n)?.repeat)return ({next:'After Loop',loopBody:'Loop Body',onEmpty:'Empty',in:'flow',item:'Item',key:'Key',index:'Index'})[key]||key;
 if(n.t==='collectResults'&&key==='results')return 'Results';
 if(n.t==='tryCatch'&&['pass','fail','next'].includes(key))return ({pass:'Try',fail:'Catch',next:'After'})[key];
 if(n.t==='selectValue'&&(key==='ifTrue'||key==='ifFalse'))return key==='ifTrue'?'If true':'If false';
 if(key==='next'&&dataSpec(n)?.arms)return n.t==='ifElse'?'After If':'After branch';
 if(n.t==='joinFlow'&&key==='in')return 'After branch';
 if(key==='in')return 'flow';
 if(n.phpPins&&/^(input|output)\d+$/.test(key)){
   const group=key.startsWith('input')?'inputs':'outputs';
   return n.phpPins[group][Number(key.replace(/\D/g,''))]||key;
 }
 if(key.startsWith('arg_'))return '$'+key.slice(4);
 if(/^item\d+$/.test(key)){
   const i=Number(key.slice(4));
   return n.p.keys?.split(',')[i-1]?.trim()||String(i);
 }
 return key;
}
function validControllerEdge(g,a,b,port,out,ctx){
 if(!a||!b||a===b||!outputs(a).includes(out)||!controllerInputs(b,ctx).includes(port))return false;
 return (port==='in')===isControl(out);
}
function controllerChoices(n,k){
 return k==='method'&&dataSpec(n)?.service?methodList[dataSpec(n).service].split(' '):configOptions[k];
}
function validateController(g,ctx){
 const occupied=new Set();
 for(const e of g.edges){
   const out=outName(e);
   if(!validControllerEdge(g,find(g,e.a),find(g,e.b),e.port,out,ctx))throw buildFailure('Invalid flow or value connection.',find(g,e.a),find(g,e.b));
   const keys=['in:'+e.b+':'+e.port];
   if(isControl(out))keys.push('out:'+e.a+':'+out);
   for(const k of keys){if(occupied.has(k))throw Error('This port already has a connection.');occupied.add(k)}
 }
}
function pruneInputs(g,ctx){
 g.edges=g.edges.filter(e=>validControllerEdge(g,find(g,e.a),find(g,e.b),e.port,outName(e),ctx));
}
function eachPHP(ctx,fn){
 for(const node of ctx.nodes){
   if(isCallback(node)||node.t==='functionDef')fn(node.child);
   if(methodOwner(node))for(const m of node.methods)fn(m.child);
 }
}
function phpVariable(value){
 const k=value.trim().replace(/^\$/,'');
 if(!ident(k)||['this','GLOBALS'].includes(k))throw Error('Invalid variable name '+value);
 return '$'+k;
}
function pathExpr(base,path,access='auto'){
 if(!path)return base;
 const keys=path.split('.');
 if(keys.some(k=>!k))throw Error('Use a path like user.name');
 if(access==='auto')return '(static function ($item) { foreach (['+keys.map(quote).join(', ')+'] as $key) { $item = is_array($item) ? ($item[$key] ?? null) : ($item->{$key} ?? null); } return $item; })('+base+')';
 return base+keys.map(k=>access==='array'?'['+quote(k)+']':'->{'+quote(k)+'}').join('');
}
function variablePath(path,unset=false){
 const [base,...keys]=path.split('.');
 const name=base.replace(/^\$/,'')==='this'?'$this':phpVariable(base);
 if(unset&&name==='$this'&&!keys.length)throw Error('Cannot unset $this');
 return pathExpr(unset?name:'('+name+' ?? null)',keys.join('.'),unset?'array':'auto');
}
function decimal(str){
 const x=str.trim();
 if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(x))throw Error('Expected a number, got '+str);
 return x.replace(/^([+-]?)0+(?=\d)/,'$1');
}

// Execution wires determine statement order. Value wires resolve dependencies
// at the first consumer, with separate availability maps for each branch.
// Variable overrides are node metadata. Wires continue to reference stable port keys.
const autoBase=(g,n)=>'$tv'+n.t[0].toUpperCase()+n.t.slice(1)+(n.phpIndex??((g.phpBase||0)+g.nodes.indexOf(n)+1));
const autoOutput=(g,n,key)=>autoBase(g,n)+(key===dataSpec(n)?.outputs[0]?'':'_'+key);
function namedVariable(owner,key,fallback){
 const value=owner.variables?.[key];
 if(!value?.trim())return fallback;
 const name=phpVariable(value);
 if(/^\$(?:_SERVER|_REQUEST|_GET|_POST|_SESSION|_COOKIE|_FILES|_ENV)$/.test(name))throw Error('Choose a local PHP variable instead of '+name+'.');
 return name;
}
const sharedDefaults={database:'$tvdatabase',session:'$tvsession',request:'$tvrequest',rawBody:'$tvRawBody'};
function sharedKey(g,n){
 if(n.t==='inputBody')return 'rawBody';
 const service=({requestService:'request',databaseService:'database',sessionService:'session',sessionGet:'session',sessionSet:'session',requestInput:'request',ajax:'request',urlValue:n.p.origin==='GET'?'request':null})[n.t]||dataSpec(n)?.service;
 return Object.hasOwn(sharedDefaults,service)&&!g.edges.some(e=>e.b===n.id&&e.port===service)?service:null;
}
function modelReceiver(g,n,ctx=project){
 if(!['modelCall','classCall'].includes(n.t))return null;
 const cls=n.t==='classCall';
 if(g.edges.some(e=>e.b===n.id&&e.port===(cls?'object':'model')))return {kind:'wired'};
 if(n.p.instanceMode==='fresh')return {kind:'fresh'};
 const def=find(ctx,cls?n.p.classId:n.p.modelId);
 if(def?.t!==(cls?'classDef':'model'))return null;
 if(def.methods.some(m=>m.child===g))return {kind:'self'};
 const name=def.p.name||'Model';
 return {kind:'shared',key:(cls?'class_':'model_')+def.id,fallback:'$'+name[0].toLowerCase()+name.slice(1)+(cls?'Instance':'Model'),def};
}
function modelModeField(n){
 const recv=modelReceiver(graphNow(),n);
 if(n.t==='classCall'){
   if(recv?.kind==='wired')return '<p><b>Connected instance</b> · The object input supplies this instance. Disconnect it to select Shared or Fresh.</p>';
   return chooseField('instanceMode','Class instance',n.p.instanceMode,[['shared','Shared · reuse in this graph'],['fresh','Fresh · new for this call']])+
    '<p>'+(recv?.kind==='self'?'Uses $this inside this class.':recv?.kind==='fresh'?'Creates an independent object.':'Set the shared name once per class. Wire an object into the object port to use it instead.')+'</p>';
 }
 if(recv?.kind==='wired')return '<p><b>Connected instance</b> · The model input supplies the object. Disconnect it to choose a different mode.</p>';
 return chooseField('instanceMode','Model instance',n.p.instanceMode,[['shared','Shared · reuse in this graph'],['fresh','Fresh · new for this call']])+
 '<p>'+(recv?.kind==='fresh'?'Uses a separate object and leaves the shared instance unchanged.':recv?.kind==='self'?'Calls this model through <code>$this</code>.':'Calls using the same model share one object per graph execution. Unfinished queries can carry filters into later calls.')+'</p>';
}
function nameFields(g,n,ctx=project){
 const d=dataSpec(n),fields=[];
 const add=(key,label,fallback,shared=false)=>fields.push({key,label,fallback,shared});
 if(n.t==='input'&&n.p.errorKey)add('error','Error value','$tvError');
 if(n.t==='viewPager')add('display','Display object','$tvPager');
 if(!d||n.phpPins||['assign','setExpression','pdfWrite'].includes(n.t))return fields;
 if(uploadNode(n)||['imageUpload','resizeUpload','deleteFile'].includes(n.t))add('details','Details',autoOutput(g,n,'details'));
 if(n.t==='forLoop')add('limit','Count',autoOutput(g,n,'limit'));
 if(n.t==='query')add('connection','Database object','$db');
 const recv=modelReceiver(g,n,ctx);
 if(recv?.kind==='shared')add(recv.key,n.t==='classCall'?'Shared class':'Shared model',recv.fallback,true);
 else if(recv?.kind==='fresh'||recv?.kind==='wired')add('instance',recv?.kind==='wired'?'Connected alias':'Instance','');
 const shared=sharedKey(g,n);
 if(shared)add(shared,shared==='rawBody'?'Shared raw body':'Shared '+shared,sharedDefaults[shared],true);
 for(const k of d.outputs){
   if(calls.includes(n.t)&&!g.edges.some(e=>e.a===n.id&&e.port!=='in'))continue;
   const label=calls.includes(n.t)?'Connected result':k[0].toUpperCase()+k.slice(1);
   add(k,label,autoOutput(g,n,k));
 }
 return fields;
}
function checkVariableNames(g,ctx,hook=null){
 const used=new Map(),visited=new Set();
 let checking;
 function reserve(name,custom=false){
   if(!name)return;
   if(used.has(name)&&(custom||used.get(name).custom))throw buildFailure(name+' is already used in this graph. Choose another PHP variable.',used.get(name).node,checking);
   used.set(name,{custom,node:checking});
 }
 if(hook)reserve(phpVariable(hook));
 for(const def of ctx.nodes){
   const owner=def.child===g?def:def.methods?.find(m=>m.child===g);
   if(owner?.t==='functionDef')for(const param of functionParams(owner))reserve('$'+param.name);
   else if(owner)for(const param of (owner.p?.parameters||owner.parameters||'').match(/\$[a-zA-Z_]\w*/g)||[])reserve(param);
 }
 for(const n of g.nodes){
   if(n.mute)continue;
   checking=n;
   buildAt(n,()=>{
   if(['assign','setExpression'].includes(n.t))reserve(phpVariable(n.p.variable));
   if(calls.includes(n.t)&&n.p.result.trim())reserve(phpVariable(n.p.result));
   for(const f of nameFields(g,n,ctx)){
     if(f.shared&&visited.has(f.key))continue;
     if(f.shared)visited.add(f.key);
     const name=namedVariable(f.shared?g:n,f.key,f.fallback);
     if(calls.includes(n.t)&&f.key==='result'&&n.p.result.trim()&&name===phpVariable(n.p.result))continue;
     reserve(name,!!dataSpec(n)?.repeat||n.t==='collectResults'||name!==f.fallback||/^(model|class)_/.test(f.key));
   }
   });
 }
}
function namePanel(n){
 if(n.t==='html'&&mode()!=='controller')return '';
 const g=graphNow(),fields=nameFields(g,n);
 if(!fields.length)return '';
 return `<div class="phpNames"><h3>PHP variables</h3>${fields.map(f=>{
   const raw=(f.shared?g:n).variables?.[f.key]||'';
   return `<label>${f.label}${f.shared?' · whole graph':''}<input autocomplete="off" spellcheck="false" data-var-key="${f.key}" data-shared="${f.shared?'yes':'no'}" placeholder="${esc(f.fallback||'Inline constructor')}" value="${esc(raw)}"></label>`;
 }).join('')}<p>Use names with or without $. Clear a field to restore its default.</p><p id="nameIssue" role="alert">${esc(variableIssue(g,n))}</p></div>`;
}
function variableIssue(g,n){
 try{
   if(mode()==='controller')checkVariableNames(g,project,isCallback(owner())?owner().p.hookVariable:null);
   else for(const f of nameFields(g,n))namedVariable(n,f.key,f.fallback);
   return '';
 }catch(e){return e.message}
}
function renameVariable(g,n,field){
 const key=field.dataset.varKey,target=field.dataset.shared==='yes'?g:n;
 const raw=field.value.trim();
 if(raw)(target.variables??={})[key]=raw;
 else if(target.variables){
   delete target.variables[key];
   if(!Object.keys(target.variables).length)delete target.variables;
 }
 $('#nameIssue').textContent=variableIssue(g,n);
 info();canvas();
}
function verifyVariableMap(owner){
 if(owner.variables===undefined)return;
 if(!owner.variables||typeof owner.variables!=='object'||Array.isArray(owner.variables)||Object.entries(owner.variables).some(([k,v])=>!ident(k)||typeof v!=='string'))throw Error('Invalid variable settings.');
}

function controllerSource(g,ctx,hook='data',focus=null,filter=false,problems=null,capture=null){
 const input=new Map(),execution=new Map(),incoming=new Set(),uses=new Map();
 for(const e of g.edges){
   if(e.port==='in'){execution.set(e.a+':'+outName(e),find(g,e.b));incoming.add(e.b)}
   else {input.set(e.b+':'+e.port,e);uses.set(e.a,(uses.get(e.a)||0)+1)}
 }
 const after=(n,k='next')=>execution.get(n.id+':'+k);
 checkVariableNames(g,ctx,hook);
 const outputName=(n,key)=>namedVariable(n,key,autoOutput(g,n,key));
 const shared=k=>namedVariable(g,k,sharedDefaults[k]);
 const label=n=>n.label||types[n.t][0];
 const lines=[],origins=new WeakMap(),loops=[];
 let seen=new Map(),guarded=new Set();
 // Repeated code has its own lazy-evaluation guards. A cached decision from
 // another iteration must never suppress this pass's value calculation.
 function repeatedScope(fn){
   const outer=[seen,guarded];
   seen=new Map();guarded=new Set();
   try{
     fn();
     return [...guarded].map(id=>autoBase(g,find(g,id))+'Done');
   }finally{[seen,guarded]=outer}
 }
 function freshInputs(cache){
   return new Map([...cache].filter(([id])=>incoming.has(id)||!find(g,id)));
 }
 // Branches copy the availability map. A lazy first use in a branch must
 // also allow the first call after the join to create a missing receiver.
 const entryCache=new Map(),conditionalModels=new Set();
 function emit(n,cache,block,explicit=false){
   return buildAt(n,()=>emitNode(n,cache,block,explicit));
 }
 function emitNode(n,cache,block,explicit){
   if(cache.has(n.id))return cache.get(n.id);
   const p=n.p,d=dataSpec(n),t=n.t,v=d?.outputs.length?outputName(n,d.outputs[0]):autoBase(g,n);
   if(!d||(n.mute&&!focus))return {};
   const fail=msg=>{throw Error(label(n)+' — '+msg)};
   if(!explicit&&d.repeat)fail('Use loop values inside Loop Body. To keep values for After Loop, add Collect Results.');
   if(!explicit&&t==='collectResults')fail('Connect this collector inside Loop Body and use Results on After Loop.');
   if(!explicit&&(incoming.has(n.id)||['action','branch','end'].includes(d.style)))fail('Connect this step earlier in the execution flow.');
   const pre=[],body=[],result={};
   let deferred=null;
   const has=k=>input.has(n.id+':'+k);
   const get=(k,fallback,localCache=cache,steps=pre)=>{
     const edge=input.get(n.id+':'+k);
     if(!edge){
       if(fallback!==undefined)return fallback;
       if(focus)return '$'+k;
       fail('Connect the '+socketLabel(n,k)+' input.');
     }
     const src=find(g,edge.a);
     if(src.mute)fail('The source for '+k+' is muted.');
     const ref=emit(src,localCache,steps,!!focus)[outName(edge)];
     if(capture)capture.refs.set(edge,ref);
     if(!ref)fail('No value available from '+label(src)+'.');
     return ref;
   };
   const set=(key,expr,dest=outputName(n,key))=>{
     body.push(dest+' = '+expr+';');result[key]=dest;return dest;
   };
   const one=expr=>set(d.outputs[0],expr);
   const send=s=>body.push(s);
   const service=k=>get(k,liveBuild&&k==='database'?'('+shared(k)+' ??= '+tracedDatabase()+')':'('+shared(k)+' ??= new \\Core\\'+k[0].toUpperCase()+k.slice(1)+'())');
   const items=()=>controllerInputs(n,ctx).filter(k=>/^item\d+$/.test(k)).map(k=>get(k));
   const flag=s=>s==='true'?'true':'false';
   const args=()=>has('arguments')?'...'+get('arguments'):p.args.trim();
   for(const [k,val] of Object.entries(p)){
     const possible=controllerChoices(n,k);
     if(possible&&!possible.includes(val))fail('Check '+k+'.');
   }
   if(['actionHook','filterHook'].includes(t)&&(!p.hook.trim()||/[\x00-\x1f]/.test(p.hook)))fail('Enter a hook name.');
   if(d.min!==undefined&&(!/^\d+$/.test(p.count)||+p.count<d.min||+p.count>64))fail('Use '+d.min+' to 64 inputs.');
   switch(t){
    case 'php':{
      if(n.phpPins){
        n.phpPins.inputs.forEach((name,i)=>{
          if(focus)return;
          const key='input'+i;
          if(!has(key))fail('Reconnect the '+name+' input.');
          const source=get(key);
          if(source!==name)send(name+' = '+source+';');
        });
        n.phpPins.outputs.forEach((name,i)=>{result['output'+i]=name});
      }
      send(p.code);break;
    }
    case 'helperCall':one(p.helper+'('+args()+')');break;
    case 'permission':one('user_can('+quote(permissionKey(ctx,p.permission))+')');break;
    case 'role':one('contains_role('+quote(p.role)+')');break;
    case 'dataset':one("['label' => "+quote(p.label)+", 'data' => "+get('values')+", 'backgroundColor' => "+quote(p.backgroundColor)+", 'borderColor' => "+quote(p.borderColor)+", 'borderWidth' => "+decimal(p.borderWidth)+", 'fill' => "+flag(p.fill)+"]");break;
    case 'chart':{
      const sets=get('datasets');
      one(`[
    'type' => ${quote(p.chartType)},
    'data' => ['labels' => ${get('labels')}, 'datasets' => isset(${sets}['data']) ? [${sets}] : ${sets}],
    'options' => [
        'responsive' => ${flag(p.responsive)},
        'plugins' => [
            'legend' => ['display' => ${flag(p.legend)}],
            'title' => ['display' => ${p.title?'true':'false'}, 'text' => ${quote(p.title)}]
        ],
        'scales' => ['y' => ['beginAtZero' => ${flag(p.beginAtZero)}]]
    ]
]`);
      send('set_value(['+quote(p.key)+' => '+v+']);');break;
    }
    case 'argumentsList':case 'arrayBuild':{
      const keys=(p.keys||'').split(',').map(k=>k.trim());
      one('['+items().map((x,i)=>(keys[i]?quote(keys[i])+' => ':'')+x).join(', ')+']');break;
    }
    case 'column':one('array_map(static fn($row) => '+pathExpr('$row',p.path)+', '+get('rows')+')');break;
    case 'filterKeys':{
      const source=get('array');
      const keys=[...new Set(p.keyList.split(',').map(k=>k.trim()).filter(Boolean))];
      const fn=p.keyAction==='keep'?'array_intersect_key':'array_diff_key';
      // Match all original keys before changing positions. Only splice our private copy.
      one(fn+'('+source+', array_flip(['+keys.map(quote).join(', ')+']))');
      if(p.numericKeys==='reindex')send(v+' = array_splice('+v+', 0);');
      break;
    }
    case 'push':{
      const array=get('array'),key=has('key')?get('key'):p.key?quote(p.key):'';
      const value=has('value')?get('value'):variablePath(p.variable);
      one(array);send(v+'['+key+'] = '+value+';');break;
    }
    case 'boolean':one(flag(p.literal));break;
    case 'cast':one('('+p.cast+') '+get('value'));break;
    case 'joinValues':one('implode('+quote(p.separator)+', ['+items().join(', ')+'])');break;
    case 'emptyCheck':case 'issetCheck':{
      const val=has('value')?get('value'):variablePath(p.variable);
      one(t==='emptyCheck'?'empty('+val+')':val+' !== null');break;
    }
    case 'property':one(pathExpr(get('value'),p.path,p.access));break;
    case 'hookData':if(!hook)fail('Hook data is available in a Controller, Action Hook or Filter Hook.');one(phpVariable(hook));break;
    case 'maxValue':case 'minValue':case 'merge':one(({maxValue:'max',minValue:'min',merge:'array_merge'})[t]+'('+items().join(', ')+')');break;
    case 'nullValue':one('null');break;
    case 'number':one(decimal(p.number));break;
    case 'string':one(quote(p.text));break;
    case 'pageGet':one('get_value('+quote(p.key)+')');break;
    case 'value':send('set_value(['+quote(p.key)+' => '+get('value',quote(p.value))+']);');break;
    case 'requestInput':one(service('request')+'->'+(!p.key&&p.source==='input'?'post':p.source)+'('+(p.key?quote(p.key)+', '+(p.fallback.trim()||'null'):'')+')');break;
    case 'typeCheck':one(p.predicate+'('+get('value')+')');break;
    case 'variableRef':{
      const symbol=p.symbol.trim();
      if(p.kind==='constant'&&!/^\\?[A-Za-z_]\w*(?:\\[A-Za-z_]\w*)*(?:::[A-Za-z_]\w*)?$/.test(symbol))fail('Invalid constant name.');
      const ref=p.kind==='constant'?symbol:symbol.replace(/^\$/,'')==='this'?'$this':phpVariable(symbol);
      one(pathExpr(ref,p.path,p.access));break;
    }
    case 'databaseService':case 'requestService':case 'sessionService':one(service(d.outputs[0]));break;
    case 'requestMethod':case 'sessionMethod':case 'databaseMethod':case 'imageMethod':case 'pagerMethod':case 'validatorMethod':{
      const svc=['image','pager','validator'].includes(d.service)?get(d.service):service(d.service);
      one(svc+'->'+p.method+'('+args()+')');break;
    }
    case 'debugLog':
      send(traceCall(n,'log',p.message,get('value','null'))||'// Debug Log · Enable tracing in Run.');
      break;
    case 'displayData':send('dd('+get('value')+');');break;
    case 'createFolder':{
      if(!has('path')&&(!p.path.trim()||p.path.includes('\0')))fail('Enter a folder path or connect the path input.');
      const mode=p.folderMode.trim();
      if(!/^0?[0-7]{3}$/.test(mode))fail('Enter octal folder permissions such as 0755 or 0700.');
      const path=get('path',quote(p.path));
      const valid=has('path')?'is_string('+path+') && '+path+" !== '' && !str_contains("+path+', chr(0)) && ':'';
      one(valid+'!file_exists('+path+') && mkdir('+path+', '+mode.padStart(4,'0')+', '+flag(p.recursive)+')');
      set('success',v+' || ('+valid+'is_dir('+path+'))');break;
    }
    case 'html':one(controllerHtml(n,ctx,has,get));break;
    case 'htmlString':{
      const data=has('data')?get('data'):null;
      const chunks=[];let i=0;
      for(const m of p.code.matchAll(/\{\{\s*([a-zA-Z_]\w*(?:\.[\w-]+)*)\s*\}\}/g)){
        if(m.index>i)chunks.push(quote(p.code.slice(i,m.index)));
        const expr=data?'get_nested_value('+data+', '+quote(m[1])+')':fieldPaths(m[1]);
        chunks.push("esc((string) ("+expr+" ?? ''))");i=m.index+m[0].length;
      }
      if(i<p.code.length)chunks.push(quote(p.code.slice(i)));
      one(chunks.join(' . ')||"''");break;
    }
    case 'viewHtml':{
      const view=nodes(ctx,'view').find(x=>x.id===p.viewId&&!x.mute);
      if(!view&&!focus)fail('Select a View to capture.');
      const file=view?.p.file||'example';
      if(!validFileStem(file))fail(fileStemHelp);
      if(!focus&&!nodes(ctx,'view').some(x=>!x.mute&&x.p.look===root(ctx).p.look&&x.p.file===file))
        fail('Add '+file+' to the active Look before capturing it.');
      one(`(static function (bool $withStyles): string {
    $path = current_look('fragments/${file}.php');
    if (!is_file($path)) {
        throw new \\RuntimeException('Missing HTML fragment for ${file} in the active Look.');
    }
    $level = ob_get_level();
    ob_start();
    try {
        (static function ($fragment, $withStyles) {
            require $fragment;
        })($path, $withStyles);
        return (string) ob_get_contents();
    } finally {
        while (ob_get_level() > $level) {
            if (!ob_end_clean()) break;
        }
    }
})(${p.includeStyles})`);
      break;
    }
    case 'pdfCreate':{
      send(`if (!class_exists(\\Mpdf\\Mpdf::class) && is_file(plugin_path('vendor/autoload.php'))) {
    require_once plugin_path('vendor/autoload.php');
}
if (!class_exists(\\Mpdf\\Mpdf::class) && is_file(ROOTPATH . '/vendor/autoload.php')) {
    require_once ROOTPATH . '/vendor/autoload.php';
}
if (!class_exists(\\Mpdf\\Mpdf::class)) {
    throw new \\RuntimeException('Install mPDF in the plugin or framework root with composer require mpdf/mpdf.');
}`);
      one(`new \\Mpdf\\Mpdf(['format' => ${quote(p.paper)}, 'orientation' => ${quote(p.orientation)}])`);
      if(p.pdfTitle.trim())send(v+'->SetTitle('+quote(p.pdfTitle)+');');
      break;
    }
    case 'pdfWrite':{
      const pdf=get('pdf'),html=get('html');
      send(pdf+'->WriteHTML('+html+');');result.pdf=pdf;break;
    }
    case 'pdfBytes':one(get('pdf')+"->Output('', 'S')");break;
    case 'pdfOutput':{
      const filename=p.filename.trim();
      if(!/^[\w-][\w .-]*\.pdf$/i.test(filename))fail('Use a PDF filename such as report.pdf without a directory.');
      send(get('pdf')+'->Output('+quote(filename)+', '+quote(p.pdfMode)+');\nexit;');break;
    }
    case 'tryCatch':one("''");set('exception','null');break;
    case 'arrayMap':{
      const expr=({trim:"is_string($item) ? trim($item) : ''",lower:'strtolower((string) $item)',upper:'strtoupper((string) $item)',integer:'(int) $item',custom:p.mapExpression.trim()})[p.mapMode];
      if(!expr||/<\?|\?>/.test(expr))fail('Provide a PHP expression using $item.');
      one('array_map(static fn($item) => ('+expr+'), (array) '+get('array')+')');break;
    }
    case 'deleteFile':{
      const folder=p.folder.trim().replace(/\/+$/,'');
      if(!/^[\w-]+(?:\/[\w-]+)*$/.test(folder))fail('Choose a relative folder such as uploads/photos/.');
      if(!focus&&!has('path')&&!p.path.trim())fail('Supply a relative file path.');
      const details=set('details',`(static function ($path) {
    if ($path === null || $path === '') return [true, false, ''];
    if (!is_string($path) || !str_starts_with($path, ${quote(folder+'/')}) ||
        !preg_match('~^(?:[A-Za-z0-9_-]+/)+[A-Za-z0-9_-][A-Za-z0-9_.-]*$~D', $path)) {
        return [false, false, 'Invalid file path.'];
    }
    $base = realpath(ROOTPATH);
    if ($base === false) return [false, false, 'Missing root folder.'];
    $file = $base . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $path);
    if (is_link($file)) return [false, false, 'Links are not allowed.'];
    if (!file_exists($file)) return [true, false, ''];
    if (!is_file($file) || realpath($file) !== $file) return [false, false, 'Invalid file location.'];
    $ok = @unlink($file);
    return [$ok, $ok, $ok ? '' : 'Could not delete file.'];
})(${get('path',quote(p.path))})`);
      ['success','deleted','error'].forEach((key,i)=>set(key,details+'['+i+']'));break;
    }
    case 'hasFiles':one('!empty($_FILES)');break;
    case 'fileExists':{
      if(!has('path')&&!p.path.trim())fail('Enter a filename or connect the path input.');
      one('file_exists('+get('path',quote(p.path))+')');break;
    }
    case 'readFile':case 'writeFile':{
      const path=get('path',quote(p.path));
      one(t==='readFile'?'file_get_contents('+path+')':'file_put_contents('+path+', '+get('data')+(p.append==='true'?', FILE_APPEND':'')+')');
      set('success',v+' !== false');break;
    }
    case 'assign':case 'setExpression':set('result',t==='assign'?get('value'):get('expression',p.expression.trim()||'null'),phpVariable(p.variable));break;
    case 'exit':send(p.stop+'('+get('value','')+');');break;
    case 'refresh':send('header("Location: ".current_url());\nexit;');break;
    case 'returnValue':send('return'+(has('value')?' '+get('value'):p.expression.trim()?' '+p.expression.trim():'')+';');break;
    case 'unset':send('unset('+variablePath(p.variable,true)+');');break;
    case 'actionHook':send('do_action('+quote(p.hook.trim())+(has('data')?', '+get('data'):'')+');');break;
    case 'filterHook':one('do_filter('+quote(p.hook.trim())+', '+get('data',"''")+')');break;
    case 'uploadImage':case 'uploadFile':compileUpload({t,p,set,fail,result});break;
    case 'imageUpload':case 'resizeUpload':
      uploadSource({t,p,v,one,set,send,get,has,fail,result});break;
    case 'image':one('new \\Core\\Image()');send(v+'->set_jpeg_quality('+decimal(p.jpeg)+');\n'+v+'->set_png_compression('+decimal(p.png)+');\n'+v+'->set_webp_quality('+decimal(p.webp)+');\n'+v+'->allow_upscale('+flag(p.upscale)+');');break;
    case 'echo':send('echo '+get('value',p.expression.trim()||"''")+';');break;
    case 'conditions':one(items().join(p.logic==='AND'?' && ':' || '));break;
    case 'compare':one(get('left')+' '+p.operator+' '+get('right'));break;
    case 'joinFlow':
      if(!focus&&!g.edges.some(e=>e.b===n.id&&e.port==='in'&&outName(e)==='next'&&dataSpec(find(g,e.a))?.arms))
        fail('Connect Join Flow to the After If or After branch output of a decision.');
      send('// Continue after the branch');break;
    case 'selectValue':{
      const condition=get('condition'),a=[],b=[];
      // Each choice can use earlier results, but its own work stays local.
      const yes=get('ifTrue',undefined,new Map(cache),a);
      const no=get('ifFalse',undefined,new Map(cache),b);
      if(!a.length&&!b.length)one(condition+' ? '+yes+' : '+no);
      else{
        const arm=(steps,ref)=>indent((steps.length?render(steps)+'\n':'')+v+' = '+ref+';');
        deferred={node:n,a,b,compose:()=>'if ('+condition+') {\n'+arm(a,yes)+'\n} else {\n'+arm(b,no)+'\n}'};
        result.result=v;send('');
      }
      break;
    }
    case 'defaultValue':{
      const value=get('value'),pending=[];
      let fallback;
      if(has('fallback'))fallback=get('fallback',undefined,new Map(cache),pending);
      else if(p.fallbackType==='number')fallback=decimal(p.fallbackText);
      else if(p.fallbackType==='text')fallback=quote(p.fallbackText);
      else fallback=p.fallbackType==='array'?'[]':p.fallbackType;
      const test=x=>({
        falsy:'!'+x,null:x+' === null',false:x+' === false',
        nullFalse:x+' === null || '+x+' === false',blank:x+" === null || "+x+" === ''"
      })[p.fallbackWhen];
      if(pending.length){
        // The fallback graph is a conditional path. Never evaluate its dependencies early.
        deferred={node:n,a:pending,b:[],compose:()=>v+' = '+value+';\nif ('+test(v)+') {\n'+
          indent(render(pending)+'\n'+v+' = '+fallback+';')+'\n}'};
        result.result=v;send('');
      }else if(p.fallbackWhen==='falsy')one(value+' ?: '+fallback);
      else if(p.fallbackWhen==='null')one(value+' ?? '+fallback);
      else one('('+test(value)+') ? '+fallback+' : '+value);
      break;
    }
    case 'notGate':one('!'+get('value'));break;
    case 'forEach':case 'forLoop':case 'whileLoop':{
      for(const key of d.outputs)result[key]=outputName(n,key);
      result.collections=new Map();
      if(t==='forEach')result.source=get('array');
      if(t==='forLoop'){
        if(!has('count')&&(!/^\d+$/.test(p.repetitions.trim())||!Number.isSafeInteger(+p.repetitions)))fail('Enter a non-negative whole number of repetitions.');
        result.limit=outputName(n,'limit');
        result.count=has('count')?'max(0, (int) ('+get('count')+'))':String(+p.repetitions);
      }
      if(t==='whileLoop'){
        const cap=p.maximumIterations.trim();
        if(cap&&(!/^\d+$/.test(cap)||!Number.isSafeInteger(+cap)||+cap<1))fail('Use a positive whole number for Maximum iterations or leave it blank.');
        result.cap=cap?String(+cap):'';
        result.testSteps=[];
        result.passCache=freshInputs(cache);
        result.testReset=repeatedScope(()=>{result.test=get('condition',undefined,result.passCache,result.testSteps)});
      }
      break;
    }
    case 'breakLoop':case 'continueLoop':
      if(!focus&&!loops.length)fail('Place this step inside a Loop Body.');
      send(t==='breakLoop'?'break;':'continue;');break;
    case 'collectResults':{
      const owner=loops.at(-1);
      if(!owner&&!focus)fail('Connect Collect Results inside a Loop Body.');
      const value=get('value');
      if(owner)owner.collections.set(n.id,result);
      else send(v+' = [];');
      result.results=v;send(v+'[] = '+value+';');break;
    }
    case 'ifElse':result.condition=get('condition');break;
    case 'modelCall':case 'classCall':case 'invoke':{
      const keys=signature(n,ctx).map(name=>'arg_'+name);
      let params=args();
      if(t==='invoke'){
        const fn=find(ctx,p.functionId);
        if(fn?.t!=='functionDef'||fn.mute)fail('Choose an active Function Definition.');
        const fields=functionParams(fn),wired=keys.some(has);
        if(!has('arguments')&&!wired&&params){
          const parts=functionList(params,'arguments');
          params=parts.join(', ');
          if(!parts.some(a=>a.startsWith('...'))){
            const filled=new Set(parts.map((a,i)=>a.match(/^([a-zA-Z_]\w*)\s*:(?!:)/)?.[1]||fields[i]?.name));
            const missing=fields.filter(p=>!p.optional&&!filled.has(p.name));
            if(missing.length)fail('Supply '+missing.map(p=>'$'+p.name).join(', ')+' for '+fn.p.name+'().');
          }
        }else if(!has('arguments')){
          const missing=fields.filter(p=>!p.optional&&!has('arg_'+p.name));
          if(missing.length)fail('Connect '+missing.map(p=>'$'+p.name).join(', ')+' for '+fn.p.name+'().');
        }
      }
      const method=t==='modelCall'&&find(ctx,p.modelId)?.methods?.find(m=>m.id===p.methodId);
      if(method?.chain&&!focus&&!has('arguments')&&(keys.some(has)||!params.trim())){
        const required=compileChain(find(ctx,p.modelId),method.chain,method.id).sorted.filter(a=>!a.optional&&!has('arg_'+a.name));
        if(required.length)fail('Supply required parameters for '+method.name+'() · '+required.map(a=>a.name).join(', '));
      }
      if(keys.some(has)){
        if(has('arguments'))fail('Use either the Arguments port or individual parameters.');
        const end=keys.map(has).lastIndexOf(true);
        const supplied=keys.slice(0,end+1);
        // PHP named arguments keep the method's own defaults when just a pager is wired.
        if((t==='invoke'||method?.chain||method?.name==='getAllOrdered'&&method.parameters===commonMethods.find(([name])=>name==='getAllOrdered')[1])&&supplied.some(k=>!has(k))){
          params=supplied.filter(has).map(k=>k.slice(4)+': '+get(k)).join(', ');
        }else params=supplied.map(k=>get(k)).join(', ');
      }
      const dest=p.result.trim()?phpVariable(p.result):uses.has(n.id)?v:'';
      const source=t==='modelCall'&&has('model')?get('model'):t==='classCall'&&has('object')?get('object'):'';
      if(t==='modelCall'&&!source&&['builtin:update','builtin:delete'].includes(p.methodId))fail('Connect the result of a filtered query to model before updating or deleting rows.');
      const recv=modelReceiver(g,n,ctx);
      let receiver=source;
      if(recv?.kind==='self')receiver='$this';
      if(recv?.kind==='shared'){
        receiver=namedVariable(g,recv.key,recv.fallback);
        if(focus)send('// '+receiver+' is shared in this graph and created on first use.');
        else if(!cache.has(recv.key)){
          if(cache!==entryCache)conditionalModels.add(receiver);
          const op=conditionalModels.has(receiver)?' ??= ':' = ';
          send(receiver+op+'new \\'+phpNamespace(ctx)+'\\'+recv.def.p.name+'();');
          cache.set(recv.key,true);
        }
      }
      const alias=t==='invoke'||recv?.kind==='shared'||recv?.kind==='self'?'':namedVariable(n,'instance','');
      send(callSource({...n,p:{...p,args:params,result:dest}},ctx,alias,receiver));
      if(dest&&dest!==v&&uses.has(n.id))one(dest);else result.result=dest;break;
    }
    case 'pager':{
      one('new \\Core\\Pager('+['limit','extras','total'].map(k=>has(k)?get(k):decimal(p[k])).join(', ')+')');
      if(p.pageKey.trim())send('set_value(['+quote(p.pageKey.trim())+' => '+v+']);');
      set('limit',v+'->limit()');set('offset',v+'->offset()');set('page',v+'->current_page()');break;
    }
    case 'displayPager':send(get('pager')+'->display();');break;
    case 'ajax':one(service('request')+'->is_ajax()');break;
    case 'jsonDecode':{
      const src=get('json'),flags=p.bigIntegersAsStrings==='true'?', 512, JSON_BIGINT_AS_STRING':'';
      one(`is_string(${src}) ? json_decode(${src}, ${flag(p.assoc)}${flags}) : null`);
      const ok=set('success',`is_string(${src}) && json_last_error() === JSON_ERROR_NONE`);
      set('error',`${ok} ? null : (is_string(${src}) ? json_last_error_msg() : 'Expected a JSON string.')`);
      break;
    }
    case 'jsonEncode':{
      const flags=[];
      if(p.prettyPrint==='true')flags.push('JSON_PRETTY_PRINT');
      if(p.unescapedUnicode==='true')flags.push('JSON_UNESCAPED_UNICODE');
      if(p.unescapedSlashes==='true')flags.push('JSON_UNESCAPED_SLASHES');
      one('json_encode('+get('data')+(flags.length?', '+flags.join(' | '):'')+')');
      const ok=set('success',v+' !== false');
      set('error',ok+' ? null : json_last_error_msg()');
      break;
    }
    case 'inputBody':one("("+shared("rawBody")+" ??= file_get_contents('php://input'))");set('json','json_decode('+v+', '+flag(p.assoc)+')');break;
    case 'jsonResponse':
      if(!/^[1-5]\d\d$/.test(p.status))fail('Use an HTTP status between 100 and 599.');
      send("http_response_code("+p.status+");\nheader('Content-Type: application/json; charset=utf-8');\necho json_encode("+get('data')+", JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);\nexit;");break;
    case 'message':send('message('+quote(p.levelType)+', '+get('message',quote(p.message))+');');break;
    case 'redirect':{
      const url=p.url.trim();
      let destination;
      if(has('url'))destination=get('url');
      else if(!url){
        if(!focus)fail('Enter a destination path or connect the URL input.');
        destination=get('url');
      }else{
        if(/[\r\n]/.test(url))fail('Enter a single-line destination path.');
        if(url==='current_url()')fail('Use Refresh for the current page or enter a destination path.');
        destination=/^\$[A-Za-z_]\w*$/.test(url)?phpVariable(url):quote(url);
      }
      send('redirect('+destination+');\nexit;');break;
    }
    case 'urlValue':one(p.origin==='GET'?service('request')+'->get('+quote(p.key)+')':p.origin==='route'?'get_param('+quote(p.key)+')':'URL('+(/^\d+$/.test(p.key)?String(Number(p.key)):quote(p.key))+')');break;
    case 'csrfVerify':one('csrf_verify('+get('data','$_POST')+', '+quote(p.sessionKey)+')');result.condition=v;break;
    case 'hash':one('password_hash('+get('password')+', PASSWORD_DEFAULT)');break;
    case 'verifyHash':one('password_verify('+get('password')+', '+get('hash')+')');break;
    case 'validator':{
      one('new \\Core\\Validate('+get('data')+')');
      send(v+'->setRules('+get('rules',p.rules.trim()||'[]')+');');break;
    }
    case 'validateForm':{
      const form=formDefinition(ctx,p.formId),data=get('data');
      const rules=set('rules',form.rules);
      const validator=set('validator','new \\Core\\Validate('+data+')');
      send(validator+'->setRules('+rules+');');
      one(validator+'->validate()');
      const errors=set('errors',validator+'->getErrors()');
      if(p.errorsKey)send('set_value(['+quote(p.errorsKey)+' => '+errors+']);');
      if(p.valuesKey)send('set_value(['+quote(p.valuesKey)+' => array_filter(array_intersect_key('+data+', array_flip('+form.safe+')), \'is_scalar\')]);');
      result.condition=v;break;
    }
    case 'validate':{
      const validator=set('validator','new \\Core\\Validate('+get('data')+')');
      send(validator+'->setRules('+get('rules',p.rules.trim()||'[]')+');');
      one(validator+'->validate()');set('errors',validator+'->getErrors()');result.condition=v;break;
    }
    case 'sessionGet':one(service('session')+'->get('+quote(p.key)+', '+(p.fallback.trim()||'null')+')');break;
    case 'sessionSet':send(service('session')+'->set('+quote(p.key)+', '+get('value')+');');break;
    case 'query':{
      const db=namedVariable(n,'connection','$db');
      send(db+' = '+(liveBuild?tracedDatabase():'new \\Core\\Database')+';');
      one(db+'->query('+quote(p.sql)+')');
      send('set_value(['+quote(p.key)+' => '+v+']);');break;
    }
    default:send(snippet(n,ctx));
   }
   cache.set(n.id,result);
   if(origins?.has(pre)){
     if(!origins.has(block))origins.set(block,new Map());
     for(const [i,origin] of origins.get(pre)){
       origins.get(block).set(block.length+i,origin);
       const entry=seen.get(origin.id);
       if(entry?.block===pre){entry.block=block;entry.index+=block.length}
     }
   }
   block.push(...pre);
   if(liveBuild&&d.arms&&!body.length)body.push('');
   if(body.length){
     if(origins){
       if(!origins.has(block))origins.set(block,new Map());
       origins.get(block).set(block.length,n);
     }
     const early=d.style==='end'||d.arms;
     const watch=debugProbe(n,'watch');
     const prefix=debugProbe(n,'break')+(t==='debugLog'?'':traceCall(n))+(early?watch:'');
     const suffix=!early&&watch?' '+watch:'';
     const code=deferred?{...deferred,compose:()=>prefix+deferred.compose()+suffix}:prefix+body.join('\n')+suffix;
     if(!explicit&&seen.has(n.id)){
       const entry=seen.get(n.id);
       const done=autoBase(g,n)+'Done';
       const guardCode=src=>'if (!isset('+done+')) {\n'+indent(src+'\n'+done+' = true;')+'\n}';
       const wrap=src=>typeof src==='string'?guardCode(src):{...src,compose:()=>guardCode(src.compose())};
       if(!guarded.has(n.id)){entry.block[entry.index]=wrap(entry.code);guarded.add(n.id)}
       block.push(wrap(code));
     }else{
       seen.set(n.id,{block,index:block.length,code});block.push(code);
     }
   }
   return result;
 }
 function walk(first,cache,block){
   for(let n=first;n;n=after(n)){
     if(n.mute||n.t==='debugLog'&&!liveBuild)continue;
     const d=dataSpec(n);
     let r;
     try{r=emit(n,cache,block,true)}
     catch(e){
       if(!problems)throw e;
       problems.push(e);
       r=Object.fromEntries((d?.outputs||[]).map(key=>[key,'null']));
       cache.set(n.id,r);
     }
     if(d?.style==='end')break;
     if(d?.arms){
       const a=[],b=[];
       if(d.repeat){
         if(!r.collections)continue;
         loops.push(r);
         try{r.reset=repeatedScope(()=>walk(after(n,'loopBody'),r.passCache||new Map(cache),a))}
         finally{loops.pop()}
         cache.delete(n.id);
         for(const [id,value] of r.collections)cache.set(id,value);
       }else walk(after(n,d.arms[0]),new Map(cache),a);
       walk(after(n,d.arms[1]),new Map(cache),b);
       block.push({test:r.condition,a,b,node:n,values:r});
     }
   }
 }
 function renderRepeat(n,r,a,b){
   const index=r.index,init=[...r.collections.values()].map(c=>c.results+' = [];'),body=[];
   const reset=keys=>keys?.length?'unset('+keys.join(', ')+');':'';
   let header;
   if(n.t==='forLoop'){
     init.push(r.limit+' = '+r.count+';');
     header='for ('+index+' = 1; '+index+' <= '+r.limit+'; ++'+index+')';
   }else{
     init.push(index+' = 0;');
     if(n.t==='forEach')header='foreach (is_iterable('+r.source+') ? '+r.source+' : [] as '+r.key+' => '+r.item+')';
     else{
       header='while ('+(r.cap?index+' < '+r.cap:'true')+')';
       body.push(reset(r.testReset),render(r.testSteps),'if (!('+r.test+')) { break; }');
     }
   }
   body.push(n.t==='forLoop'?'':'++'+index+';',traceCall(n,'iteration','Iteration',index),reset(r.reset),render(a));
   let php=init.join('\n')+'\n'+header+' {\n'+indent(body.filter(Boolean).join('\n'))+'\n}';
   if(b.length)php+='\nif ('+(n.t==='forLoop'?r.limit:index)+' === 0) {\n'+indent(traceCall(n,'branch','empty')+render(b))+'\n}';
   return php;
 }
 function render(block){
   return block.map((x,i)=>{
     if(x.compose)return sourceSpan(x.node,x.compose());
     if(typeof x==='string')return sourceSpan(origins?.get(block)?.get(i),x);
     if(dataSpec(x.node)?.repeat)return sourceSpan(x.node,renderRepeat(x.node,x.values,x.a,x.b));
     if(x.node.t==='tryCatch'){
       const {error,exception}=x.values;
       const arm=(name,steps)=>(liveBuild?traceCall(x.node,'branch',name)+'\n':'')+render(steps);
       return sourceSpan(x.node,'try {\n'+indent(arm('pass',x.a))+'\n} catch (\\Throwable '+exception+') {\n'+indent(error+' = '+exception+'->getMessage();\n'+arm('fail',x.b))+'\n}');
     }
     // A failure-only arm is a guard. Preserve both trace events in debug builds.
     if(!liveBuild&&!x.a.length&&x.b.length){
       return sourceSpan(x.node,'if (!'+x.test+') {\n'+indent(render(x.b))+'\n}');
     }
     if(liveBuild){
       const arms=dataSpec(x.node).arms;
       return sourceSpan(x.node,'if ('+x.test+') { '+traceCall(x.node,'branch',arms[0])+'\n'+indent(render(x.a))+'\n} else { '+traceCall(x.node,'branch',arms[1])+(x.b.length?'\n'+indent(render(x.b))+'\n':'')+'}');
     }
     return sourceSpan(x.node,'if ('+x.test+') {\n'+indent(render(x.a))+'\n}'+(x.b.length?' else {\n'+indent(render(x.b))+'\n}':''));
   }).join('\n\n');
 }
 if(capture)Object.assign(capture,{lines,origins,render});
 if(focus){
   if(focus.t==='start')return '// Execution starts here';
   if(focus.t==='folder')return focus.p.name;
   const r=emit(focus,new Map(),lines,true);
   if(dataSpec(focus)?.repeat)lines.push(renderRepeat(focus,r,['// Loop Body'],['// Empty'])+'\n// After Loop');
   if(focus.t==='tryCatch')lines.push('try {\n    // Try\n} catch (\\Throwable '+r.exception+') {\n    '+r.error+' = '+r.exception+'->getMessage();\n    // Catch\n}');
   if(r.condition)lines.push('if ('+r.condition+') {\n    // '+dataSpec(focus).arms.join(' / ')+'\n}');
 }else{
   walk(after(root(g)),entryCache,lines);
   if(filter&&!origins.get(lines)?.get(lines.length-1)?.phpPins?.returns&&!/^(?:return\b|exit\b|die\b)/.test(lines.at(-1)||''))lines.push('return '+phpVariable(hook)+';');
 }
 const init=[...conditionalModels].map(name=>name+' = null;\n').join('');
 return traceCall(root(g),'enter')+debugProbe(root(g),'break')+debugProbe(root(g),'watch')+init+render(lines)+'\n';
}

const validColorName=k=>/^[A-Za-z][A-Za-z0-9_-]*$/.test(k)&&!Object.hasOwn(Object.prototype,k);
function hexInput(name,value){
 return `<input class="hexColor" type="text" data-hex="${esc(name)}" aria-label="${esc(name||'New color')} hex value" title="Hex color, for example #af4646 or #abc" spellcheck="false" autocomplete="off" placeholder="#rrggbb" value="${esc(value)}">`;
}
function syncPalette(n,input,commit=false){
 const row=input.parentElement,picker=row.querySelector('input[type=color]'),hex=row.querySelector('.hexColor');
 const raw=(input===picker?picker:hex).value.trim().replace(/^#/,'');
 const short=/^[a-f\d]{3}$/i.test(raw);
 const valid=short||/^[a-f\d]{6}$/i.test(raw);
 hex.setCustomValidity(valid?'':'Enter three or six hexadecimal digits, for example #af4646.');
 if(!valid){
   if(commit)hex.reportValidity();
   return;
 }
 if(short&&!commit)return;
 const value='#'+(short?raw.replace(/./g,'$&$&'):raw).toLowerCase();
 picker.value=value;
 if(input===picker||commit)hex.value=value;
 const key=hex.dataset.hex;
 if(key&&n.p.colors[key]!==value){
   n.p.colors[key]=value;info();canvas();
 }
}
function paletteAdd(n){
 const hex=$('#props .newColor .hexColor');
 if(hex?.reportValidity&&!hex.reportValidity())return;
 const field=$('#colorName'),k=field.value.trim().replace(/^--/,'');
 if(!validColorName(k)||Object.hasOwn(n.p.colors,k))return toast('Use a unique name beginning with a letter, such as warning-text.');
 remember();n.p.colors[k]=$('#colorValue').value;draw();
}
function paletteField(k,v){
 const basic=Object.hasOwn(themes.Iris,k);
 return `<div class="colorLine"><input aria-label="${esc(k)}" data-key="${esc(k)}" type="color" value="${esc(v)}">${hexInput(k,v)}<code>--${esc(k)}</code>${basic?'':btn('removeColor-'+k,'trash','Remove color')}</div>`;
}
function nodeTitle(n,owner=current()){
 if(n.label?.trim())return n.label.trim();
 const p=n.p;
 if(n.t==='importHtml'){
   const src=sharedSources(project,owner).find(s=>s.id===p.sharedId);
   return src?sharedName(src):'Choose shared HTML';
 }
 if(n.t==='zipPackage')return n.archiveName||'Choose a ZIP';
 if(n.t==='folder'||n.t==='plugin')return p.name;
 if(calls.includes(n.t)){
   const def=find(project,p.modelId||p.functionId||p.classId);
   return availableMethods(def).find(m=>m.id===p.methodId)?.name||def?.p.name||'Choose a call';
 }
 if(n.t==='view')return p.file+'.php';
 if(isCallback(n)&&n.t!=='controller')return p.hook||types[n.t][0];
 if(n.t==='helperCall')return p.helper+'()';
 if(n.t==='variableRef')return (p.kind==='variable'?'$':'')+p.symbol;
 if(n.t==='viewAsset')return viewAssets(project,owner).find(a=>a.id===p.assetId)?.p.filename||'Select an asset';
 if(n.t==='loop')return p.repeat==='Array'?'Each '+p.item+' in '+p.array:'Repeat × '+p.count;
 if(Object.hasOwn(alterKinds,n.t))return p.column||p.indexName||p.indexColumns||p.constraintName||types[n.t][0];
 if(n.t==='string'||n.t==='viewString')return p.text||'Empty string';
 if(n.t==='start')return 'Start';
 if(n.t==='returnValue')return p.expression||'Return';
 if(n.t==='theme')return 'Page palette';
 if(n.t==='jsonDecode')return p.assoc==='true'?'Decode as arrays':'Decode as objects';
 if(n.t==='jsonEncode')return p.prettyPrint==='true'?'Pretty JSON':'Compact JSON';
 if(n.t==='arrayBuild')return p.keys||p.count+' items';
 if(n.t==='argumentsList')return p.count+' arguments';
 if(n.t==='output')return p.title||'Page';
 if(n.t==='viewHtml')return find(project,p.viewId)?.p.file||'Choose a View';
 if(n.t==='htmlString')return 'HTML String';
 if(n.t==='pdfCreate')return p.paper+(p.orientation==='P'?' portrait':' landscape');
 if(n.t==='pdfOutput')return (p.pdfMode==='I'?'Open ':'Download ')+p.filename;
 if(n.t==='filterKeys')return (p.keyAction==='keep'?'Keep ':'Remove ')+(p.keyList.trim()||'array keys');
 if(n.t==='selectValue')return 'Choose by condition';
 if(n.t==='defaultValue')return ({falsy:'If falsy',null:'If null',nullFalse:'If null or false',blank:'If null or empty text',false:'If false'})[p.fallbackWhen];
 if(n.t==='forLoop')return graphNow().edges.some(e=>e.b===n.id&&e.port==='count')?'Use connected count':'Repeat × '+p.repetitions;
 if(n.t==='whileLoop')return p.maximumIterations?'Up to '+p.maximumIterations+' passes':'No iteration limit';
 if(n.t==='forEach')return 'For each item';
 if(n.t==='joinFlow')return 'Continue here';
 if(n.t==='ifElse')return 'Check condition';
 return p.method&&dataSpec(n)?.service?p.method+'()':p.permission||p.role||p.hook||p.literal||p.number||p.variable||p.symbol||p.operator||p.expression||p.message||p.path&&n.t!=='route'&&p.path||summary(n)||types[n.t][0];
}
let activeSocket='next';
// Walk execution forward, then value dependencies backward. This is a
// structural hint, so both sides of a conditional may be marked on demand.
function executionHints(g){
 const byId=new Map(g.nodes.map(n=>[n.id,n])),links=new Map(),wired=new Set(),used=new Set(),next=new Set();
 for(const e of g.edges){
   const flow=e.port==='in',from=flow?e.a:e.b;
   if(flow){wired.add(e.b);next.add(e.a)}
   if(!links.has(from))links.set(from,[]);
   links.get(from).push(e);
 }
 const start=g.nodes.find(n=>n.t==='start');
 if(start)used.add(start.id);
 for(const id of used){
   const n=byId.get(id);
   if(!n)continue;
   const explicit=n===start||wired.has(id);
   for(const e of links.get(id)||[]){
     if(e.port==='in'){
       if(explicit&&(!n.mute||outName(e)==='next'))used.add(e.b);
     }else if(!n.mute&&!wired.has(e.a)){
       const src=byId.get(e.a),kind=dataSpec(src)?.style;
       if(!src?.mute&&(kind==='dual'||kind==='data'))used.add(e.a);
     }
   }
 }
 return n=>{
   const style=dataSpec(n)?.style;
   const kind=style==='dual'?'Dual':style==='data'?'Data':'Flow';
   const auto=kind==='Dual'&&!wired.has(n.id)&&used.has(n.id)&&!n.mute;
   let tip;
   if(n.mute)tip='Muted. This step is skipped.';
   else if(n===start)tip='Execution begins here. Connect next to the first step.';
   else if(kind==='Data')tip='Supplies a value when a connected step needs it.';
   else if(kind==='Flow')tip='Requires an execution path from Start. Flow wires determine when it runs.';
   else if(auto)tip='On demand. A connected step uses this value. Connect flow to schedule it explicitly. The next output only runs on an explicit flow path.';
   else if(wired.has(n.id))tip=used.has(n.id)?'Explicit timing. Runs at this step in the flow, even if the result is unused.':'The flow input is wired, but its path does not reach Start.';
   else tip='Connect a value output for on-demand use or connect flow to set the execution order.'+(next.has(n.id)?' The next wire alone cannot start this step.':'');
   return {kind,auto,tip};
 };
}
function executionBadge({kind,auto,tip}){
 return '<strong class="execBadge exec'+kind+(auto?' onDemand':'')+'" title="'+esc(tip)+'" aria-label="'+kind+'. '+esc(tip)+'">'+kind+'</strong>';
}
function controllerButtons(n,inputs,hint){
 const keys=inputs?controllerInputs(n,project):outputs(n);
 if(!keys.length)return '';
 return `<div class="sockets ${inputs?'incoming':'outgoing'}">`+keys.map(k=>{
   const control=inputs?k==='in':isControl(k);
   const active=!inputs&&wire===n.id&&activeSocket===k;
   const dim=control&&hint?.auto;
   const label=socketLabel(n,k),afterBranch=!inputs&&k==='next'&&!!dataSpec(n)?.arms;
   return `<button class="port ${dim?'autoPort ':''}${control?'control':'data'} ${afterBranch?'afterBranch ':''}${inputs?'':'out'} ${active?'armed':''}" ${inputs?'data-port':'data-out'}="${k}" title="${dim?esc(label+' · '+hint.tip):afterBranch?(dataSpec(n)?.repeat?'Run once after the loop':'Run once after either branch finishes'):(inputs?'Input':'Output')+' · '+esc(label)}">${esc(label)}</button>`;
 }).join('')+'</div>';
}
function libraryFunction(t){if(Object.hasOwn(repeatHelp,t))return ({forEach:'foreach loop iterable',whileLoop:'while loop',collectResults:'loop collect array',breakLoop:'break loop',continueLoop:'continue loop'})[t]||'for loop';return t==='arrayMap'?'array_map':t==='deleteFile'?'unlink':['actionHook','viewAction'].includes(t)?'do_action':['filterHook','viewFilter'].includes(t)?'do_filter':t==='filterKeys'?'array_splice array_diff_key array_intersect_key keep remove filter keys':t==='jsonDecode'?'json_decode':t==='jsonEncode'?'json_encode':t==='createFolder'?'mkdir':t==='fileExists'?'file_exists':t==='readFile'?'file_get_contents':t==='writeFile'?'file_put_contents':null}
function controllerHint(n){
 if(n.t==='folder')return '';
 const hint=executionHints(graphNow())(n);
 return '<div class="execInfo">'+executionBadge(hint)+'<span>'+esc(hint.tip)+'</span></div>'+controllerDetails(n);
}
function controllerDetails(n){
 if(Object.hasOwn(repeatHelp,n.t))return '<p class="flowNote">'+repeatHelp[n.t]+'</p>';
 if(n.phpPins)return '<p>Collapsed PHP · '+n.phpPins.count+' nodes. Edit the code here or open the full editor. Keep wired variable names intact. New inputs must supply the values shown on the ports.</p>';
 if(n.t==='debugLog')return '<p>Runs only during a traced Run. Connect an optional value to log it without stopping PHP. Avoid secrets and personal data. Arrays and objects are summarized.</p>';
 const d=dataSpec(n);if(!d)return '';
 const style={data:'Connect its value to another node. It runs when needed.',dual:'Connect a value output or put this step on the flow to control timing.',branch:'Use the two branch outputs for separate paths. Connect the green output to run the next step once after either path finishes. Return and Exit still stop that path.',action:'Link flow from Start or a previous step.',end:'Ends the current execution path.'}[d.style];
 const more=({
   html:'Wire html into Set Variable → expression or a function parameter. @var:name@ escapes text. @include:body@ and @php:value@ insert trusted markup as-is. CSS and JavaScript are included inline.',
   htmlString:'Write trusted HTML. {{ user.name }} escapes a nested value from the optional data input or page values. Use View to HTML for loops, include slots or PHP.',
   viewHtml:'Captures the body of the selected View in the active Look as a string. Page Value Set supplies template values. No route connection is needed. Optional styles include custom CSS with Look colors. Browser scripts are omitted.',
   pdfCreate:'Requires mPDF. Install composer require mpdf/mpdf in the framework or plugin root. An already loaded mPDF class is reused. Connect pdf to Write PDF HTML.',
   pdfWrite:'Connect a PDF object and trusted HTML. Pass the pdf output to another write step, Output PDF or PDF to String. Use simple CSS for print.',
   pdfOutput:'Send the document to the browser and exit. Run before any page output. Use PDF to String for storage or email.',
   pdfBytes:'Returns binary PDF bytes. Connect bytes to File Put Contents or a function. Use a trusted destination path.',
   filterKeys:'Match top-level keys in the original array. Keep with no keys returns an empty array. Remove with no keys keeps all entries. Named keys stay intact. Preserve numeric keys for IDs or reindex from zero for lists.',
   selectValue:'Wire a condition and two values. The result keeps the selected value and its type, including false, zero or null. For a conditional file read, connect only the result of File Get Contents to If true. A step already on the execution flow still runs at its wired position.',
   defaultValue:'Connect the original value to value. A fallback wire overrides the literal. Falsy includes null, false, zero, empty text, the string “0” and an empty array. Choose Null only to keep valid JSON values such as false and 0.',
   joinFlow:'Connect After If or After branch to this node. Connect next to the shared steps. You only need one incoming wire. Nested decisions return to their own parent flow.',
   arrayBuild:'Enter comma-separated keys in port order. Blank keys give indexed entries.',
   argumentsList:'Connect items in order. Connect result to the arguments input on a call.',
   push:'Leave Key blank to append. A connected key overrides the typed key. Existing keys are replaced in the output array.',
   uploadImage:'Use one file field in a multipart POST form. GIF processing can flatten animation. For animated GIFs, choose Original dimensions and Same as upload. Errors use the field name and a list of messages. Optional empty uploads pass with uploaded = false.',
   uploadFile:'Use one file field in a multipart POST form. Private files have no public URL. Size is in bytes. Merge errors with Validator errors. Optional empty uploads pass with uploaded = false.',
   imageUpload:'Read a single uploaded JPEG or PNG, verify its size and dimensions, and branch before processing. Connect Request Method → files or use the field name.',
   resizeUpload:'Connect the checked upload on the pass branch. Files go under public/uploads. The resized image is verified before publication and temporary files are cleared.',
   validateForm:'Connect an array, such as Request Input with a blank key. Pass and fail branch on the result. Errors and old values are shared with the View. Leave either key empty to skip it. Password and file values are excluded.',
   pager:'Page key shares this Pager with Display Pager in a View. Leave blank for controller use only.',
   validator:'Connect data and optional rules, then wire the validator to Validator Method.',
   validate:'Enter a PHP rules array, or connect rules. Errors and validator are available on either branch.',
   column:'Enter a dot path such as author.name. Rows may contain arrays and objects.',
   hookData:'Uses the callback variable from the parent Controller, Action Hook or Filter Hook.',
   chart:'Connect labels and one dataset or an array of datasets. In a View, pass get_value() to Chart.js using json_encode().',
   createFolder:'<code>mkdir()</code> creates a folder on the server. Enter a trusted path without quotes or connect a path to override it. Created is true only for a new folder. Success also accepts an existing folder. Connect either output to If / Else. The server may restrict permissions.',
   deleteFile:'Supply a ROOTPATH-relative path including the allowed folder, such as uploads/photos/a.jpg. Empty or missing files succeed with Deleted false. Links and traversal are rejected. Use a trusted stored path.',
   arrayMap:'Transforms each value and preserves keys. Trim turns non-string values into empty strings. Custom accepts a PHP expression such as strtolower(trim($item)).',
   notGate:'Returns a boolean. False, null, zero, an empty string, the string 0 and an empty array become true. Other truthy values become false.',
   tryCatch:'Connect risky steps to Try. Catch receives the exception and error message if a Throwable occurs. After continues when either arm finishes normally. Handle false return values with If / Else.',
   hasFiles:'<code>!empty($_FILES)</code> returns true if any file field is present, even when no file was selected. For one named field, use Request Method → has_file. Use File Upload or Image Upload to check success.',
   fileExists:'<code>file_exists("example.txt")</code> checks a file or directory on the server. Enter a literal filename without quotes or connect a path to override it. Connect result to If / Else.',
   refresh:'Reload the current page using current_url() and stop execution.',
   readFile:'<code>file_get_contents("example.txt")</code> reads a trusted path or supported URL. A path wire overrides the field. Result contains the text or false. An empty file is a success.',
   writeFile:'<code>file_put_contents("example.txt", $text)</code> writes the connected data. Use a trusted path. Set append to true to keep existing content. Bytes returns the count or false. A zero-byte write is a success.',
   jsonDecode:'<code>json_decode($json, true)</code> converts JSON objects to associative arrays. Turn off associative arrays for PHP objects. Lists stay arrays. Valid JSON null and scalar values also succeed. Check success before using result. Error is null on success. Large integers outside the PHP integer range can be kept as strings.',
   jsonEncode:'<code>json_encode($data)</code> converts a PHP value to JSON text. Sequential lists become JSON arrays and named keys become objects. Pretty print adds indentation. Connect json to File Put Contents or Page Value Set. Check success for encoding errors. Error is null on success.',
   inputBody:'The raw body is read once. JSON decoding returns null for malformed input.',
   requestInput:'Leave key blank for the whole source. Fallback is a PHP expression.',
   pageGet:'Use the same key as Page Value Set.',
   value:'A connected value overrides the literal text.',
   unset:'Enter a variable or a nested array path such as form.email.',
   returnValue:'A connected value overrides the expression. Clear both for a bare return.',
   echo:'Use a PHP expression without echo or a semicolon. A wire overrides the expression. Escape untrusted text.',
   setExpression:'Wire any value into expression or type a PHP expression below. A connected input takes priority. Disconnect it to use the typed expression again.',
   modelCall:'Parameter inputs follow the method signature. Supply them in order or use Arguments.',
   csrfVerify:'Uses $_POST by default. The default session key is csrf.'
 })[n.t]||(d.service?'Use PHP arguments without parentheses, or connect an Arguments node.':'');
 return (['data','dual','action'].includes(d.style)?(more?'<p class="flowNote">'+more+'</p>':''):'<p class="flowNote">'+style+' '+more+'</p>')+(d.arms?btn('joinAfter','fork','Join the paths after this decision','Join Flow after branch'):'');
}
function tryControllerWire(g,a,b,port,out){
 if(b.t==='joinFlow'&&port==='in'&&isControl(out)){
   if(a===b)return toast('Choose a decision to join.');
   return joinAfter(g,dataSpec(a)?.arms?a:joinOwner(g,a),b);
 }
 if(!validControllerEdge(g,a,b,port,out,project))return toast('Connect a flow output to flow, or a value output to a data input.');
 const old=g.edges;
 g.edges=old.filter(e=>!(e.b===b.id&&e.port===port)&&!(isControl(out)&&e.a===a.id&&outName(e)===out));
 link(g,a,b,port,out);const next=g.edges;
 try{validate(project)}catch(err){g.edges=old;return toast(err.message)}
 g.edges=old;remember();g.edges=next;selectNodes([b]);activeSocket='next';draw();
}


function defaultField(n,k,value){
 if(k==='fallbackWhen')return chooseField(k,'Use the default when',value,[
   ['falsy','Falsy · PHP ?:'],['null','Null only · PHP ??'],['nullFalse','Null or false'],['false','False only'],['blank','Null or empty text']
 ]);
 if(graphNow().edges.some(e=>e.b===n.id&&e.port==='fallback'))return k==='fallbackType'?'<p>Using the connected fallback. Disconnect it to edit the literal.</p>':'';
 if(k==='fallbackType')return chooseField(k,'Default type',value,[
   ['text','Text'],['number','Number'],['true','Boolean · true'],['false','Boolean · false'],['array','Empty array []'],['null','Null']
 ]);
 if(k==='fallbackText'&&['text','number'].includes(n.p.fallbackType))
   return `<label>Default value<input data-key="fallbackText" value="${esc(value)}" placeholder="${n.p.fallbackType==='number'?'Enter a number':'Empty string'}"></label>`;
 return '';
}
function joinOwner(g,node){
 // A wire from an arm's tail belongs to the nearest enclosing decision.
 const incoming=new Map(g.edges.filter(e=>e.port==='in').map(e=>[e.b,e]));
 for(let edge=incoming.get(node.id);edge;edge=incoming.get(edge.a)){
   if(outName(edge)!=='next')return find(g,edge.a);
 }
}
function joinAfter(g,decision,join=null){
 if(!dataSpec(decision)?.arms)return toast('Choose the green output of the decision you want to join.');
 const next=g.edges.find(e=>e.a===decision.id&&e.port==='in'&&outName(e)==='next');
 const existing=next&&find(g,next.b);
 function show(n){
   if(n.group&&find(g,n.group)?.collapsed)toggleFolder(find(g,n.group));
   selectNodes([n]);activeSocket='next';draw();setInspector(true);reveal();
 }
 if(existing?.t==='joinFlow'){
   show(existing);return toast('Both paths already continue here.');
 }
 if(join&&g.edges.some(e=>e.b===join.id&&e.port==='in'))return toast('This join already belongs to a decision. Disconnect it first.');
 if(join&&next&&g.edges.some(e=>e.a===join.id&&e.port==='in'))return toast('Both outputs are occupied. Disconnect one continuation first.');
 const original=g.edges,newNode=!join;
 if(newNode){
   const descendants=new Set([decision.id]);
   for(const id of descendants)for(const e of g.edges){
     if(e.a===id&&e.port==='in'&&e!==next)descendants.add(e.b);
   }
   let x=decision.x,y=snap(Math.max(...g.nodes.filter(n=>descendants.has(n.id)).map(n=>n.y))+192);
   const visible=visibleList(g);
   while(visible.some(n=>Math.abs(n.x-x)<250&&Math.abs(n.y-y)<152))x+=288;
   join=make(g,'joinFlow',x,y);
   if(decision.group)join.group=decision.group;
 }
 g.edges=original.filter(e=>e!==next);
 link(g,decision,join);
 if(next)link(g,join,existing);
 let message='';
 try{validate(g,'controller',project)}catch(e){message=e.message}
 const updated=g.edges;g.edges=original;
 if(newNode)g.nodes.pop();
 if(message)return toast(message);
 remember();if(newNode)g.nodes.push(join);g.edges=updated;
 show(join);popCards([join]);toast('Paths joined · connect next to your shared code.');
}

// Custom HTML shares its fields, slot parser and template language with Views.
// Plain markup compiles to a string expression. Only executable templates need buffering.
function controllerHtml(n,ctx,has,get){
 const {code,css,js}=n.p,theme=colorsFor(ctx,root(ctx).p.look);
 const style=css?'<style>'+css.replace(/var\(--([\w-]+)\)/g,(m,k)=>theme[k]||m)+'</style>\n':'';
 const script=js?'\n<script>'+js+'<\/script>':'';
 const refs=new Map();
 for(const port of ports(n))if(has(port))refs.set(port,get(port));
 const escaped=x=>"esc((string) ("+x+" ?? ''))";
 function slot(type,key,locals){
   const value=refs.get(type+':'+key);
   if(type==='var')return escaped(value||viewExpression(key,locals));
   return value?"(string) ("+value+" ?? '')":"''";
 }
 if(!/<\?|@(?:if|foreach|else|elseif|endif|endforeach)\b|<script\b|<style\b|<!--/i.test(code)){
   const text=style+code+script,parts=[];
   const tokens=new RegExp(slotRE.source+'|\\{\\{\\s*([A-Za-z_]\\w*(?:\\.[\\w-]+)*)\\s*\\}\\}','g');
   let start=0;
   for(const m of code.matchAll(tokens)){
     const at=style.length+m.index;
     if(at>start)parts.push(quote(text.slice(start,at)));
     parts.push(m[3]?escaped(fieldPaths(m[3])):slot(m[1],m[2],new Map()));
     start=at+m[0].length;
   }
   if(start<text.length)parts.push(quote(text.slice(start)));
   return parts.join(' . ')||"''";
 }
 const values=[...refs.values()];
 let pins='tvSlots';
 while(code.includes('$'+pins))pins+='_';
 let i=0;
 for(const port of refs.keys())refs.set(port,'$'+pins+'['+(i++)+']');
 const body=renderTemplate(code,new Map(),false,(text,locals)=>text.replace(slotRE,(_,type,key)=>'<?='+slot(type,key,locals)+'?>'));
 const args=values.length?'array $'+pins:'';
 const passed=values.length?'['+values.join(', ')+']':'';
 let level='tvLevel';
 while(code.includes('$'+level))level+='_';
 return (style?quote(style)+' . ':'')+`(static function (${args}): string {
    $${level} = ob_get_level();
    ob_start();
    try {
?>${body}<?php
        return (string) ob_get_contents();
    } finally {
        while (ob_get_level() > $${level}) {
            if (!ob_end_clean()) break;
        }
    }
})(${passed})`+(script?' . '+quote(script):'');
}


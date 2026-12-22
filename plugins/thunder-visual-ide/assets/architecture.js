'use strict';
const architectureKinds={
 actionListener:['Action Hook','bolt','#397ac7',{hook:'after_save',file:'after-save',hookVariable:'data',priority:'10'}],
 filterListener:['Filter Hook','fork','#9861cc',{hook:'format_title',file:'format-title',hookVariable:'data',priority:'10'}],
 permissions:['All Permissions','star','#9063dc',{permissions:[]}],
 classDef:['Class Definition','box','#7d65cf',{name:'Greeter'}],
 functionDef:['Function Definition','braces','#437dd2',{name:'welcome',parameters:'',functionFile:''}],
 asset:['Asset','open','#269995',{filename:''}],
 zipPackage:['ZIP Package','layers','#397ac7',{path:''}],
 codeAsset:['Code Asset','code','#bd6f3a',{filename:'custom.css',code:'/* Add your styles here */'}],
 migration:['Migration File','layers','#bd684d',{name:'create-posts-table',timestamp:''}],
 model:['Model','layers','#228bb8',{name:'Post',table:'posts',allowedInsert:'',allowedUpdate:''}],
 routeScope:['Route Scope','fork','#c5892a',{list:'on',prefixes:'admin'}],
 folder:['Visual Folder','open','#8776ae',{name:'Folder'}]
};
Object.assign(types,architectureKinds,{
 modelCall:['Model Method Call','play','#2696a2',{modelId:'',methodId:'',instanceMode:'shared',args:'',result:'result'}],
 invoke:['Function Call','braces','#437dd2',{functionId:'',args:'',result:'result'}],
 classCall:['Class Method Call','box','#7d65cf',{classId:'',methodId:'',instanceMode:'shared',args:'',result:'result'}],
 step:['Migration Step','layers','#bd684d',{up:'',down:''}],
 dropTable:['Drop Table','trash','#c45672',{table:'',direction:'up'}],
 createTable:['Create Table','box','#278e82',{table:'posts',columns:'id INT UNSIGNED AUTO_INCREMENT\ntitle VARCHAR(255) NOT NULL\ndate_created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP\ndate_updated TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',primaryKey:'id'}],
 returnValue:['Return','arrow','#8753bc',{expression:"'Hello!'"}]
});
modes.main.push(...Object.keys(architectureKinds));
modes.controller.push('modelCall','classCall','invoke','returnValue');
const fkFields={column:'',refTable:'',refColumn:'id',onDelete:'RESTRICT',onUpdate:'CASCADE',constraintName:''};
const alterKinds={
 addColumn:['Add Column',{column:'',definition:'VARCHAR(255) NULL'},'Down drops the new column and its data.'],
 modifyColumn:['Modify Column',{column:'',definition:'',previousDefinition:''},'Supply the full original definition for rollback. Changing types can lose data.'],
 renameColumn:['Rename Column',{column:'',newName:'',definition:'',previousDefinition:''},'Down restores the old name. Leave the previous definition blank if only the name changes.'],
 dropColumn:['Drop Column',{column:'',previousDefinition:''},'Dropping a column deletes its values. Down can recreate its structure only.'],
 addIndex:['Add Index',{indexColumns:'',indexName:''},'Use comma-separated column names. Down drops the index.'],
 addUniqueIndex:['Add Unique Index',{indexColumns:'',indexName:''},'Existing rows must be unique across these columns. Down drops the index.'],
 dropIndex:['Drop Index',{indexName:'',indexColumns:'',indexType:'normal'},'To recreate the index on rollback, enter its original columns and type.'],
 addForeignKey:['Add Foreign Key',{...fkFields},'The referenced table must already exist. Down removes the constraint.'],
 dropForeignKey:['Drop Foreign Key',{constraintName:'',...fkFields},'To restore the constraint on rollback, provide the original column, reference and actions.']
};
const foreignActions=['RESTRICT','CASCADE','SET NULL','NO ACTION'];
const alterChoices={onDelete:foreignActions,onUpdate:foreignActions,indexType:['normal','unique']};
function alterField(n,k,v){
 const drop=n.t.startsWith('drop');
 const [label,hint]=({
   table:['Table','customers'],column:['Column','email'],definition:['SQL definition without column name','VARCHAR(180) NOT NULL'],
   previousDefinition:['Previous definition (optional)','VARCHAR(100) NULL'],newName:['New column name','email_address'],
   indexColumns:[drop?'Original columns (optional)':'Columns','customer_id, status'],
   indexName:[drop?'Index name':'Index name (optional)',drop?'idx_customers_email':'Generate from table and columns'],
   indexType:['Original index type'],refTable:['Referenced table','customers'],refColumn:['Referenced column','id'],
   constraintName:[drop?'Constraint name':'Constraint name (optional)',drop?'fk_orders_customer_id':'Generate from table and column'],
   onDelete:['On delete'],onUpdate:['On update']
 })[k];
 const choices=alterChoices[k];
 if(choices)return chooseField(k,label,v,choices.map(x=>[x,x]));
 const prefix=drop&&['column','indexColumns'].includes(k)?'<h4>Optional rollback</h4>':'';
 return prefix+'<label>'+label+'<input spellcheck="false" data-key="'+k+'" value="'+esc(v)+'" placeholder="'+esc(hint)+'"></label>';
}
function alterSource({t,p},dir){
 const down=dir==='down';
 function id(value,label){
   if(!ident(value)||value.length>64)throw Error('Enter a valid '+label+' (up to 64 characters).');
   return value;
 }
 function sql(value){
   if(!value.trim()||/[;\0]/.test(value))throw Error('Enter a single column definition such as VARCHAR(100) NULL.');
   return value.trim();
 }
 const call=(method,...args)=>'$this->'+method+'('+[p.table,...args].map(x=>Array.isArray(x)?'['+x.map(quote).join(', ')+']':quote(x)).join(', ')+');';
 id(p.table,'table name');
 if(t.endsWith('Index')){
   const drop=t==='dropIndex';
   if(drop)id(p.indexName,'index name');
   if(drop&&!p.indexColumns.trim())return down?'':call('dropIndex',p.indexName);
   const cols=p.indexColumns.split(',').map(x=>id(x.trim(),'column name'));
   if(new Set(cols).size!==cols.length)throw Error('Use distinct index columns.');
   const unique=t==='addUniqueIndex'||p.indexType==='unique';
   const name=id(p.indexName||[unique?'uniq':'idx',p.table,...cols].join('_'),'index name');
   return drop!==down?call('dropIndex',name):call(unique?'addUniqueIndexToTable':'addIndexToTable',cols,name);
 }
 if(t.endsWith('ForeignKey')){
   const drop=t==='dropForeignKey';
   if(drop)id(p.constraintName,'constraint name');
   if(drop&&!p.column&&!p.refTable)return down?'':call('dropForeignKey',p.constraintName);
   const col=id(p.column,'column name'),ref=id(p.refTable,'referenced table'),key=id(p.refColumn,'referenced column');
   const name=id(p.constraintName||'fk_'+p.table+'_'+col,'constraint name');
   if(!foreignActions.includes(p.onDelete)||!foreignActions.includes(p.onUpdate))throw Error('Choose the foreign key actions.');
   return drop!==down?call('dropForeignKey',name):call('addForeignKeyToTable',col,ref,key,p.onDelete,p.onUpdate,name);
 }
 const col=id(p.column,'column name');
 if(t==='addColumn')return down?call('dropColumn',col):call('addColumnToTable',col+' '+sql(p.definition));
 if(t==='dropColumn')return !down?call('dropColumn',col):p.previousDefinition.trim()?call('addColumnToTable',col+' '+sql(p.previousDefinition)):'';
 if(t==='modifyColumn')return down&&!p.previousDefinition.trim()?'':call('modifyColumn',col+' '+sql(down?p.previousDefinition:p.definition));
 const next=id(p.newName,'new column name');
 if(col===next)throw Error('Choose a different column name.');
 return down?call('renameColumn',next,col,sql(p.previousDefinition.trim()||p.definition)):call('renameColumn',col,next,sql(p.definition));
}
for(const [t,[title,fields]] of Object.entries(alterKinds)){
 types[t]=[title,t.startsWith('drop')?'trash':'layers',t.startsWith('drop')?'#c45672':'#278e82',{table:'',...fields}];
}
modes.migration=['createTable',...Object.keys(alterKinds),'dropTable','step'];
for(const t of ['controller','view','script','migration'])modes[t].push('folder');
labels.migration='Migration';
const methodOwner=n=>['model','classDef'].includes(n?.t);
const subMode=t=>callbackTypes.includes(t)||t==='functionDef'?'controller':Object.hasOwn(modes,t)&&t!=='main'?t:null;
const fanOut=n=>['look','route','controller','actionListener'].includes(n.t);
const activeDefinition=n=>!!n&&pluginWide.has(n.t)&&!n.mute;
const withMethods=n=>methodOwner(n)||n.t==='functionDef';
const calls=['modelCall','classCall','invoke'];
const callType=t=>({modelCall:'model',classCall:'classDef',invoke:'functionDef'})[t];
const splitList=s=>s.split(/[,\n]/).map(v=>v.trim()).filter(Boolean);
const unique=a=>[...new Set(a)];
const ident=s=>/^[A-Za-z_]\w*$/.test(s);
const phpNamespace=g=>root(g).p.id.split(/[-_]+/).filter(Boolean).map(w=>w[0].toUpperCase()+(w===w.toUpperCase()?w.slice(1).toLowerCase():w.slice(1))).join('');
const lifecycleHooks=new Set(['before_controller','controller','after_controller','before_view','view','after_view','before_404_redirect']);
const sharedHook=n=>n?.p.sharedHook==='true'&&['actionListener','filterListener','view'].includes(n.t);
for(const t of ['actionListener','filterListener','view'])types[t][3].sharedHook='false';
const safeAsset=s=>/^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*\.(?:css|js|mjs|png|jpg|jpeg|gif|webp|avif|svg|ico|bmp|woff2?|ttf|otf|eot|json|csv|txt|xml|pdf|mp3|wav|ogg|mp4|webm|zip|bin|wasm|map)$/i.test(s)&&!/\.(?:php\d*|phtml|phar|cgi|pl|py|asp|shtml)\./i.test(s);
function newMethod(name){
 const child=graph();make(child,'start',192,48);
 return {id:uid(),name,parameters:'',child};
}
const commonMethods=[
 ['prepareInsertData','array $fields',"$this->filterInsertData($fields)"],
 ['prepareUpdateData','array $fields',"$this->filterUpdateData($fields)"],
 ['getAll','',"$this->get()"],
 ['findById','$id',"$this->where('id', $id)->first()"],
 ['getLatest','int $limit = 10',"$this->orderBy('id', 'DESC')->limit($limit)->get()"],
 ['getPage','int $perPage = 15, int $page = 1',"$this->paginate($perPage, $page)"],
 ['countAll','',"$this->count()"],
 ['createRecord','array $fields',"$this->insert($fields)"],
 ['updateById','$id, array $fields',"$this->where('id', $id)->update($fields)"],
 ['deleteById','$id',"$this->where('id', $id)->delete()"],
 ['getAllOrdered',"string $orderBy = 'id', string $direction = 'DESC', int $limit = 20, int $offset = 0",
  `$this->orderBy($orderBy, $direction)
    ->limit(max(1, $limit))
    ->offset(max(0, $offset))
    ->get()`,
  `if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/D', $orderBy)) {
    $orderBy = 'id';
}
$direction = strtoupper($direction) === 'ASC' ? 'ASC' : 'DESC';`]
];
function missingModelMethods(n){
 const names=new Set(n.methods.map(m=>m.name.toLowerCase()));
 return commonMethods.filter(([name])=>!names.has(name.toLowerCase()));
}
function addModelDefaults(n){
 for(const [name,parameters,expression,setup] of missingModelMethods(n)){
   const method=newMethod(name),g=method.child;
   method.parameters=parameters;
   const start=root(g),guard=setup?make(g,'php',192,228,{code:setup}):start;
   if(setup)link(g,start,guard);
   link(g,guard,make(g,'returnValue',192,setup?396:228,{expression}));
   n.methods.push(method);
 }
}
function initDefinition(n){
 if(methodOwner(n))n.methods=n.t==='model'?[]:[newMethod('greet')];
 if(n.t==='model')addModelDefaults(n);
 if(n.t==='migration'&&!n.p.timestamp){
   const d=new Date();n.p.timestamp=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,19).replace('T','_').replaceAll(':','');
 }
 if(n.t==='folder')n.collapsed=false;
}
function verifyExtras(g,n,ctx){
 if(n.group!==undefined&&(n.t==='folder'||find(g,n.group)?.t!=='folder'))throw Error('Invalid visual folder membership.');
 if(n.t==='folder'&&n.mute)throw Error('Visual folders cannot be muted.');
 if(methodOwner(n)){
   if(!Array.isArray(n.methods)||new Set(n.methods.map(m=>m.id)).size!==n.methods.length)throw Error('Invalid method collection.');
   for(const m of n.methods){
     if(typeof m.id!=='string'||!/^[a-z0-9]+$/.test(m.id)||typeof m.name!=='string'||typeof m.parameters!=='string')throw Error('Invalid method.');
     validate(m.child,'controller',ctx);
   }
 }
 if(n.t==='zipPackage'&&n.entries!==undefined)checkPackage({...n,p:{path:''}});
 if(n.t==='asset'&&n.data!==undefined&&typeof n.data!=='string')throw Error('Invalid file data.');
}
function functionStem(n){
 const file=n.p.functionFile?.trim();
 return file?file.replace(/\.php$/i,''):n.p.name;
}
function validFunctionStem(stem){
 return validFileStem(stem.replace(/(^|\/)_/g,'$1x'));
}
function functionFileHint(n){
 const stem=functionStem(n);
 if(!validFunctionStem(stem))return 'Use helpers.php or a relative name like admin/helpers.';
 const others=nodes(project,'functionDef').filter(x=>x!==n&&!x.mute&&functionStem(x)===stem);
 return extraPath(n)+(others.length?' · Also contains '+others.map(x=>x.p.name+'()').join(', '):'');
}
function functionFileField(n){
 const files=unique([...nodes(project,'functionDef').filter(x=>x!==n&&!x.mute).map(functionStem).filter(validFunctionStem),'helpers']);
 return '<label>Function file<input id="fnFile" data-key="functionFile" list="fnFiles" placeholder="'+esc(n.p.name+'.php')+'" value="'+esc(n.p.functionFile||'')+'" spellcheck="false"></label>'+
   '<datalist id="fnFiles">'+files.map(file=>'<option value="'+esc(file+'.php')+'"></option>').join('')+'</datalist>'+
   '<p id="fnPath">'+esc(functionFileHint(n))+'</p><p>Leave blank to follow the function name. Choose or type the same filename on several functions to group them.</p>';
}
function extraPath(n,look){
 if(!n)return '';
 const p=n.p;
 switch(n.t){
 case 'actionListener':case 'filterListener':return controllerFile(p.file);
 case 'functionDef':return 'functions/'+functionStem(n)+'.php';
 case 'model':return 'models/'+p.name+'.php';
 case 'classDef':return 'classes/'+p.name+'.php';
 case 'migration':return 'migrations/'+p.timestamp+'_'+p.name+'.php';
 case 'pagination':return 'looks/'+look+'/pagination/'+p.file+'.php';
 case 'codeAsset':case 'asset':return 'looks/'+look+'/assets/'+p.filename;
 case 'zipPackage':return n.entries?.length?packageFile(n,n.entries[0]):'ZIP Package';
 case 'folder':return 'Editor only';
 default:return '';
 }
}
function callSource(n,g,instance='',source=''){
 const p=n.p,t=callType(n.t),def=find(g,p[t==='model'?'modelId':t==='classDef'?'classId':'functionId']);
 if(!activeDefinition(def)||def.t!==t)throw Error('Choose an active '+types[t][0]+' for '+types[n.t][0]+'.');
 const method=t==='functionDef'?null:availableMethods(def).find(m=>m.id===p.methodId);
 if(!method&&t!=='functionDef')throw Error('Select a method for '+def.p.name+'.');
 const name='\\'+phpNamespace(g)+'\\'+def.p.name;
 const lhs=p.result.trim().replace(/^\$/,'');
 if(lhs&&!ident(lhs))throw Error('Invalid result variable.');
 const constructor=instance?instance+' = '+(source||'new '+name+'()')+';\n':'';
 const receiver=instance||source||'(new '+name+'())';
 return constructor+(lhs?'$'+lhs+' = ':'')+(method?receiver+'->'+method.name:name)+'('+p.args+');';
}
function migrationStep(n,dir){
 if(n.t==='step'){
   if(/<\?php|\?>/i.test(n.p[dir]))throw Error('Enter PHP statements without PHP tags.');
   return n.p[dir];
 }
 if(Object.hasOwn(alterKinds,n.t))return alterSource(n,dir);
 const p=n.p;
 if(!ident(p.table))throw Error('Enter a valid table name in '+types[n.t][0]+'.');
 if(n.t==='dropTable'){
   if(!['up','down'].includes(p.direction))throw Error('Choose up or down for Drop Table.');
   return dir===p.direction?'$this->dropTable('+quote(p.table)+');':'';
 }
 if(dir==='down')return '$this->dropTable('+quote(p.table)+');';
 const columns=p.columns.split('\n').map(c=>c.trim()).filter(Boolean);
 if(!columns.length)throw Error('Add a column to '+p.table+'.');
 const ops=columns.map(c=>'$this->addColumn('+quote(c)+');');
 if(p.primaryKey)ops.push('$this->addPrimaryKey('+quote(p.primaryKey)+');');
 return [...ops,'$this->createTable('+quote(p.table)+');'].join('\n');
}
function flowSteps(g){
 const steps=[];let n=root(g);
 while(n){
   if(!n.mute&&n.t!=='start')steps.push(n);
   n=find(g,g.edges.find(e=>e.a===n.id)?.b);
 }
 return steps;
}
const indent=(s,d=1)=>s.trimEnd().split('\n').map(line=>line?'    '.repeat(d)+line:'').join('\n');
const definitionHeader=ns=>'<?php\nnamespace '+ns+';\n\n'+guard.slice(6);
function definitionSource(g,n,declarationOnly=false){
 const p=n.p;
 const header=definitionHeader;
 if(n.t==='migration'){
   if(!/^\d{4}-\d{2}-\d{2}_\d{6}$/.test(p.timestamp)||!/^[a-zA-Z][\w-]*$/.test(p.name))throw Error('Migration needs YYYY-MM-DD_HHMMSS and a simple name.');
   const name=p.name[0].toUpperCase()+p.name.slice(1).replaceAll('-','_');
   const steps=flowSteps(n.child);
   const body=['up','down'].map(dir=>{
     const list=dir==='up'?steps:[...steps].reverse();
     return '    public function '+dir+'()\n    {\n'+indent(list.map(step=>sourceSpan(step,buildAt(step,()=>migrationStep(step,dir)))).filter(Boolean).join('\n\n'),2)+'\n    }';
   }).join('\n\n');
   return header('Migration')+'class '+name+' extends Migration\n{\n'+body+'\n}\n';
 }
 if(!ident(p.name))throw Error('Use a PHP identifier for '+types[n.t][0]+'.');
 const begin=header(phpNamespace(g));
 if(n.t==='functionDef'&&/^(?:class|function|new|return|echo|exit|die|print|isset|empty|unset|list|array|if|else|elseif|endif|while|endwhile|for|endfor|foreach|endforeach|do|switch|case|default|endswitch|match|break|continue|throw|try|catch|finally|declare|enddeclare|require|require_once|include|include_once|yield|fn|namespace|use|interface|trait|extends|implements|abstract|const|public|protected|private|final|static|var|global|clone|instanceof|insteadof|goto|as|and|or|xor|eval|readonly|__halt_compiler)$/i.test(p.name))throw Error('Choose a function name that is not a PHP keyword.');
 if(n.t==='functionDef'&&!validFunctionStem(functionStem(n)))throw Error('Invalid function file. Use helpers.php or a relative name like admin/helpers.');
 if(n.t==='functionDef')return (declarationOnly?'':begin)+'function '+p.name+'('+functionParams(n).map(p=>p.source).join(', ')+')\n{\n'+indent(flow(n.child,g,null))+'\n}\n';
 const model=n.t==='model',seen=new Set();
 if(model&&!ident(p.table))throw Error('Enter a model table name.');
 const methods=n.methods.map(m=>{
   if(!ident(m.name)||seen.has(m.name.toLowerCase()))throw Error('Check method names in '+p.name+'.');
   seen.add(m.name.toLowerCase());
   return '    public function '+m.name+'('+m.parameters+')\n    {\n'+indent(flow(m.child,g,null),2)+'\n    }';
 });
 return begin+'class '+p.name+(model?' extends \\Model\\Model':'')+'\n{\n'+(model?traceConnection()+'    protected string $table = '+quote(p.table)+';\n\n'+modelWritePolicy(n):'')+methods.join('\n\n')+'\n}\n';
}
function compileExtras(g,add){
 const {setting,look}=globals(g),definitions=new Set(),migrations=new Set(),functionFiles=new Map();
 let includes='';
 for(const n of setting('zipPackage')){
   if(!n.entries)throw buildFailure('Choose a ZIP archive in ZIP Package properties.',n);
   if(n.p.path.trim())buildAt(n,()=>packagePath(n.p.path.trim().replace(/\/$/,'')));
   for(const entry of n.entries)add(packagePath(packageFile(n,entry)),{base64:entry.base64,package:true},n);
 }
 for(const n of g.nodes.filter(n=>activeDefinition(n)&&(withMethods(n)||n.t==='migration'))){
   const path=extraPath(n,look),source=buildAt(n,()=>definitionSource(g,n,n.t==='functionDef')),name=n.p.name.toLowerCase();
   if(n.t==='migration'){
     const cls=name.replaceAll('-','_');
     if(migrations.has(cls))throw buildFailure('Duplicate migration class '+cls,...setting('migration').filter(d=>d.p.name.toLowerCase().replaceAll('-','_')===cls));
     migrations.add(cls);
   }else{
     if(n.t==='functionDef'){
       if(definitions.has('fn:'+name))throw buildFailure('Duplicate PHP function '+name,...setting('functionDef').filter(d=>d.p.name.toLowerCase()===name));
       definitions.add('fn:'+name);
       const first=!functionFiles.has(path);
       if(first)functionFiles.set(path,{owner:n,parts:[]});
       functionFiles.get(path).parts.push(sourceSpan(n,source));
       if(!first)continue;
     }
     if(methodOwner(n)&&definitions.has(name))throw buildFailure('Duplicate PHP class '+name,...g.nodes.filter(d=>activeDefinition(d)&&methodOwner(d)&&d.p.name.toLowerCase()===name));
     if(methodOwner(n))definitions.add(name);
     includes+=sourceSpan(n,"require_once __DIR__ . '/"+path+"';")+'\n';
   }
   if(n.t!=='functionDef')add(path,source,n);
 }
 for(const [path,{owner,parts}] of functionFiles){
   add(path,definitionHeader(phpNamespace(g))+parts.join('\n'),owner);
 }
 for(const active of setting('look'))for(const e of g.edges.filter(e=>e.a===active.id)){
   const n=find(g,e.b),f=n.p.filename;
   if(n.mute||n.t==='sharedHtml')continue;
   if(n.t==='pagination'){add(extraPath(n,active.p.folder),buildAt(n,()=>pagerRenderer(n)),n);continue}
   if(!safeAsset(f)||n.t==='codeAsset'&&!/\.(js|css)$/i.test(f))throw buildFailure('Choose a supported asset filename. Code Assets require .js or .css.',n);
   if(n.t==='asset'&&n.data===undefined)throw buildFailure('Upload a file for '+f+'.',n);
   add(extraPath(n,active.p.folder),n.t==='asset'?{base64:n.data}:n.p.code,n);
 }
 const permissions=permissionCatalog(g);
 const scopes={on:[],off:[]};
 for(const n of setting('routeScope')){
   if(!['on','off'].includes(n.p.list))throw buildFailure('Select on or off for Route Scope.',n);
   for(const raw of splitList(n.p.prefixes)){
     const prefix=raw.replace(/^\/|\/$/g,'');
     if(!/^[\w-]+$/.test(prefix))throw buildFailure('Route Scope accepts top-level prefixes only.',n);
     scopes[n.p.list].push(prefix);
   }
 }
 return {permissions,scopes,includes:includes?includes+'\n':''};
}
function binaryBytes(body){
 return Uint8Array.from(atob(body.base64),c=>c.charCodeAt(0));
}
function displayFile(body){
 return typeof body==='string'?body:'Uploaded asset · '+binaryBytes(body).length.toLocaleString()+' bytes';
}

// Old projects and saved recipes used a comma/newline-separated catalog.
const permissionSlug=name=>name.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function permissionRows(value){
 const rows=typeof value==='string'?unique(splitList(value)):value;
 if(!Array.isArray(rows))throw Error('Permissions must be an array.');
 return rows.map(row=>{
   if(typeof row==='string')row={name:row};
   if(!row||typeof row.name!=='string')throw Error('Each permission needs a name.');
   const {name,slug=permissionSlug(name),group='',description=''}=row;
   if([slug,group,description].some(v=>typeof v!=='string'))throw Error('Permission fields must be text.');
   return {name,slug,group,description};
 });
}
function permissionCatalog(g){
 const bySlug=new Map();
 for(const n of nodes(g,'permissions').filter(activeDefinition)){
   for(const row of permissionRows(n.p.permissions)){
     const name=row.name.trim(),slug=row.slug.trim();
     if(!name||!slug)throw buildFailure('Enter a name and slug for each permission or remove the empty row.',n);
     const entry={...row,name,slug};
     if(bySlug.has(slug)&&json(bySlug.get(slug))!==json(entry))throw buildFailure('Conflicting definitions for permission “'+slug+'”. Use a unique slug.',...nodes(g,'permissions').filter(d=>activeDefinition(d)&&d.p.permissions.some(row=>row.slug.trim()===slug)));
     bySlug.set(slug,entry);
   }
 }
 return [...bySlug.values()];
}
function permissionKey(g,key){
 const catalog=permissionCatalog(g);
 if(catalog.some(row=>row.slug===key))return key;
 const matches=catalog.filter(row=>row.name===key);
 return matches.length===1?matches[0].slug:key;
}

// Keep the original one-line SQL format as the source of truth for older projects.
const sqlTypes='VARCHAR CHAR TEXT MEDIUMTEXT LONGTEXT INT BIGINT SMALLINT TINYINT DECIMAL FLOAT DOUBLE DATE DATETIME TIMESTAMP TIME JSON BLOB BOOLEAN'.split(' ');
const columnLines=n=>n.p.columns.split('\n').map(s=>s.trim()).filter(Boolean);
function columnRows(n){
 return columnLines(n).map((line,i)=>`<div class="colRow"><button type="button" data-act="column-edit-${i}" title="Edit column">${syntax(line,'sql')}</button>${btn('column-delete-'+i,'trash','Remove column')}</div>`).join('')||'<p>Add a column to start.</p>';
}
function columnPanel(n){
 return `<section class="columnPanel"><div class="row"><b>Columns</b>${btn('column-add','new','Add a column','Add column')}</div>${btn('importColumns','layers','Import columns from a form','Import from form')}<section id="columnRows">${columnRows(n)}</section>
 <p>Click a line to edit. Each line becomes one addColumn() call.</p>
 <details><summary>Advanced SQL · one per line</summary><textarea data-key="columns" spellcheck="false">${esc(n.p.columns)}</textarea></details></section>`;
}
function refreshColumns(n){$('#columnRows').innerHTML=columnRows(n)}
function storeColumn(n,i,line,primary){
 const before=refSnapshot(graphNow(),n);
 const lines=columnLines(n),old=lines[i]?.split(/\s+/)[0],name=line?.split(/\s+/)[0];
 if(line&&lines.some((l,j)=>i!==j&&l.split(/\s+/)[0].toLowerCase()===name.toLowerCase()))throw Error('A column with that name already exists.');
 remember();
 if(old&&old===n.p.primaryKey)n.p.primaryKey=primary===false?'':name||'';
 if(primary)n.p.primaryKey=name;
 if(!line)lines.splice(i,1);else lines[i]=line;
 n.p.columns=lines.join('\n');
 const y=$('#props').scrollTop;
 draw();$('#props').scrollTop=y;
 if(old&&name&&old!==name)queueMicrotask(()=>reviewReferences(graphNow(),n,before));
}
function readColumn(line){
 const match=line.match(/^([A-Za-z_]\w*)\s+([A-Z]+)(?:\((\d+(?:,\d+)?)\))?( UNSIGNED)?( NOT NULL| NULL)?( AUTO_INCREMENT)?(?: DEFAULT (CURRENT_TIMESTAMP|NULL|-?\d+(?:\.\d+)?|'(?:[^']|'')*'))?$/i);
 if(!match||!sqlTypes.includes(match[2].toUpperCase())||match[3]&&!['INT','BIGINT','TINYINT','SMALLINT','VARCHAR','CHAR','DECIMAL'].includes(match[2].toUpperCase()))return null;
 const [,name,type,size,unsigned,nullable,auto,value]=match;
 return {name,type:type.toUpperCase(),size:size||'',unsigned:!!unsigned,nullable:(nullable||'').trim().toUpperCase(),auto:!!auto,value:value||''};
}
function composeColumn({name,type,size,unsigned,nullable,auto,value}){
 name=name.trim();size=size.trim();value=value.trim();
 if(!ident(name))throw Error('Enter a column name such as author_id.');
 if(!sqlTypes.includes(type))throw Error('Choose a column type.');
 const integer=['INT','BIGINT','SMALLINT','TINYINT'].includes(type);
 const numeric=integer||['DECIMAL','FLOAT','DOUBLE'].includes(type);
 if(['VARCHAR','CHAR'].includes(type)&&!size)throw Error('Enter a length for '+type+'.');
 if(size&&!(type==='DECIMAL'?/^[1-9]\d*(?:,\d+)?$/:/^[1-9]\d*$/).test(size))throw Error('Use a positive length or decimal precision such as 10,2.');
 if(size.includes(',')&&Number(size.split(',')[1])>Number(size.split(',')[0]))throw Error('Scale cannot exceed precision.');
 if(auto&&(!integer||nullable==='NULL'||value))throw Error('Auto increment needs an integer without NULL or a default.');
 if(unsigned&&!numeric)throw Error('Unsigned is only available for numeric types.');
 if(value.toUpperCase()==='NULL'&&nullable==='NOT NULL')throw Error('A NOT NULL column cannot default to NULL.');
 if(value&&!/^(?:CURRENT_TIMESTAMP|NULL|-?\d+(?:\.\d+)?|'(?:[^']|'')*')$/i.test(value))throw Error("Use a number, NULL, CURRENT_TIMESTAMP or quoted text such as 'draft'.");
 return [name,type+(size?'('+size+')':''),unsigned?'UNSIGNED':'',nullable,auto?'AUTO_INCREMENT':'',value?'DEFAULT '+value:''].filter(Boolean).join(' ');
}
function columnAction(n,action){
 if(n?.t!=='createTable')return;
 const lines=columnLines(n),add=action==='column-add',i=add?lines.length:Number(action.split('-')[2]);
 if(!add&&!lines[i])return;
 if(action.startsWith('column-delete-'))return storeColumn(n,i,null);
 const original=lines[i]||'';
 const presets=['id INT UNSIGNED AUTO_INCREMENT','user_id INT UNSIGNED NOT NULL','title VARCHAR(255) NOT NULL','body TEXT NULL','price DECIMAL(10,2) NOT NULL DEFAULT 0','active TINYINT(1) NOT NULL DEFAULT 1','created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP','updated_at DATETIME NULL'];
 modal(add?'Add column':'Edit column',`<form id="columnEditor">
 <label>Start from a preset<select name="preset"><option value="">Custom column</option>${presets.map(line=>`<option>${line}</option>`).join('')}</select></label>
 <label class="colCheck"><input name="raw" type="checkbox"> Write SQL directly</label>
 <section id="colControls">
 <label>Column name<input name="field" placeholder="author_id" autocomplete="off"></label>
 <label>Type<select name="kind">${sqlTypes.map(k=>'<option>'+k+'</option>').join('')}</select></label>
 <label>Length or precision<input name="size" placeholder="255 or 10,2"></label>
 <label>Nullability<select name="nullable"><option value="">Database default</option><option>NOT NULL</option><option>NULL</option></select></label>
 <label>Default value · SQL<input name="defaultSql" placeholder="0, 'draft' or CURRENT_TIMESTAMP"></label>
 <section><label class="colCheck"><input type="checkbox" name="unsigned"> Unsigned</label><label class="colCheck"><input type="checkbox" name="auto"> Auto increment</label></section>
 </section>
 <label id="rawField">SQL column definition<input name="sqlLine" spellcheck="false"></label>
 <label class="colCheck"><input type="checkbox" name="primary"> Primary key ${n.p.primaryKey?'· current key is '+esc(n.p.primaryKey):''}</label>
 <pre id="columnPreview"></pre><p id="columnIssue" role="alert"></p>
 <button type="submit" id="columnSubmit">${add?'Add column':'Save changes'}</button></form>`);
 const form=$('#columnEditor'),f=form.elements;
 function preview(){
   const raw=f.raw.checked,type=f.kind.value;
   $('#colControls').hidden=raw;$('#rawField').hidden=!raw;
   f.size.disabled=!['INT','BIGINT','TINYINT','SMALLINT','VARCHAR','CHAR','DECIMAL'].includes(type);
   f.auto.disabled=!type.endsWith('INT');
   f.unsigned.disabled=f.auto.disabled&&!['FLOAT','DOUBLE','DECIMAL'].includes(type);
   try{
     const line=raw?f.sqlLine.value.trim():composeColumn({name:f.field.value,type,size:f.size.disabled?'':f.size.value,unsigned:!f.unsigned.disabled&&f.unsigned.checked,nullable:f.nullable.value,auto:!f.auto.disabled&&f.auto.checked,value:f.defaultSql.value});
     if(!line||/[\r\n]/.test(line))throw Error('Supply one column definition.');
     paintCode($('#columnPreview'),line,'sql');$('#columnIssue').textContent='';
     return line;
   }catch(e){paintCode($('#columnPreview'),'','sql');$('#columnIssue').textContent=e.message}
 }
 function set(line){
   const data=readColumn(line)||readColumn('column_name VARCHAR(255) NOT NULL');
   f.field.value=line?data.name:'';f.kind.value=data.type;f.size.value=data.size;
   f.unsigned.checked=data.unsigned;f.auto.checked=data.auto;f.nullable.value=data.nullable;f.defaultSql.value=data.value;
   f.primary.checked=!!line&&(line.split(/\s+/)[0]===n.p.primaryKey||data.auto&&!n.p.primaryKey);
   f.raw.checked=!!line&&!readColumn(line);f.sqlLine.value=line;
   preview();
 }
 form.oninput=e=>{
   if(e.target===f.preset)return set(f.preset.value||original);
   if(e.target===f.kind)f.size.value=({VARCHAR:'255',CHAR:'1',DECIMAL:'10,2'})[f.kind.value]||'';
   if(e.target===f.raw&&f.raw.checked){
     f.raw.checked=false;const line=preview();f.raw.checked=true;if(line)f.sqlLine.value=line;
   }
   preview();
 };
 form.onsubmit=e=>{
   e.preventDefault();const line=preview();if(!line)return;
   try{storeColumn(n,i,line,f.primary.checked);$('dialog').close()}
   catch(error){$('#columnIssue').textContent=error.message}
 };
 set(original);
 if(add)$('#columnIssue').textContent='';
 (f.raw.checked?f.sqlLine:f.field).focus();
}

const writeLists=['allowedInsert','allowedUpdate'];
function upgradeWriteLists(p){
 if(Object.hasOwn(p,'allowedColumns')){
   p.allowedInsert=p.allowedUpdate=p.allowedColumns;
   delete p.allowedColumns;
 }
 p.allowedInsert??='';p.allowedUpdate??='';
}
function allowedFields(p,key){
 const fields=unique(splitList(p[key]||''));
 if((p[key]?.trim()&&!fields.length)||fields.some(k=>!ident(k)))throw Error('Use column names such as title, body in '+key.slice(7)+' columns for '+p.name+'.');
 return fields;
}
function modelWritePolicy(n){
 const [insert,update]=writeLists.map(key=>allowedFields(n.p,key));
 if(!insert.length&&!update.length)return '';
 const reserved=n.methods.find(m=>['insert','update','upsert','filterinsertdata','filterupdatedata'].includes(m.name.toLowerCase()));
 if(reserved)throw Error('Rename the custom '+reserved.name+' method on '+n.p.name+' before enabling Allowed columns.');
 return `    protected array $fillableInsert = [${insert.map(quote).join(', ')}];
    protected array $fillableUpdate = [${update.map(quote).join(', ')}];

    public function insert(array $data): bool
    {
        $data = $this->filterInsertData($data);
        if (!$data) {
            $this->reset();
            return false;
        }
        return parent::insert($data);
    }

    public function update(array $data): int
    {
        $data = $this->filterUpdateData($data);
        if (!$data) {
            $this->reset();
            return 0;
        }
        return parent::update($data);
    }

    public function upsert(array $rows, array $conflictColumns, array $updateColumns = []): int
    {
        if (!$rows) {
            return 0;
        }
        $columns = null;
        foreach ($rows as $index => $row) {
            $rows[$index] = $this->filterInsertData($row);
            $columns ??= array_keys($rows[$index]);
            if (!$columns || count($columns) !== count($rows[$index]) || array_diff($columns, array_keys($rows[$index]))) {
                throw new \\InvalidArgumentException('Upsert rows must have matching allowed columns.');
            }
            $rows[$index] = array_replace(array_flip($columns), $rows[$index]);
        }
        if (array_diff($conflictColumns, $columns) || array_diff($updateColumns, $columns)) {
            throw new \\InvalidArgumentException('Upsert keys must be allowed and present in the rows.');
        }
        // An empty list tells Thunder to update every non-conflict column.
        $permitted = $this->fillableUpdate ?: $columns;
        if ($updateColumns && array_diff($updateColumns, $permitted)) {
            throw new \\InvalidArgumentException('An upsert update column is not permitted.');
        }
        if (!$updateColumns) {
            $updateColumns = array_values(array_intersect(array_diff($columns, $conflictColumns), $permitted));
        }
        if (!$updateColumns) {
            throw new \\InvalidArgumentException('No permitted columns to update on conflict.');
        }
        return parent::upsert($rows, $conflictColumns, $updateColumns);
    }

`;
}
// Only structured references are eligible. Snapshot matches before applying a batch.
function offerModelTables(changes,skip=new Set()){
 const targets=new Map();
 for(const {n,before} of changes){
   if(!(n.t==='createTable'||n.t==='dropTable'||Object.hasOwn(alterKinds,n.t)))continue;
   const next=n.p.table;
   if(!before||!ident(before)||!next||!ident(next)||before===next)continue;
   if(!targets.has(before))targets.set(before,new Set());
   targets.get(before).add(next);
 }
 const plans=[];
 for(const [before,names] of targets){
   const matches=nodes(project,'model').filter(m=>!skip.has(m)&&m.p.table===before);
   if(!matches.length)continue;
   if(names.size!==1){toast('Multiple new names for '+before+'. Review model tables manually.');continue}
   const next=[...names][0];
   const other=nodes(project,'migration').flatMap(m=>m.child.nodes).filter(s=>s.p.table===before||s.p.refTable===before);
   const list=matches.map(m=>'• '+m.p.name+(m.label?' ('+m.label+')':'')).join('\n');
   const note=other.length?'\n\n'+other.length+' other migration step(s) still reference '+before+'. Review them separately.':'';
   if(confirm('Update '+matches.length+' matching model(s) from “'+before+'” to “'+next+'”?\n\n'+list+note+'\n\nOK updates model table names. Cancel keeps the migration edit alone. This does not rename a live database table.'))plans.push({matches,next});
 }
 for(const {matches,next} of plans)for(const m of matches)m.p.table=next;
}
function migrationFields(n){
 const names=new Set();
 const files=nodes(project,'migration').filter(activeDefinition).sort((a,b)=>a.p.timestamp.localeCompare(b.p.timestamp));
 for(const migration of files){
   const steps=flowSteps(migration.child);
   for(const step of steps){
     const p=step.p;
     if(p.table!==n.p.table)continue;
     if(step.t==='createTable'){
       for(const line of columnLines(step)){
         const name=line.split(/\s+/)[0].replace(/^`|`$/g,'');
         if(ident(name))names.add(name);
       }
     }
     if(step.t==='dropTable'&&p.direction==='up')names.clear();
     if(['addColumn','modifyColumn'].includes(step.t)&&ident(p.column))names.add(p.column);
     if(step.t==='dropColumn')names.delete(p.column);
     if(step.t==='renameColumn'&&ident(p.newName)){names.delete(p.column);names.add(p.newName)}
   }
 }
 return [...names];
}
function fieldChips(n,key){
 const fields=migrationFields(n),selected=splitList(n.p[key]);
 return fields.length?'<p>From Create Table · click to toggle</p>'+fields.map(name=>`<button type="button" data-act="allowField-${key}-${name}" aria-pressed="${selected.includes(name)}">${name}</button>`).join(''):'';
}
function fieldStatus(n,key){
 try{
   const count=allowedFields(n.p,key).length;
   return count?count+' allowed for '+key.slice(7).toLowerCase()+'.':'Blank allows all columns for '+key.slice(7).toLowerCase()+'.';
 }catch(e){return e.message}
}
function fieldPanel(n,key){
 return (key==='allowedInsert'?'<h3>Allowed columns</h3><p>Separate names with commas or new lines.</p>':'')+`<label>${key.slice(7)} columns<textarea data-key="${key}" rows="3" placeholder="title, body, published" spellcheck="false">${esc(n.p[key])}</textarea></label>
 <p class="formNote" id="status-${key}">${esc(fieldStatus(n,key))}</p><section class="fieldChips" id="chips-${key}">${fieldChips(n,key)}</section>`;
}

// Read the central directory so archives with data descriptors work too.
const packageLimit=16*1024*1024;
function packagePath(path){
 if(typeof path!=='string'||!path||path.length>1024||path.split('/').some(p=>
   !p||p.length>255||p.trim()!==p||/[. ]$/.test(p)||/[<>:"\\|?*\x00-\x1f\x7f]/.test(p)||
   /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p)||p==='__proto__'))
   throw Error('Unsafe ZIP path. Use a relative path without drive names, backslashes or parent directories.');
 return path;
}
function packageFile(n,e){
 const folder=n.p.path.trim().replace(/\/$/,'');
 return (folder?folder+'/':'')+e.path;
}
function checkPackage(n){
 if(!Array.isArray(n.entries)||!n.entries.length||n.entries.length>1000||typeof n.archiveName!=='string')throw Error('Choose a ZIP package with 1–1,000 files.');
 if(n.p.path.trim())buildAt(n,()=>packagePath(n.p.path.trim().replace(/\/$/,'')));
 let size=0;
 const seen=new Set();
 for(const e of n.entries){
   const path=packagePath(e.path).toLowerCase();
   packagePath(packageFile(n,e));
   if(seen.has(path))throw Error('Duplicate ZIP file '+path);
   seen.add(path);
   const b=e.base64;
   if(typeof b!=='string'||b.length%4||/[^a-zA-Z0-9+/=]/.test(b)||b.slice(0,-2).includes('=')||/=[^=]$/.test(b))throw Error('Invalid ZIP file data.');
   size+=b.length/4*3-(b.endsWith('==')?2:b.endsWith('=')?1:0);
   if(size>packageLimit)throw Error('ZIP package exceeds 16 MiB expanded.');
 }
}
async function readPackage(buffer){
 const data=new Uint8Array(buffer),v=new DataView(buffer),decoder=new TextDecoder('utf-8',{fatal:true});
 const u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 const verify=ok=>{if(!ok)throw Error('Invalid or unsupported ZIP. Choose a standard, unencrypted ZIP with UTF-8 filenames.')};
 let end=data.length-22;
 while(end>=Math.max(0,data.length-65557)&&(u32(end)!==0x06054b50||end+22+u16(end+20)!==data.length))end--;
 verify(end>=Math.max(0,data.length-65557)&&!u32(end+4)&&u16(end+8)===u16(end+10));
 const count=u16(end+10),entries=[];
 let at=u32(end+16),total=0;
 verify(at+u32(end+12)===end);
 if(count>1000)throw Error('Choose a ZIP with up to 1,000 entries.');
 for(let i=0;i<count;i++){
   verify(at+46<=end&&u32(at)===0x02014b50);
   const flags=u16(at+8),method=u16(at+10),crc=u32(at+16),packed=u32(at+20),size=u32(at+24);
   const len=u16(at+28),start=u32(at+42),next=at+46+len+u16(at+30)+u16(at+32);
   verify(next<=end&&!(flags&1)&&!u16(at+34)&&[0,8].includes(method)&&[0,4,8].includes(u32(at+38)>>>28));
   verify(start+30<=u32(end+16)&&u32(start)===0x04034b50&&u16(start+8)===method&&!(u16(start+6)&1));
   const offset=start+30+u16(start+26)+u16(start+28);
   verify(offset+packed<=u32(end+16));
   const rawName=decoder.decode(data.subarray(at+46,at+46+len));
   verify(rawName===decoder.decode(data.subarray(start+30,start+30+u16(start+26))));
   at=next;
   const name=rawName.replace(/^(\.\/)+/,'');
   if(name===''&&rawName.endsWith('./'))continue;
   if(name.endsWith('/')){packagePath(name.slice(0,-1));verify(!size);continue}
   const path=packagePath(name);
   total+=size;
   if(total>packageLimit)throw Error('ZIP package exceeds 16 MiB expanded.');
   let bytes=data.subarray(offset,offset+packed);
   if(method===8){
     if(typeof DecompressionStream==='undefined')throw Error('Use a modern browser or a stored ZIP.');
     const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
     bytes=new Uint8Array(size);
     let position=0;
     for(;;){
       const {done,value}=await reader.read();if(done)break;
       if(position+value.length>size){await reader.cancel();verify(false)}
       bytes.set(value,position);position+=value.length;
     }
     verify(position===size);
   }
   verify(bytes.length===size&&zipCRC(bytes)===crc);
   let raw='';
   for(let j=0;j<size;j+=16384)raw+=String.fromCharCode(...bytes.subarray(j,j+16384));
   entries.push({path,base64:btoa(raw)});
 }
 verify(at===end);
 checkPackage({entries,p:{path:''},archiveName:''});
 return entries;
}
async function loadPackage(n,file){
 if(!file)return;
 try{
   if(file.size>20*1024*1024)throw Error('Choose a ZIP smaller than 20 MiB.');
   const entries=await readPackage(await file.arrayBuffer());
   if(!project.nodes.includes(n))return;
   remember();n.entries=entries;n.archiveName=file.name;draw();
   toast($('#status').textContent.startsWith('Use Save')?'Browser storage is full. Save a JSON copy now.':entries.length+' files added to ZIP Package.');
 }catch(e){toast(e.message)}
}

// Import a snapshot. Editing the form later never rewrites a migration.
function formColumn(field){
 const {name,type,validation=[]}=field.p;
 if(!ident(name))throw Error('Rename “'+name+'” to a valid SQL column name before importing.');
 const has=key=>validation.some(r=>r.rule===key);
 const limits=validation.filter(r=>r.rule==='max').map(r=>Number(r.param));
 if(limits.some(x=>!Number.isSafeInteger(x)||x<1))throw Error('Check the max length on '+name+'.');
 const length=limits.length?Math.min(...limits):type==='url'?2048:type==='tel'?32:255;
 let sql;
 if(type==='password')sql='VARCHAR(255)';
 else if(type==='textarea'&&!limits.length)sql='TEXT';
 else if(type==='file')sql='VARCHAR(512)';
 else if(type==='date'||has('date'))sql='DATE';
 else if(has('boolean'))sql='TINYINT(1)';
 else if(has('integer'))sql='INT';
 else if(type==='number'||has('numeric'))sql='DECIMAL(12,2)';
 else sql=length<=4096?'VARCHAR('+length+')':length<=16383?'TEXT':length<=4194303?'MEDIUMTEXT':'LONGTEXT';
 return name+' '+sql+(has('required')&&!has('nullable')?' NOT NULL':' NULL');
}
function planFormColumns(n,ref,replace,overwrite){
 if(!ref)throw Error('Choose a form with connected inputs.');
 const fields=formFields(ref.view.child,ref.form);
 if(!fields.length)throw Error('This form has no active inputs.');
 const key=line=>line.split(/\s+/)[0].replace(/\x60/g,'').toLowerCase();
 const fixed=new Set(['id','date_created','date_updated',...n.p.primaryKey.toLowerCase().split(',').map(s=>s.trim())]);
 const old=columnLines(n),lines=old.filter(l=>!replace||fixed.has(key(l)));
 const seen=new Set(),skipped=[];
 for(const field of fields){
   const col=formColumn(field),k=key(col);
   if(seen.has(k))throw Error('Duplicate form field “'+field.p.name+'”. Use distinct names.');
   seen.add(k);
   const i=lines.findIndex(l=>key(l)===k);
   if(i<0)lines.push(col);
   else if(fixed.has(k)||!overwrite)skipped.push(field.p.name);
   else lines[i]=col;
 }
 const diff=lines.map(line=>{
   const before=old.find(l=>key(l)===key(line));
   return {line,before,status:before===line?'Keep':before?'Update':'Add'};
 });
 for(const line of old)if(!lines.some(l=>key(l)===key(line)))diff.push({line,status:'Remove'});
 return {columns:lines.join('\n'),diff,skipped};
}
function importFormColumns(n){
 const refs=projectForms(project);
 if(!refs.length)return modal('Import form columns','<p>Add a Form to a View and connect its inputs first.</p>');
 modal('Import form columns',`<div id="formImport">
 <label>Source form<select id="columnSource">${refs.map((r,i)=>`<option value="${i}">${esc(r.label)}</option>`).join('')}</select></label>
 <label>Import mode<select id="columnMode"><option value="append">Append · keep unrelated columns</option><option value="replace">Replace · remove unrelated columns</option></select></label>
 <label class="colCheck"><input type="checkbox" id="columnOverwrite" checked> Update matching columns</label>
 <p>Existing primary keys, id, date_created and date_updated are preserved. Import copies the definitions once. You can edit them afterwards.</p>
 <div id="columnDiff"></div><p id="columnStatus" role="status"></p>
 <div class="batchBar"><button data-act="close">Cancel</button><button id="applyColumns">Apply columns</button></div></div>`);
 const apply=$('#applyColumns'),box=$('#columnDiff'),status=$('#columnStatus'),overwrite=$('#columnOverwrite');
 let result;
 function refresh(){
   apply.disabled=true;box.innerHTML='';
   const replace=$('#columnMode').value==='replace';
   overwrite.disabled=replace;
   try{
     result=planFormColumns(n,refs[Number($('#columnSource').value)],replace,replace||overwrite.checked);
     box.innerHTML=result.diff.map(d=>`<div class="importLine" data-state="${d.status}"><b>${d.status}</b><div>${d.status==='Update'?'<s>'+esc(d.before)+'</s><br>':''}<code>${syntax(d.line,'sql')}</code></div></div>`).join('');
     status.textContent=['Add','Update','Remove'].map(k=>k+' '+result.diff.filter(d=>d.status===k).length).join(' · ')+(result.skipped.length?' · Preserved '+result.skipped.join(', '):'');
     apply.disabled=result.columns===n.p.columns;
   }catch(e){status.textContent=e.message}
 }
 $('#formImport').onchange=refresh;
 apply.onclick=()=>{
   if(apply.disabled)return;
   remember(true);n.p.columns=result.columns;$('dialog').close();draw();toast('Imported form columns · Undo available');
 };
 refresh();
}

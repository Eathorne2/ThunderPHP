'use strict';
// A form reference includes its view because duplicating a view preserves its child IDs.
const fieldWidths={width:'12',tabletWidth:'auto',phoneWidth:'12'};
Object.assign(types.input[3],fieldWidths,{validation:[]});
function widthChoices(key){
 const names={12:'Full',9:'Three quarters',8:'Two thirds',6:'Half',4:'Third',3:'Quarter',2:'Sixth'};
 const spans=Array.from({length:12},(_,i)=>[String(12-i),(names[12-i]?names[12-i]+' · ':'')+(12-i)+'/12']);
 return key==='width'?spans:[['auto',key==='tabletWidth'?'Same as desktop':'Same as tablet'],...spans];
}
function widthPanel(n){
 return '<h3>Field width</h3><p>Each row holds 12 columns. Connect inputs directly to Form content in display order.</p>'+
 chooseField('width','Desktop · 900px and up',n.p.width,widthChoices('width'))+
 chooseField('tabletWidth','Tablet · 600–899px',n.p.tabletWidth,widthChoices('tabletWidth'))+
 chooseField('phoneWidth','Phone · under 600px',n.p.phoneWidth,widthChoices('phoneWidth'));
}
function widthStyle(p){
 const desktop=p.width??'12',tablet=p.tabletWidth==='auto'||!p.tabletWidth?desktop:p.tabletWidth,phone=p.phoneWidth==='auto'?tablet:p.phoneWidth??'12';
 if(![desktop,tablet,phone].every(x=>typeof x==='string'&&/^(?:[1-9]|1[0-2])$/.test(x)))throw Error('Choose a field width from 1 to 12 for '+p.name+'.');
 return `--tv-desktop:${desktop};--tv-tablet:${tablet};--tv-phone:${phone}`;
}
types.view[3].pagination='auto';
types.pager[3].pageKey='pager';
types.image[0]='Image Processor · Core\\Image';
types.pager[0]='Create Pager · Core\\Pager';
types.pagination=['Pagination Template','layers','#178e91',{file:'buttons',design:'Pills'}];
types.viewPager=['Display Pager','layers','#1589a6',{key:'pager',template:'inherit'}];
modes.main.push('pagination');
modes.view.push('viewPager');
define('validateForm','Validate Form',{formId:'',errorsKey:'errors',valuesKey:'old'},['data'],['valid','errors','validator','rules'],'branch',{arms:['pass','fail']});
define('validator','Create Validator · Core\\Validate',{rules:'[]'},['data','rules'],['validator'],'dual');
methodList.validator='validate getErrors firstError fails setRules addError isEmpty';
methodList.pager+=' set_total_rows preset render_if_single_page set_base_url set_css set_labels set_page_key show_first_last show_prev_next show_summary use_ellipsis set_renderer';
define('validatorMethod','Validator Method',{method:'validate',args:''},['validator','arguments'],['result'],'dual',{service:'validator'});

const validationTypes={
 required:'',nullable:'',email:'',url:'',numeric:'',integer:'',min:'Minimum length',max:'Maximum length',
 min_value:'Minimum number',max_value:'Maximum number',date:'',match:'Other field name',alpha:'',alpha_numeric:'',no_space:'',
 in:'admin,user,editor',not_in:'banned,deleted',regex:'/^[A-Z0-9]+$/',required_if:'account_type,business',
 file:'',image:'',boolean:'',unique:'Table or JSON options',custom:'Optional parameter'
};
function textareaRows(value){
 if(!/^[1-9]\d*$/.test(value)||!Number.isSafeInteger(Number(value)))throw Error('Rows must be a positive whole number.');
 return value;
}
function checkFieldRules(n){
 if(n.inputTemplate!==undefined)inspectControl(n.inputTemplate);
 if(n.inputCss!==undefined&&(typeof n.inputCss!=='string'||/<\/style\b/i.test(n.inputCss)))throw Error('Invalid input CSS.');
 n.p.rows??='4';
 textareaRows(n.p.rows);
 for(const [key,value] of Object.entries(fieldWidths))n.p[key]??=value;
 widthStyle(n.p);
 n.p.validation??=[];
 if(!Array.isArray(n.p.validation)||n.p.validation.some(r=>!r||!Object.hasOwn(validationTypes,r.rule)||['rule','param','message','custom'].some(k=>typeof r[k]!=='string')))throw Error('Invalid validation rules for '+n.p.name);
}
const formEncodings=[['auto','Auto · detect file inputs'],['multipart/form-data','multipart/form-data · file uploads']];
const classAttribute=p=>p.class?.trim()?' class="'+esc(p.class.trim())+'"':'';
function formMarkup(p,content='@include:content@',buttons='@include:buttons@',upload=p.enctype==='multipart/form-data',layout='standard'){
 const lines=[
   `<form${upload?' enctype="multipart/form-data"':''} action="${esc(p.action)}" method="${esc(p.method)}"${classAttribute(p)}>`,
   ...(p.method==='POST'?['  <?= csrf() ?>']:[]),
   ...(layout==='mixed'?[content]:['  <div class="tv-fields">','    '+content,'  </div>'])
 ];
 if(p.showButton!=='false')lines.push('  <button type="submit"'+(layout==='standard'?'':' class="tv-submit"')+'>'+esc(p.button)+'</button>');
 if(buttons)lines.push('  '+buttons);
 return [...lines,'</form>'].join('\n');
}
function inputMarkup(p,n={},preview=false){
 const errVar=namedVariable(n,'error','$tvError');
 const nested=/^[a-zA-Z_]\w*(?:\.[\w-]+)+$/.test(p.defaultValue);
 const val=nested?readValue(p.defaultValue):readValue(p.name,p.defaultValue.replace(/^=/,''));
 if(n.inputTemplate)return customControl(n,val,errVar,preview);
 const err=p.errorKey?`<?php ${errVar} = ${fieldPaths(p.errorKey)}; ?>
  <small class="tv-field-error">${safeOutput(`is_array(${errVar}) ? reset(${errVar}) : ${errVar}`)}</small>`:'';
 if(p.type==='textarea')return `<label class="tv-input" style="${widthStyle(p)}">${esc(p.label)}
  <textarea name="${esc(p.name)}" rows="${textareaRows(p.rows??'4')}"${classAttribute(p)}>${val}</textarea>
  ${err}
</label>`;
 if(p.type==='hidden')return `<input type="hidden" name="${esc(p.name)}" value="${val}"${classAttribute(p)}>`;
 return `<label class="tv-input" style="${widthStyle(p)}">${esc(p.label)}
  <input type="${esc(p.type)}" name="${esc(p.name)}"${classAttribute(p)}${['file','password'].includes(p.type)?'':' value="'+val+'"'}>
  ${err}
</label>`;
}
function formFields(g,form,ctx=project){
 const fields=[],visited=new Set();
 function visit(n){
   if(n.mute||visited.has(n.id)||n!==form&&n.t==='form')return;
   visited.add(n.id);
   if(n.t==='input')fields.push(n);
   for(const port of ports(n,ctx))for(const child of ordered(g,n,port))visit(child);
 }
 visit(form);return fields;
}
function projectForms(ctx){
 return nodes(ctx,'view').filter(v=>!v.mute).flatMap(v=>nodes(v.child,'form').filter(f=>!f.mute).map((form,i)=>({
   id:v.id+':'+form.id,form,view:v,label:v.p.look+'/'+v.p.file+' · '+(form.label||'Form '+(i+1))+' ('+form.p.method+')'
 })));
}
function ruleLiteral(value){
 if(Array.isArray(value))return '['+value.map(ruleLiteral).join(', ')+']';
 if(value&&typeof value==='object')return '['+Object.entries(value).map(([k,v])=>quote(k)+' => '+ruleLiteral(v)).join(', ')+']';
 return typeof value==='string'?quote(value):String(value);
}
function ruleSource(r,name){
 const rule=r.rule==='custom'?r.custom.trim():r.rule,param=r.param.trim();
 if(!ident(rule))throw Error(name+' needs a valid rule name.');
 if(validationTypes[r.rule]&&r.rule!=='custom'&&!param)throw Error(name+' needs a parameter for '+rule+'.');
 let arg=param;
 if(rule==='unique'&&param.startsWith('{')){
   try{arg=JSON.parse(param)}catch{throw Error(name+' has invalid unique options. Use JSON with double quotes.')}
   if(!arg.table)throw Error(name+' needs a unique table.');
 }else if(['in','not_in'].includes(rule))arg=param.split(',').map(v=>v.trim());
 if(!r.message&&typeof arg==='string')return quote(rule+(arg?':'+arg:''));
 return ruleLiteral({rule,...(arg?{param:arg}:{}),...(r.message?{error_message:r.message}:{})});
}
function formDefinition(ctx,id){
 const ref=projectForms(ctx).find(f=>f.id===id);
 if(!ref)throw Error('Choose a form in Validate Form.');
 const fields=formFields(ref.view.child,ref.form,ctx),seen=new Set(),rules=[],safe=[];
 for(const field of fields){
   const {p}=field;
   if(!p.name.trim()||seen.has(p.name))throw buildFailure(ref.label+' needs distinct, non-empty input names.',...fields.filter(n=>n.p.name===p.name));
   seen.add(p.name);
   if(!['password','file'].includes(p.type))safe.push(quote(p.name));
   if(!p.validation?.length)continue;
   const list=p.validation.map(r=>buildAt(field,()=>ruleSource(r,p.name)));
   rules.push('    '+quote(p.name)+" => ['name' => "+quote(p.label||p.name)+", 'rules' => ["+list.join(', ')+']]');
 }
 if(!rules.length)throw buildFailure('Add validation rules to at least one connected input in '+ref.label+'.',ref.form);
 return {rules:'[\n'+rules.join(',\n')+'\n]',safe:'['+safe.join(', ')+']'};
}
function chooseField(k,label,value,options){
 return `<label>${esc(label)}<select data-key="${k}">${options.map(([id,name])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`;
}
function rulesPanel(n){
 const rows=n.p.validation.map((r,i)=>{
   const attr=k=>`data-rule="${i}" data-part="${k}"`;
   const hint=validationTypes[r.rule];
   return `<div class="method validationRule"><div class="row"><select aria-label="Rule ${i+1}" ${attr('rule')}>${Object.keys(validationTypes).map(k=>`<option ${k===r.rule?'selected':''}>${k}</option>`).join('')}</select>${btn('ruleHelp-'+i,'help','Help for '+r.rule)}${btn('removeRule-'+i,'trash','Remove rule')}</div>
    <p class="formNote">${esc(ruleGuides[r.rule][0])}</p>
    ${r.rule==='custom'?`<label>Registered rule<input ${attr('custom')} value="${esc(r.custom)}" placeholder="phone_zm"></label>`:''}
    ${hint?`<label>Parameter<textarea rows="2" ${attr('param')} placeholder="${esc(hint)}">${esc(r.param)}</textarea></label>`:''}
    ${r.rule==='unique'?`<details><summary>Scoped uniqueness</summary><p>Use a table name or JSON. Also supports primary_key, ignore_value, ignore_from_data and whereNot.</p><code>{"table":"users","column":"email","where":{"deleted":0}}</code></details>`:''}
    <label>Error message<input ${attr('message')} value="${esc(r.message)}" placeholder="Use framework message"></label></div>`;
 }).join('');
 return `<p class="formNote">Use old.${esc(n.p.name)} for a saved value and errors.${esc(n.p.name)} for its error. Prefix dotted literal defaults with =.</p><h3>Server validation</h3>${rows}${btn('addRule','new','Add rule','Add rule')}`;
}
function ruleAction(n,a){
 remember();
 if(a==='addRule'){
   if(!n.p.validation.length){
     if(!n.p.defaultValue&&!['password','file'].includes(n.p.type))n.p.defaultValue='old.'+n.p.name;
     if(!n.p.errorKey||n.p.errorKey===n.p.name+'_error'||n.p.errorKey==='firstname_error')n.p.errorKey='errors.'+n.p.name;
   }
   n.p.validation.push({rule:'required',param:'',message:'',custom:''});
 }
 else n.p.validation.splice(Number(a.slice(11)),1);
 const y=$('#props').scrollTop;draw();$('#props').scrollTop=y;
 if(a==='addRule')$('#props .validationRule:last-of-type')?.scrollIntoView?.({block:'nearest'});
}
function updateRule(n,el){
 const r=n.p.validation[Number(el.dataset.rule)],part=el.dataset.part;
 r[part]=el.value;
 if(part==='rule'){r.param='';r.custom='';const y=$('#props').scrollTop;draw();$('#props').scrollTop=y;return}
 info();canvas();
}

const pagerDesigns={
 Pills:'border-radius:99px;background:var(--surface);border:1px solid var(--border)',
 Tiles:'border-radius:6px;background:var(--background);border:1px solid var(--border);box-shadow:0 2px 0 var(--border)',
 Underline:'border-bottom:3px solid transparent;border-radius:0',
 Circles:'border-radius:50%;border:1px solid var(--primary)',
 Compact:'border-radius:0;border:1px solid var(--border);margin:0',
 Soft:'border-radius:10px;background:color-mix(in srgb,var(--primary) 12%,var(--surface))'
};
function pagerStyles(t){
 if(t.pagerParts)return scopedPager(t,'css');
 const scope='.tv-pager-'+t.id;
 return `${scope}{display:flex;align-items:center;gap:${t.p.design==='Compact'?0:'4px'};flex-wrap:wrap;margin:1rem 0;color:var(--text)}
${scope} .pg{display:inline-grid;place-items:center;box-sizing:border-box;padding:0 .44em;min-width:2.1em;height:2.1em;font-weight:600;text-decoration:none;color:var(--primary);${pagerDesigns[t.p.design]}}
${scope} .current,${scope} a.pg:hover{${t.p.design==='Underline'?'border-color:var(--primary);color:var(--text)':'background:var(--primary);color:var(--surface);border-color:var(--primary)'}}
${scope} .disabled{opacity:.5}
${scope} .summary{flex-basis:100%;font-size:.85em}`;
}
function sampleButtons(t){
 if(t.pagerParts)return customPagerSample(t);
 return `<div class="tv-pager-${t.id}"><span class="pg disabled">Prev</span><span class="pg">1</span><span class="pg current">2</span><span class="pg">3</span><span class="pg">Next</span></div>`;
}
function templateGallery(n){
 if(n.pagerParts)return customPagerTools(n);
 const folder=selectedFile().split('/')[1],colors=colorsFor(project,folder);
 const vars=Object.entries(colors).map(([k,v])=>'--'+k+':'+v).join(';');
 return btn('edit','code','Make this a custom pager','Customize pagination')+'<p class="formNote">Connect to a Look. Its first connected template is the default. Choose another style or Bootstrap on any View or Display Pager.</p>'+Object.keys(pagerDesigns).map((design,i)=>{
   const t={id:'sample'+i,p:{design}};
   return `<button class="pgChoice" aria-pressed="${n.p.design===design}" data-act="pickDesign-${design}" style="${esc(vars)}"><style>${pagerStyles(t)}</style><b>${design}</b>${sampleButtons(t)}</button>`;
 }).join('');
}
function templatesFor(ctx,folder){
 const look=nodes(ctx,'look').find(l=>!l.mute&&l.p.folder===folder);
 return look?ctx.edges.filter(e=>e.a===look.id).map(e=>find(ctx,e.b)).filter(t=>t.t==='pagination'&&!t.mute):[];
}
function templateField(n){
 const v=n.t==='view'?n:current(),k=n.t==='view'?'pagination':'template';
 const options=n.t==='view'?[['auto','First template or Bootstrap']]:[['inherit','View default']];
 options.push(['bootstrap','Bootstrap · framework default'],...templatesFor(project,v.p.look).map(t=>[t.id,(t.label||t.p.file)+' · '+(t.pagerParts?'Custom':t.p.design)]));
 if(!options.some(([id])=>id===n.p[k]))options.push([n.p[k],'Unavailable · choose another']);
 return chooseField(k,'Pagination template',n.p[k],options);
}
function pagerTemplate(ctx,view,choice){
 const templates=templatesFor(ctx,view.p.look);
 if(choice==='inherit')choice=view.p.pagination;
 if(choice==='bootstrap')return null;
 if(choice==='auto')return templates[0];
 const t=templates.find(t=>t.id===choice);
 if(!t)throw Error('Choose a pagination template connected to '+view.p.look+' in '+view.p.file+'.');
 return t;
}
function pagerRenderer(t){
 if(!validFileStem(t.p.file))throw Error(fileStemHelp);
 if(!Object.hasOwn(pagerDesigns,t.p.design))throw Error('Choose a pagination design.');
 if(t.pagerParts)return customPagerRenderer(t);
 return guard+`return static function (array $items, \\Core\\Pager $pager) {
    $html = '<nav class="tv-pager-${t.id}" aria-label="Pagination">';
    if ($pager->is_summary_enabled()) {
        $html .= '<span class="summary">' . esc($pager->summary_text()) . '</span>';
    }
    foreach ($items as $item) {
        $label = esc($item['type'] === 'prev' && $item['label'] === 'Previous' ? 'Prev' : $item['label']);
        if ($item['type'] === 'ellipsis') {
            $html .= '<span class="pg">' . $label . '</span>';
        } elseif (!empty($item['active'])) {
            $html .= '<span class="pg current" aria-current="page">' . $label . '</span>';
        } elseif (!empty($item['disabled'])) {
            $html .= '<span class="pg disabled" aria-disabled="true">' . $label . '</span>';
        } else {
            $html .= '<a class="pg" href="' . esc($item['url']) . '">' . $label . '</a>';
        }
    }
    return $html . '</nav>';
};
`;
}
function pagerMarkup(n,ctx,view,css,preview){
 const t=pagerTemplate(ctx,view,n.p.template);
 if(t)collectSource(css,pagerStyles(t),t,'css');
 if(preview)return t?sampleButtons(t):'<p>‹ Prev &nbsp; 1 &nbsp; 2 &nbsp; 3 &nbsp; Next ›</p>';
 const ref=n.p.key==='$pager'?"$pager ?? get_val('pager')":n.p.key.startsWith('$')?phpVariable(n.p.key):fieldPaths(n.p.key||'pager');
 const pager=namedVariable(n,'display','$tvPager');
 return `<?php
${pager} = ${ref} ?? null;
if (${pager} instanceof \\Core\\Pager) {
    ${t?`${pager} = clone ${pager};
    ${pager}->set_renderer(require current_look('pagination/${t.p.file}.php'));
    `:`if ((${pager}->labels['prev'] ?? null) === 'Previous') {
        ${pager} = clone ${pager};
        ${pager}->set_labels(['prev' => 'Prev']);
    }
    `}${pager}->display();
}
?>`;
}

// Keep the field identity and all validation metadata on the original input.
function initialControl(p){
 const control=p.type==='textarea'?'<textarea @field@></textarea>':'<input @field@>';
 return (p.type==='hidden'?control:'<label>\n  @label@\n  '+control+'\n</label>')+'\n<small>@error@</small>';
}
function bindingAttributes(raw,repair,marker,managed){
 const attrs=new Map(),source=raw.replace(/\/\s*$/,'').trimEnd();
 const attr=/\s+([^\s"'<>/=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'<>`=]+))?/y;
 let bound=false;
 for(let i=0;i<source.length;){
   attr.lastIndex=i;
   const part=attr.exec(source);
   if(!part)throw Error('Check attribute spacing and quotes on the opening tag.');
   i=attr.lastIndex;
   const key=part[1].toLowerCase();
   if(key===marker&&part[1]===key&&!part[2]&&!bound){bound=true;continue}
   if(managed.includes(key)){
     if(repair)continue;
     throw Error('Remove “'+key+'”. Use Properties for submission settings or click Bind.');
   }
   if(attrs.has(key)||key.includes('@'))throw Error('Check the attribute “'+key+'”. Use '+marker+' once.');
   attrs.set(key,part[2]||'');
 }
 return {attrs,bound};
}
function mergeControlClass(attrs,p){
 if(p.class.trim()){
   const old=attrs.get('class')||'';
   attrs.set('class','"'+(old?(old.replace(/^(['"])(.*)\1$/s,'$2').replaceAll('"','&quot;')+' '):'')+esc(p.class.trim())+'"');
 }
}
function attributeText(attrs){
 return [...attrs].map(([k,v])=>' '+k+(v?'='+v:'')).join('');
}
function inspectControl(code,repair=false){
 if(typeof code!=='string'||/<\?|<(?:form|script|style|template|select|fieldset\b[^>]*\bdisabled)\b/i.test(code))
   throw Error('Use HTML only. Keep the field enabled, use the parent form and add styles in Input CSS.');
 const visible=code.replace(/<!--[\s\S]*?-->/g,m=>' '.repeat(m.length));
 const controls=[...visible.matchAll(/<(input|textarea)(?=\s|\/?>)((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi)];
 if(!controls.length&&repair)return {code:code.trimEnd()+'\n<input @field@>'+(!code.includes('@error@')?'\n<small>@error@</small>':'')};
 if(controls.length!==1)throw Error('Keep exactly one <input @field@> or <textarea @field@></textarea>.');
 const [tag,kind,raw]=controls[0],start=controls[0].index;
 let end=start+tag.length;
 if(kind.toLowerCase()==='textarea'){
   const closing=visible.slice(end).match(/^\s*<\/textarea\s*>/i);
   if(!closing)throw Error('Leave the textarea empty and keep its closing tag. Use Default value in Properties.');
   end+=closing[0].length;
 }
 const {attrs,bound}=bindingAttributes(raw,repair,'@field@',['name','type','value','rows','form','disabled','dirname']);
 const extra=attributeText(attrs);
 if(repair)return {code:code.slice(0,start)+'<'+kind+' @field@'+extra+'>'+(kind.toLowerCase()==='textarea'?'</textarea>':'')+code.slice(end)+(!code.includes('@error@')?'\n<small>@error@</small>':'')};
 if(!bound||code.split('@field@').length!==2)throw Error('Add @field@ once inside the opening field tag, for example <input @field@>.');
 if(code.split('@error@').length!==2||!visible.replace(/<(?:[^>"']|"[^"]*"|'[^']*')*>/g,'').includes('@error@'))
   throw Error('Add @error@ once as text, for example <small>@error@</small>.');
 if(typeof document!=='undefined'&&document.createElement){
   const tpl=document.createElement('template');
   if(tpl.content){
     tpl.innerHTML=code;
     const fields=tpl.content.querySelectorAll('input,textarea,select');
     if(fields.length!==1||!fields[0].hasAttribute('@field@')||fields[0].matches(':disabled')||!tpl.content.textContent.includes('@error@'))
       throw Error('Check your HTML. Keep one active field and a separate @error@ message.');
   }
 }
 return {start,end,attrs};
}
function customControl(n,val,errVar,preview){
 const p=n.p,code=n.inputTemplate,{start,end,attrs}=inspectControl(code);
 for(const [k,v] of attrs)attrs.set(k,v.replace(/@(name|label)@/g,(_,key)=>esc(p[key])));
 mergeControlClass(attrs,p);
 const extra=attributeText(attrs);
 const name=' name="'+esc(p.name)+'"';
 const value=preview?'':val;
 const field=p.type==='textarea'?`<textarea${name} rows="${textareaRows(p.rows)}"${extra}>${value}</textarea>`:
   `<input type="${esc(p.type)}"${name}${['password','file'].includes(p.type)?'':' value="'+value+'"'}${extra}>`;
 const error=p.errorKey&&!preview?`<?php ${errVar} = ${fieldPaths(p.errorKey)}; ?>`+safeOutput(`is_array(${errVar}) ? reset(${errVar}) : ${errVar}`):'';
 const parts={label:esc(p.label),name:esc(p.name),error};
 const fill=s=>s.replace(/@(label|name|error)@/g,(_,k)=>parts[k]);
 return fill(code.slice(0,start))+field+fill(code.slice(end));
}

function inputTools(n){
 return btn('edit','code','Edit HTML',n.inputTemplate?'Edit input HTML':'Customize input')+
   (n.inputTemplate?btn('inputCss','code','Page styles for this field','Input CSS')+btn('resetInput','undo','Remove custom HTML and CSS','Restore standard input')+
   '<p>Custom layout · Use your own CSS for spacing and width.'+(n.p.errorKey?'':' Set an error key to display errors.')+'</p>':'');
}
function editControlTemplate(n,field){
 const css=field==='css',form=n.t==='form',kind=form?'form':'input';
 const inspect=form?inspectForm:inspectControl,starter=form?initialForm:initialControl;
 const title=form?(n.label||'Form'):n.p.label;
 const formHint='Put @form@ inside the opening tag. Keep @csrf@ for POST, @include:content@ for connected fields, @submit@ for the default button and @include:buttons@ for custom actions. Inactive markers output nothing. Bind form uses Properties for action, method and encoding. Disable the default button if you supply your own.';

 const hint=css?'Styles apply to this page. Use a unique class on your '+kind+' to target it.':form?formHint:
   'Keep @field@ inside the control for name, type, class and value. Properties determine the control type. Place @error@ where errors belong. Optional text markers are @label@ and @name@. Bind field replaces fixed submission attributes and adds missing markers.';
 modal(title+(css?' · '+(form?'Form':'Input')+' CSS':' · Custom '+kind+' HTML'),`<p>${hint}</p><textarea id="editor" aria-label="${kind} source" spellcheck="false"></textarea><p id="problem" role="alert"></p><div class="row">${css?'':'<button id="bindField">Bind '+(form?'form':'field')+'</button><button id="starterField">Reset markup</button>'}${btn('apply','save','Apply edits',css?'Apply CSS':'Apply custom '+kind)}</div>`);
 const area=$('#editor'),problem=$('#problem');
 area.value=css?n[kind+'Css']||'':n[kind+'Template']||starter(n.p);
 colorEditor(area,css?'css':'mixed');
 function check(){
   try{
     if(!css)inspect(area.value);
     if(css&&/<\/style\b/i.test(area.value))throw Error('Enter CSS rules only.');
     problem.textContent='';return true;
   }catch(e){problem.textContent=e.message;return false}
 }
 if(!css){
   function update(code){
     area.value=code;area.dispatchEvent?.(new Event('input'));check();area.focus?.();
   }
   $('#bindField').onclick=()=>{try{update(inspect(area.value,true).code)}catch(e){problem.textContent=e.message}};
   $('#starterField').onclick=()=>{if(confirm('Replace this markup with the starter template?'))update(starter(n.p))};
 }
 area.addEventListener?.('input',check);check();area.focus?.();
 $('[data-act=apply]').onclick=()=>{
   if(!check())return;
   const k=kind+(css?'Css':'Template');
   if(n[k]!==area.value){remember();n[k]=area.value}
   $('dialog').close();draw();
 };
}

// Custom form templates are presentation metadata. The form ID, properties
// and port names stay stable for validators, macros and migration imports.
const formSlots=['@csrf@','@include:content@','@submit@','@include:buttons@'];
const initialForm=()=>`<form @form@>
  @csrf@
  <div class="form-body">
    @include:content@
  </div>
  <div class="form-actions">
    @submit@
    @include:buttons@
  </div>
</form>`;
function inspectForm(code,repair=false){
 if(typeof code!=='string'||/<\?|<(?:script|style|template|noscript|iframe|plaintext|xmp)\b/i.test(code))
   throw Error('Use HTML and form markers only. Put styles in Form CSS.');
 const visible=code.replace(/<!--[\s\S]*?-->/g,m=>' '.repeat(m.length));
 const tags=[...visible.matchAll(/<\/?[a-z][\w:-]*(?=\s|\/?>)(?:[^<>"']|"[^"]*"|'[^']*')*>/gi)];
 const forms=tags.filter(m=>/^<\/?form(?=\s|\/?>)/i.test(m[0]));
 if(!forms.length&&repair&&!/<\/?form\b/i.test(visible))return inspectForm('<form @form@>\n'+code+'\n</form>',true);
 if(forms.length!==2||!/^<form\b/i.test(forms[0][0])||!/^<\/form\s*>$/i.test(forms[1][0])||/\/>$/.test(forms[0][0]))
   throw Error('Keep one <form @form@> opening tag and one </form> closing tag. Do not nest forms.');
 const [open,close]=forms,start=open.index,end=start+open[0].length;
 const {attrs,bound}=bindingAttributes(open[0].slice(5,-1),repair,'@form@',['method','action','enctype','data-tv-custom']);
 const inner=code.slice(end,close.index);
 if(repair){
   const body=inner.trimEnd();
   const missing=formSlots.filter(token=>!body.includes(token));
   const before=missing.includes('@csrf@')?'\n  @csrf@':'';
   const after=missing.slice(before?1:0).map(token=>'\n  '+token).join('');
   return {code:code.slice(0,start)+'<form @form@'+attributeText(attrs)+'>'+before+body+after+'\n'+code.slice(close.index)};
 }
 if(!bound||code.split('@form@').length!==2)throw Error('Place @form@ once inside the opening tag, for example <form @form@>.');
 const text=visible.slice(end,close.index).replace(/<(?:[^>"']|"[^"]*"|'[^']*')*>/g,' ');
 const missing=formSlots.filter(token=>!text.includes(token));
 if(missing.length)throw Error('Place these markers inside the form as text, or click Bind form to insert them. '+missing.join('  '));
 for(const token of formSlots)if(code.split(token).length!==2)throw Error('Keep only one '+token+' in the template.');
 if(tags.some(m=>/^<(?:button|input)\b/i.test(m[0])&&/\sform(?:method|action|enctype)\s*=/i.test(m[0])))
   throw Error('Remove submit overrides such as formaction. Manage submission in Properties.');
 if(typeof document!=='undefined'&&document.createElement){
   const tpl=document.createElement('template');
   if(tpl.content){
     tpl.innerHTML=code.replace(/@(?:csrf|include:content|submit|include:buttons)@/g,token=>'<span data-tv-slot="'+token+'"></span>');
     const form=tpl.content.querySelector('form');
     if(!form?.hasAttribute('@form@'))throw Error('Keep a valid form with @form@ in its opening tag.');
     for(const token of formSlots){
       const slot=form.querySelector('[data-tv-slot="'+token+'"]');
       if(!slot||slot.closest('button,textarea,select,option,fieldset[disabled],datalist'))
         throw Error('Move '+token+' into an enabled container inside the form, outside other controls.');
     }
   }
 }
 return {start,end,attrs};
}
function customFormMarkup(n,content='@include:content@',buttons='@include:buttons@',upload=n.p.enctype==='multipart/form-data',preview=false){
 const p=n.p,code=n.formTemplate,{start,end,attrs}=inspectForm(code);
 mergeControlClass(attrs,p);
 const opening='<form data-tv-custom action="'+esc(p.action)+'" method="'+esc(p.method)+'"'+(upload?' enctype="multipart/form-data"':'')+attributeText(attrs)+'>';
 const values={'@csrf@':p.method==='POST'&&!preview?'<?= csrf() ?>':'','@include:content@':content,
   '@submit@':p.showButton==='false'?'':'<button type="submit">'+esc(p.button)+'</button>','@include:buttons@':buttons};
 return code.slice(0,start)+opening+code.slice(end).replace(/@(?:csrf|include:content|submit|include:buttons)@/g,k=>values[k]);
}
function formTools(n){
 return btn('edit','code','Edit form HTML',n.formTemplate?'Edit form HTML':'Customize form')+
 (n.formTemplate?btn('formCss','code','Edit page styles','Form CSS')+btn('resetForm','undo','Remove form HTML and CSS','Restore standard form')+
 '<p>Custom layout · Inputs keep their own styling and widths. Use the buttons port for extra actions.</p>':'');
}

const pagerParts={
 layout:['Layout','Keep @items@ once for the buttons. Optional @summary@ follows the Pager summary setting. @scope@ supplies a unique class for this node.'],
 link:['Link','Use <a href="@url@">@label@</a>. Optional @type@ identifies the pager item, including prev and next.'],
 current:['Current','Keep @label@ inside an element with aria-current="page". This item has no link.'],
 disabled:['Disabled','Keep @label@ inside an element with aria-disabled="true". This item has no link.'],
 gap:['Ellipsis','Keep @label@ for the gap between page ranges.'],
 css:['CSS','Use .@scope@ to target this pager and var(--primary) for the connected Look colour.']
};
function newPagerParts(){
 return {
 layout:`<nav class="@scope@" aria-label="Pagination">
  <span class="summary">@summary@</span>
  <div class="pages">@items@</div>
</nav>`,
 link:'<a class="page @type@" href="@url@">@label@</a>',
 current:'<span class="page current" aria-current="page">@label@</span>',
 disabled:'<span class="page muted @type@" aria-disabled="true">@label@</span>',
 gap:'<span class="gap">@label@</span>',
 css:`.@scope@ {display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin:1.2rem 0; color:var(--text)}
.@scope@ .summary {font-size:.85em}
.@scope@ .summary:empty {display:none}
.@scope@ .pages {display:flex; align-items:center; flex-wrap:wrap; gap:.3rem}
.@scope@ .page {padding:.45em .8em; border-radius:.5em; background:var(--surface); border:1px solid var(--border); color:var(--text); text-decoration:none}
.@scope@ a:hover, .@scope@ .current {background:var(--primary); color:var(--surface); border-color:var(--primary)}
.@scope@ .muted {opacity:.48}
.@scope@ .gap {padding:.3em}`};
}
function checkPagerPart(key,code){
 if(typeof code!=='string'||/<\?|<\/?style\b/i.test(code))throw Error('Enter plain '+(key==='css'?'CSS rules':'HTML')+' without PHP or style tags.');
 if(key==='css')return;
 const visible=code.replace(/<!--[\s\S]*?-->/g,'');
 if(/<\/?(?:script|template|iframe|noscript|textarea|select|title|xmp|plaintext|object|embed|base|meta|link)\b|\son\w+\s*=/i.test(visible))throw Error('Use display markup without scripts, event handlers or embedded documents.');
 const layout=key==='layout',token=layout?'@items@':'@label@';
 const text=visible.replace(/<(?:[^>"']|"[^"]*"|'[^']*')*>/g,' ');
 if(code.split(token).length!==2||!text.includes(token))throw Error('Keep '+token+' exactly once as visible text.');
 const allowed=layout?['scope','items','summary']:['scope','type','label',...(key==='link'?['url']:[])];
 for(const m of code.matchAll(/@([a-zA-Z][\w:-]*)@/g))if(!allowed.includes(m[1]))throw Error('Unexpected marker '+m[0]+'.');
 if(layout&&code.includes('@summary@')&&(code.split('@summary@').length!==2||!text.includes('@summary@')))throw Error('Place @summary@ once as text, or remove it.');
 const links=visible.match(/<a(?=\s|>)(?:[^>"']|"[^"]*"|'[^']*')*>/gi)||[];
 if(key==='link'){
   if(links.length!==1||code.split('@url@').length!==2||!/\shref\s*=\s*(["'])@url@\1/i.test(links[0])||!/<\/a\s*>/i.test(visible))throw Error('Use one link with href="@url@" and a closing </a>.');
 }else if(links.length||/<button\b/i.test(visible))throw Error('Only the Link section should contain clickable elements.');
 const aria=key==='current'?'aria-current':key==='disabled'?'aria-disabled':'',value=key==='current'?'page':'true';
 if(aria&&!new RegExp('\\s'+aria+'\\s*=\\s*(["\\x27])'+value+'\\1','i').test(visible))throw Error('Wrap @label@ in an element with '+aria+'="'+value+'".');
 if(typeof document!=='undefined'&&document.createElement){
   const tpl=document.createElement('template');
   if(tpl.content){
     tpl.innerHTML=code;
     const root=tpl.content;
     const owner=aria?root.querySelector('['+aria+'="'+value+'"]'):key==='link'?root.querySelector('a[href="@url@"]'):root;
     if(!owner?.textContent.includes(token))throw Error('Place '+token+' inside the '+(aria||'required')+' element.');
   }
 }
}
function checkPagerParts(parts){
 if(!parts||typeof parts!=='object'||Array.isArray(parts))throw Error('Invalid custom pagination data.');
 for(const [key,[name]] of Object.entries(pagerParts)){
   try{checkPagerPart(key,parts[key])}catch(e){throw Object.assign(Error(name+' · '+e.message),{part:key})}
 }
}
function scopedPager(t,key){
 return t.pagerParts[key].replaceAll('@scope@','tv-pager-'+t.id);
}
function customPagerSample(t,page=6){
 const link=(type,label,disabled=false,active=false)=>scopedPager(t,disabled?'disabled':active?'current':type==='ellipsis'?'gap':'link')
   .replace(/@(url|type|label)@/g,(_,k)=>({url:'#',type,label})[k]);
 const rows=page===1?[1,2,3,'…',12]:page===12?[1,'…',10,11,12]:[1,'…',5,6,7,'…',12];
 const items=link('prev','Prev',page===1)+rows.map(i=>link(i==='…'?'ellipsis':'page',String(i),false,i===page)).join('')+link('next','Next',page===12);
 return scopedPager(t,'layout').replace(/@(summary|items)@/g,(_,k)=>k==='items'?items:'Showing '+(page*10-9)+'–'+page*10+' of 120');
}
function customPagerRenderer(t){
 checkPagerParts(t.pagerParts);
 const tokens={label:'$label',url:"esc($item['url'])",type:"esc($item['type'])",summary:'$summary',items:'$buttons'};
 const expr=key=>scopedPager(t,key).split(/(@(?:url|type|label|summary|items)@)/g).map((s,i)=>i%2?tokens[s.slice(1,-1)]:s?quote(s):'').filter(Boolean).join(' . ');
 return guard+`return static function (array $items, \\Core\\Pager $pager) {
    $summary = $pager->is_summary_enabled() ? esc($pager->summary_text()) : '';
    $buttons = '';
    foreach ($items as $item) {
        $label = esc($item['type'] === 'prev' && $item['label'] === 'Previous' ? 'Prev' : $item['label']);
        if ($item['type'] === 'ellipsis') {
            $buttons .= ${expr('gap')};
        } elseif (!empty($item['active'])) {
            $buttons .= ${expr('current')};
        } elseif (!empty($item['disabled'])) {
            $buttons .= ${expr('disabled')};
        } else {
            $buttons .= ${expr('link')};
        }
    }
    return ${expr('layout')};
};
`;
}
function customPagerTools(n){
 return '<p>Connect to a Look. Select this file on a View or Display Pager.</p>'+btn('edit','code','Edit custom pagination','Edit HTML')+
 btn('pagerCss','code','Edit pager styles','Pagination CSS')+btn('pagerReset','undo','Remove custom markup and styling','Restore template gallery');
}
function editPagerParts(n,first='layout'){
 const draft=clone(n.pagerParts||newPagerParts()),folder=selectedFile().split('/')[1],colors=colorsFor(project,folder);
 modal('Custom Pagination · '+n.p.file,`<div id="pgTabs">${Object.entries(pagerParts).map(([k,[label]])=>'<button data-pg-part="'+k+'">'+label+'</button>').join('')}</div>
 <p id="pgHelp"></p><textarea id="editor" spellcheck="false" aria-label="Pagination source"></textarea>
 <p id="problem" role="alert"></p>
 <iframe sandbox id="pgLive" title="Pagination sample"></iframe>
 <div id="pgActions"><select aria-label="Preview page" id="pgPage"><option value="6">Middle page</option><option value="1">First page</option><option value="12">Last page</option></select>
 <button id="pgStarter">Reset section</button>${btn('apply','save','Apply pagination','Apply pagination')}</div>`);
 const area=$('#editor'),frame=$('#pgLive'),pick=$('#pgPage'),problem=$('#problem');
 let part=first;
 function refresh(){
   draft[part]=area.value;
   try{checkPagerParts(draft)}catch(e){problem.textContent=e.message;return e.part}
   problem.textContent='';
   const t={id:n.id,pagerParts:draft};
   frame.srcdoc=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><style>${themeCss(colors)}body{font:15px system-ui;background:var(--background);margin:12px}a{pointer-events:none}${pagerStyles(t)}</style>${customPagerSample(t,Number(pick.value)||6)}`;
 }
 function load(key){
   part=key;area.value=draft[key];
   $('#pgHelp').textContent=pagerParts[key][1];
   for(const b of $$('[data-pg-part]'))b.setAttribute('aria-pressed',String(b.dataset.pgPart===key));
   if(area.dataset){area.dataset.syntax=key==='css'?'css':'mixed';area.dispatchEvent(new Event('syntaxchange'))}
   area.scrollTop=area.scrollLeft=0;refresh();area.focus?.();
 }
 colorEditor(area,'mixed');
 area.addEventListener?.('input',refresh);pick.onchange=refresh;
 $('#pgTabs').onclick=e=>{const key=e.target.closest('[data-pg-part]')?.dataset.pgPart;if(key){draft[part]=area.value;load(key)}};
 $('#pgStarter').onclick=()=>{if(confirm('Reset the '+pagerParts[part][0]+' section only?')){draft[part]=newPagerParts()[part];load(part)}};
 $('[data-act=apply]').onclick=()=>{
   const error=refresh();if(error)return load(error);
   if(json(n.pagerParts)!==json(draft)){remember();n.pagerParts=draft}
   $('dialog').close();draw();
 };
 load(first);
}

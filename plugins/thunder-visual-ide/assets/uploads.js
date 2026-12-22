'use strict';
define('imageUpload','Check Image Upload',{field:'photo',maxMB:'8',maxPixels:'16000000'},['file'],['valid','upload','width','height','error'],'branch',{arms:['pass','fail']});
define('resizeUpload','Save Resized Image',{folder:'image-lab',maxEdge:'1000'},['upload','image','limit'],['success','url','path','dimensions','original','size','error'],'branch',{arms:['pass','fail']});

// Private names stay inside PHP closures. Only named output ports enter the graph scope.
function uploadSource({t,p,v,set,send,get,fail,result}){
 const check=t==='imageUpload';
 const integer=(value,label)=>{
   if(!/^[1-9]\d{0,8}$/.test(value))fail('Enter a positive whole number for '+label+'.');
   return value;
 };
 const hidden=set('details',check?inspectUpload():saveImage());
 for(const k of specs[t].outputs)set(k,hidden+'['+quote(k)+'] ?? '+(['success','valid'].includes(k)?'false':"''"));
 result.condition=v;
 function inspectUpload(){
   if(!p.field.trim())fail('Enter a file field name.');
   const file=get('file','(new \\Core\\Request())->files('+quote(p.field)+')');
   return `(static function ($file) {
    if (!is_array($file) || ($file['error'] ?? null) !== UPLOAD_ERR_OK ||
        !is_string($file['tmp_name'] ?? null) || !is_uploaded_file($file['tmp_name'])) {
        return ['error' => 'Choose one photo within the server upload limit.'];
    }
    $bytes = @filesize($file['tmp_name']);
    if (!$bytes || $bytes > ${integer(p.maxMB,'maximum MB')} * 1024 * 1024) {
        return ['error' => 'Choose a photo up to ${p.maxMB} MB.'];
    }
    $info = @getimagesize($file['tmp_name']);
    if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG], true)) {
        return ['error' => 'Choose a JPEG or PNG image.'];
    }
    if (min($info[0], $info[1]) < 1 || $info[0] * $info[1] > ${integer(p.maxPixels,'maximum pixels')}) {
        return ['error' => 'This image exceeds the allowed dimensions.'];
    }
    return ['valid' => true, 'upload' => $file, 'width' => $info[0], 'height' => $info[1]];
})(${file})`;
 }
 function saveImage(){
   if(!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(p.folder))fail('Choose a folder under uploads, for example photos/products.');
   const file=get('upload'),image=get('image','new \\Core\\Image()'),limit=get('limit',integer(p.maxEdge,'maximum edge'));
   return `(static function ($file, $image, $limit) {
    if (!extension_loaded('gd')) return ['error' => 'Enable the PHP GD extension.'];
    $limit = (int) $limit;
    if ($limit < 1 || !is_string($file['tmp_name'] ?? null) || !is_uploaded_file($file['tmp_name'])) {
        return ['error' => 'Invalid photo or resize limit.'];
    }
    $info = @getimagesize($file['tmp_name']);
    $formats = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png'];
    if (!$info || !isset($formats[$info[2]])) return ['error' => 'Choose a JPEG or PNG.'];
    $folder = ROOTPATH . 'public/uploads/${p.folder}/';
    if ((!is_dir($folder) && !@mkdir($folder, 0755, true) && !is_dir($folder)) || !is_writable($folder)) {
        return ['error' => 'The upload folder is not writable.'];
    }
    $name = bin2hex(random_bytes(16)) . '.' . $formats[$info[2]];
    $source = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'original-' . $name;
    $output = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'resized-' . $name;
    $path = $folder . $name;
    $published = false;
    try {
        $stored = $image->from_upload($file, $source);
        if (empty($stored['success'])) return ['error' => 'Unable to stage the upload.'];
        $edge = max($info[0], $info[1]);
        if ($edge > $limit) {
            $image->resize($source, $limit, $output);
        } else {
            $image->save_as($source, $output);
        }
        $final = @getimagesize($output);
        if (!$final || $final[2] !== $info[2] || max($final[0], $final[1]) !== min($edge, $limit)) {
            return ['error' => 'Could not verify the processed image.'];
        }
        if (!@copy($output, $path)) return ['error' => 'Could not save the image.'];
        $published = true;
        return [
            'success' => true, 'path' => $path,
            'url' => rtrim(ROOT, '/') . '/uploads/${p.folder}/' . $name,
            'original' => $info[0] . ' × ' . $info[1],
            'dimensions' => $final[0] . ' × ' . $final[1],
            'size' => number_format(filesize($path) / 1024, 1) . ' KB',
        ];
    } catch (\\Throwable $error) {
        return ['error' => 'Image processing failed. Check GD and the upload folder.'];
    } finally {
        if (is_file($source)) @unlink($source);
        if (is_file($output)) @unlink($output);
        if (!$published && is_file($path)) @unlink($path);
    }
})(${file}, ${image}, ${limit})`;
 }
}

// Single-field uploads. Keep the older two-step nodes compatible with saved projects.
const uploadFormats={
 jpg:['JPEG','image/jpeg','jpg jpeg'],png:['PNG','image/png'],webp:['WebP','image/webp'],gif:['GIF','image/gif'],
 pdf:['PDF','application/pdf'],txt:['Text','text/plain'],csv:['CSV','text/csv text/plain'],json:['JSON','application/json text/plain'],
 docx:['Word','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
 xlsx:['Excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
 pptx:['PowerPoint','application/vnd.openxmlformats-officedocument.presentationml.presentation'],
 zip:['ZIP','application/zip application/x-zip-compressed'],mp3:['MP3','audio/mpeg'],wav:['WAV','audio/wav audio/x-wav'],
 mp4:['MP4','video/mp4'],webm:['WebM','video/webm'],ogg:['OGG','audio/ogg application/ogg']
};
const uploadImages=['jpg','png','webp','gif'];
const uploadNode=n=>['uploadImage','uploadFile'].includes(n.t);
const uploadChoices={
 outputFormat:[['source','Same as upload'],['webp','WebP'],['jpg','JPEG'],['gif','GIF'],['png','PNG']],
 naming:[['random','Generate random name'],['safe','Clean original + random suffix'],['keep','Clean original · reject duplicates']],
 transform:[['resize','Resize · longest edge'],['crop','Crop to exact dimensions'],['contain','Fit inside a white box'],['original','Original dimensions']],
 alignment:['center','top','bottom','left','right'].map(x=>[x,x])
};
for(const image of [true,false]){
 const common={field:image?'photo':'document',requiredUpload:'true',formats:image?'jpg png webp':'pdf',...(!image?{customTypes:''}:{}),
 maxMB:image?'8':'10',storage:'uploads/',privateUpload:'false',naming:'random',prefix:''};
 define(image?'uploadImage':'uploadFile',image?'Image Upload':'File Upload',image?{...common,outputFormat:'source',transform:'resize',maxEdge:'1000',targetWidth:'400',targetHeight:'400',alignment:'center',upscale:'true',quality:'85',minWidth:'1',minHeight:'1',maxWidth:'6000',maxHeight:'6000',maxPixels:'16000000'}:common,
 [],['success','errors','uploaded','path','absolutePath','url','filename','original','mime','size',...(image?['width','height']:[]),'error'],'branch',{arms:['pass','fail']});
}
function uploadProperty(n,k,v){
 const p=n.p,mode=p.transform;
 const tick=(key,label,checked,value='true',title='')=>`<label class="upTick" title="${esc(title)}"><input type="checkbox" data-key="${key}" value="${value}" ${checked?'checked':''}>${esc(label)}</label>`;
 if(k==='storage')return `<label>Storage<input type="text" data-key="storage" value="${esc(v)}" placeholder="uploads/" spellcheck="false"></label><p>Enter a relative folder such as <code>uploads/photos/</code>. Path returns this folder and the saved filename.</p>`;
 if(k==='privateUpload')return tick(k,'Private storage',v==='true')+'<p>'+(v==='true'?'Saved beside the project in a directory named after it with a -private suffix. URL is empty.':'Saved relative to index.php. Files can be accessed by URL.')+'</p>';
 if(k==='outputFormat')return chooseField(k,'Output format',v,uploadChoices[k])+'<p>Accepted formats control what users can upload. Output format controls the saved file. Conversion requires GD support and flattens animated GIFs.</p>';
 if(k==='formats')return '<fieldset class="upFormats"><legend>Accepted formats</legend><div>'+(mode?uploadImages:Object.keys(uploadFormats)).map(id=>tick(k,uploadFormats[id][0],v.split(' ').includes(id),id,uploadFormats[id][1])).join('')+'</div></fieldset>';
 if(k==='customTypes')return `<label>Extra MIME types · one per line<textarea data-key="customTypes" placeholder="application/epub+zip epub" spellcheck="false">${esc(v)}</textarea></label><p>Enter MIME type then extension(s), separated by spaces. Use private storage for new extensions.</p>`;
 if(k==='requiredUpload')return tick(k,'Required',v==='true');
 if(k==='upscale')return mode==='crop'?tick(k,'Enlarge small images to fit crop',v==='true'):'';
 if(k==='alignment'&&mode!=='crop'||k==='maxEdge'&&mode!=='resize'||['targetWidth','targetHeight'].includes(k)&&!['crop','contain'].includes(mode)||k==='quality'&&(['gif','png'].includes(p.outputFormat)||mode==='original'&&p.outputFormat==='source'))return '';
 const label=({field:'File input name',maxMB:'Maximum file size (MB)',prefix:'Filename prefix (optional)',naming:'Filename',transform:'Image processing',maxEdge:'Longest edge (px)',targetWidth:'Output width (px)',targetHeight:'Output height (px)',alignment:'Crop focus',quality:'JPEG / WebP quality (1–100)',minWidth:'Minimum source width (px)',minHeight:'Minimum source height (px)',maxWidth:'Maximum source width (px)',maxHeight:'Maximum source height (px)',maxPixels:'Maximum source pixels'})[k];
 if(uploadChoices[k])return chooseField(k,label,v,uploadChoices[k]);
 return `<label>${esc(label)}<input data-key="${k}" ${['field','prefix'].includes(k)?'type="text"':'type="number" min="1" step="1"'} value="${esc(v)}"></label>`;
}

function compileUpload({t,p,set,fail,result}){
 const image=t==='uploadImage',publicArea=p.privateUpload==='false',mode=p.transform;
 for(const [key,opts] of Object.entries(uploadChoices))if((image||!['transform','alignment','outputFormat'].includes(key))&&!opts.some(([v])=>v===p[key]))fail('Choose a valid '+key+'.');
 const number=(key,max=99999999)=>{
   if(!/^[1-9]\d{0,7}$/.test(p[key])||Number(p[key])>max)fail('Use a whole number between 1 and '+max+' for '+key+'.');
   return Number(p[key]);
 };
 if(!['true','false'].includes(p.privateUpload))fail('Check the private storage setting.');
 const field=p.field.trim(),folder=p.storage.trim().replaceAll('\\','/').replace(/\/{2,}/g,'/').replace(/\/$/,'');
 if(!/^[a-zA-Z_][\w-]*$/.test(field))fail('Enter a single file input name, such as photo.');
 if(!/^[\w-]+(?:\/[\w-]+)*$/.test(folder))fail('Choose a relative upload folder without dots or leading slashes.');
 if(!/^[\w-]{0,64}$/.test(p.prefix))fail('Use letters, digits, underscores or hyphens in the prefix.');
 const allowed=new Map();
 function add(ext,mime){
   if(!/^[a-z0-9]{1,16}$/.test(ext)||/^(?:any|php\d*|phtml|pht|phar|cgi|exe|asp[x]?|jsp|shtml|htaccess|userini)$/.test(ext))fail('Invalid or unsafe file extension.');
   if(!allowed.has(ext))allowed.set(ext,new Set());
   allowed.get(ext).add(mime);
 }
 for(const id of p.formats.split(/\s+/).filter(Boolean)){
   if(!Object.hasOwn(uploadFormats,id)||image&&!uploadImages.includes(id))fail('Check the selected formats.');
   const [,types,extensions=id]=uploadFormats[id];
   for(const ext of extensions.split(' '))for(const mime of types.split(' '))add(ext,mime);
 }
 if(!image)for(const line of p.customTypes.split('\n').map(s=>s.trim().toLowerCase()).filter(Boolean)){
   const [mime,...exts]=line.split(/[\s,]+/);
   if(!/^[a-z0-9.+-]+\/[a-z0-9.+_-]+$/.test(mime)||!exts.length)fail('Enter a MIME type followed by its extensions, e.g. application/epub+zip epub.');
   for(let ext of exts){
     ext=ext.replace(/^\./,'');
     if(publicArea&&!Object.entries(uploadFormats).some(([id,[,m,extensions]])=>(extensions||id).split(' ').includes(ext)&&m.split(' ').includes(mime)))fail('Use private storage for custom file types.');
     add(ext,mime);
   }
 }
 if(!allowed.size)fail('Select at least one accepted format.');
 const formats=[...allowed].map(([ext,mimes])=>quote(ext)+' => ['+[...mimes].map(quote).join(', ')+']').join(', ');
 let rules='',process='',guard='';
 if(image){
   if(number('minWidth')>number('maxWidth')||number('minHeight')>number('maxHeight'))fail('The minimum image dimensions exceed the maximum.');
   rules=`
            'min_width' => ${p.minWidth}, 'min_height' => ${p.minHeight},
            'max_width' => ${p.maxWidth}, 'max_height' => ${p.maxHeight},`;
   guard=`
        if ($item['width'] * $item['height'] > ${number('maxPixels')}) return $fail('The image has too many pixels.');`;
   const format=p.outputFormat,convert=format!=='source',original=mode==='original';
   if(!original||convert){
     const resize=mode==='resize',crop=mode==='crop';
     const dims=original?[]:resize?[number('maxEdge',12000)]:[number('targetWidth',12000),number('targetHeight',12000)];
     if(dims.length===2&&dims[0]*dims[1]>32000000)fail('Choose a smaller output area (maximum 32 megapixels).');
     const upscale=crop&&p.upscale==='true';
     const suffix=crop?', '+quote(p.alignment):'';
     const operation=!convert
       ?`${mode==='contain'?'fit_contain':mode}($source, ${dims.join(', ')}, $output${suffix})`
       :original?'save_as($source, $output)'
       :`make_thumbnail_as($source, $output, ${dims[0]}, ${dims[1]??dims[0]}, ${quote(mode)}, [255, 255, 255]${suffix})`;
     const checkSize=original?'':resize?' || max($info[0], $info[1]) > '+dims[0]:' || $info[0] !== '+dims[0]+' || $info[1] !== '+dims[1];
     const mime=convert?quote(uploadFormats[format][1]):"$item['mime_type']";
     const quality=['png','gif'].includes(format)?'':`set_jpeg_quality(${number('quality',100)})->set_webp_quality(${p.quality})->`;
     process=`
        $image = new \\Core\\Image();
        $image->${quality}allow_upscale(${upscale});
        $output = $stage . '/processed.output.' . ${convert?quote(format):'$ext'};
        $image->${operation};
        $info = @getimagesize($output);
        if (!$info || $info['mime'] !== ${mime}${checkSize}) {
            return $fail('${crop&&!upscale?'Check the source dimensions or enable enlargement.':'Could not process the image. Check GD format support.'}');
        }${convert?`
        $name = pathinfo($name, PATHINFO_FILENAME) . '.${format}';
        $item['mime_type'] = $info['mime'];`:''}
        $item['width'] = $info[0];
        $item['height'] = $info[1];
        $source = $output;`;
   }
 }
 const callback=p.naming==='safe'?'':`
        $request->set_filename_callback(static fn($original, $safe, $extension) =>
            ${quote(p.prefix)} . ${p.naming==='random'?'bin2hex(random_bytes(16))':'$safe'} . '.' . $extension);`;
 const details=set('details',`(static function () {
    $field = ${quote(field)};
    $request = new \\Core\\Request();
    $file = $request->files($field);
    $fail = static fn($message) => ['errors' => [$field => [$message]]];
    if (!$file || ($file['error'] ?? null) === UPLOAD_ERR_NO_FILE) {
        return ${p.requiredUpload==='false'?"['success' => true, 'uploaded' => false]":"$fail('Please choose a file.')"};
    }
    if (!is_string($file['name'] ?? null)) return $fail('Choose one file only.');
    $types = [${formats}];
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (($file['error'] ?? null) === UPLOAD_ERR_OK && !isset($types[$ext])) return $fail('File extension not accepted.');
    $base = rtrim(ROOTPATH, '/\\\\');${publicArea?'':"\n    $base .= '-private';"}
    $folder = $base . '/${folder}/';
    $stage = null;
    try {
        $temp = sys_get_temp_dir() . '/upload-' . bin2hex(random_bytes(16));
        if (!@mkdir($temp, 0700)) return $fail('Temporary storage is unavailable.');
        $stage = $temp;
        $request->set_upload_rule($field, [
            'folder' => $stage, 'max_size' => ${number('maxMB')}, 'prefix' => ${quote(p.prefix)},
            'extensions' => array_keys($types), 'mime_types' => $types[$ext] ?? [],
            'verify_image' => ${image},${rules}
        ]);${callback}
        $item = $request->upload_files_detailed($field)[0] ?? [];
        if (empty($item['success'])) {
            $errors = $request->get_upload_errors();
            return ['errors' => [$field => $errors[$field] ?? [$item['error'] ?? 'Upload failed.']]];
        }
        $source = $item['path'];
        $name = basename($source);${guard}${process}
        if (!is_dir($folder) && !@mkdir($folder, 0755, true) && !is_dir($folder)) return $fail('Cannot create the upload folder.');
        $path = '${folder}/' . $name;
        $absolutePath = $base . '/' . $path;
        $out = @fopen($absolutePath, 'xb');
        if (!$out) return $fail('Filename already exists or folder is not writable.');
        $saved = false;
        try {
            $in = fopen($source, 'rb');
            try {
                $bytes = stream_copy_to_stream($in, $out);
                $saved = $bytes > 0 && $bytes === filesize($source) && fflush($out);
            } finally {
                if ($in) fclose($in);
            }
        } finally {
            fclose($out);
            if (!$saved) @unlink($absolutePath);
        }
        if (!$saved) return $fail('Could not save the file.');
        return [
            'success' => true, 'uploaded' => true, 'path' => $path, 'absolutePath' => $absolutePath, 'filename' => $name,
            'url' => ${publicArea?"rtrim(ROOT, '/') . '/' . $path":"''"},
            'original' => $item['original_name'], 'mime' => $item['mime_type'], 'size' => $bytes,${image?"\n            'width' => $item['width'], 'height' => $item['height'],":''}
        ];
    } catch (\\Throwable $e) {
        return $fail('${image?'Image upload failed. Check GD and storage permissions.':'File upload failed. Check storage permissions.'}');
    } finally {
        if ($stage !== null) {
            foreach (glob($stage . '/*') ?: [] as $tmp) @unlink($tmp);
            @rmdir($stage);
        }
    }
})()`);
 for(const key of specs[t].outputs){
   if(key==='error'){set(key,result.errors+'['+quote(field)+"][0] ?? ''");continue}
   const fallback=['success','uploaded'].includes(key)?'false':key==='errors'?'[]':['size','width','height'].includes(key)?'0':"''";
   set(key,details+'['+quote(key)+'] ?? '+fallback);
 }
 result.condition=result.success;
}

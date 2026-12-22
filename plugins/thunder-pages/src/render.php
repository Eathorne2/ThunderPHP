<?php
namespace ThunderPages;
defined('ROOTPATH') or exit;

// Fetch referenced material once. No PHP, template language or shortcodes are evaluated.
$body = $record['body'];
$settings = $pages->settings()['body'];
$sections = $styles = $fragments = $local = $scripts = [];
$vars = '';
foreach ($settings['colors'] as $key=>$value) $vars .= "--$key:$value;";
$base = file_get_contents(__DIR__.'/../assets/base.css');
$html = '';
$collect = static function (array $design) use (&$collect,&$html,&$scripts,&$fragments,&$local,&$sections,&$styles,$pages) {
    foreach ($design['styles'] as $id) {
        if (!isset($styles[$id])) $styles[$id] = $pages->one("kind='style' AND id=?",[$id])['body']['css'] ?? '';
    }
    foreach ($design['blocks'] as $block) {
        if (isset($block['section'])) {
            $id = $block['section'];
            $sections[$id] ??= $pages->one("kind='section' AND id=?",[$id])['body'] ?? null;
            if ($sections[$id]) $collect($sections[$id]);
            continue;
        }
        $html .= $block['html']."\n";
        $fragments[] = $block['css'];
        if (trim($block['js'])!=='') $scripts[] = $block['js'];
    }
    $local[] = $design['css'];
};
$collect($body);
$css = implode("\n",array_unique(array_filter(array_map('trim',array_merge(
    [":root{{$vars}}",$base,$settings['css']],array_values($styles),$fragments,$local
)))));
$folder = 'uploads/thunder-pages/css/';
$dir = ROOTPATH.'/'.$folder;
$file = hash('sha256',$css).'.css';
if (!is_file($dir.$file) && (is_dir($dir) || @mkdir($dir,0755,true) || is_dir($dir))) {
    $temp = $dir.bin2hex(random_bytes(12)).'.part.css';
    if (@file_put_contents($temp,$css)===strlen($css)) @rename($temp,$dir.$file);
    if (is_file($temp)) @unlink($temp);
}
header('Content-Type: text/html; charset=utf-8');
if ($_SERVER['REQUEST_METHOD']==='HEAD') return;
?>
<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<?php require __DIR__.'/metadata.php'; ?>
<?php if (is_file($dir.$file)): ?>
<link rel="stylesheet" href="<?=esc(base_url($folder.$file))?>">
<?php else: ?>
<style><?=str_ireplace('</style','<\\/style',$css)?></style>
<?php endif ?>
</head><body>
<?=$html?>
<?php foreach ($scripts as $js): ?>
<script>
(function(){
<?=str_ireplace('</script','<\\/script',$js)?>

})();
</script>
<?php endforeach ?>
</body></html>

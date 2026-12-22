<?php
namespace ThunderPages;
defined('ROOTPATH') or exit;

use InvalidArgumentException as Problem;

final class Media
{
    const PATH = 'uploads/thunder-pages/images/';
    const USED = 'uploads/thunder-pages/used/';
    const FILE = '[a-f0-9]{24}\.(?:jpg|png|webp)';

    // Only accept paths produced by the uploader. Never fetch a remote URL.
    public static function original(string $url): string
    {
        $name = basename($url);
        if (!preg_match('~^'.self::FILE.'$~D',$name) || base_url(self::PATH.$name)!==$url)
            throw new Problem('Invalid gallery image.');
        return $name;
    }

    public static function references(string $json): array
    {
        preg_match_all('~'.self::USED.'('.self::FILE.')~',$json,$matches);
        return array_unique($matches[1]);
    }

    public static function retain(string $json, array &$created, ?string $only=null): string
    {
        $gallery = base_url(self::PATH.'file');
        $prefix = preg_quote(substr($gallery,0,-4),'~');
        $pattern = '~(?:'.$prefix.'|(?<![\w./:-])/?'.self::PATH.')('.self::FILE.')(?![\w.-])~';
        $result = preg_replace_callback($pattern, function($m) use (&$created,$only) {
            $name = $m[1];
            if ($only!==null && $only!==$name) return $m[0];
            $dir = ROOTPATH.'/'.self::USED;
            $src = ROOTPATH.'/'.self::PATH.$name;
            if (!is_file($dir.$name)) {
                if (!is_file($src) || is_link($src)) throw new Problem('Gallery image missing. Replace it before saving.');
                if (!is_dir($dir) && !@mkdir($dir,0755,true) && !is_dir($dir)) throw new Problem('Make uploads/thunder-pages writable.');
                $tmp = $dir.bin2hex(random_bytes(12)).'.part';
                if (!@copy($src,$tmp) || filesize($tmp)!==filesize($src) || !@rename($tmp,$dir.$name)) {
                    @unlink($tmp);
                    throw new Problem('Could not preserve an image. Check storage permissions.');
                }
                $created[] = $name;
            }
            return base_url(self::USED.$name);
        },$json);
        if ($only===null) foreach (self::references($result) as $name) {
            if (!is_file(ROOTPATH.'/'.self::USED.$name)) throw new Problem('A saved image is missing. Reinsert it before saving.');
        }
        return $result;
    }

    public static function discard(array $names): void
    {
        foreach ($names as $name) {
            $path = ROOTPATH.'/'.self::USED.$name;
            if (is_file($path) && !@unlink($path)) error_log('Thunder Pages failed to clean up '.$name);
        }
    }

    public static function images(): array
    {
        $files = glob(ROOTPATH.'/'.self::PATH.'*.*') ?: [];
        $result = [];
        foreach ($files as $file) {
            if (!preg_match('/^[0-9a-f]{24}\.(png|jpg|webp)$/D',basename($file))) continue;
            $size = getimagesize($file);
            if ($size) $result[] = ['url'=>base_url(self::PATH.basename($file)), 'width'=>$size[0], 'height'=>$size[1], 'time'=>filemtime($file)];
        }
        usort($result, fn($a,$b)=>$b['time']<=>$a['time']);
        return $result;
    }

    public static function upload(array $file, int $limit): string
    {
        if (!extension_loaded('gd')) throw new Problem('Image upload requires PHP GD.');
        $tmp = $file['tmp_name'] ?? '';
        if (($file['error'] ?? 1)!==UPLOAD_ERR_OK || !is_uploaded_file($tmp) || filesize($tmp)>8388608)
            throw new Problem('Choose a file up to 8 MB within your server upload limit.');
        $size = @getimagesize($tmp);
        if (!$size || !in_array($size[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG,IMAGETYPE_WEBP],true) || $size[0]*$size[1]>16000000)
            throw new Problem('Choose a JPEG, PNG or WebP up to 16 megapixels.');
        [$w,$h,$format] = $size;
        $source = @imagecreatefromstring(file_get_contents($tmp));
        if (!$source) throw new Problem('The server could not decode this image.');
        $ratio = min(1,$limit/max($w,$h));
        $width = max(1,(int)round($w*$ratio));
        $height = max(1,(int)round($h*$ratio));
        $target = imagecreatetruecolor($width,$height);
        imagealphablending($target,false);
        imagesavealpha($target,true);
        imagecopyresampled($target,$source,0,0,0,0,$width,$height,$w,$h);
        $ext = $format===IMAGETYPE_JPEG ? 'jpg' : ($format===IMAGETYPE_WEBP && function_exists('imagewebp') ? 'webp' : 'png');
        $dir = ROOTPATH.'/'.self::PATH;
        if (!is_dir($dir) && !@mkdir($dir,0755,true) && !is_dir($dir)) throw new Problem('Make uploads/thunder-pages writable.');
        $name = bin2hex(random_bytes(12)).'.'.$ext;
        $ok = match($ext) {
            'jpg'=>@imagejpeg($target,$dir.$name,88),
            'webp'=>@imagewebp($target,$dir.$name,87),
            default=>@imagepng($target,$dir.$name,6),
        };
        if (!$ok || !is_file($dir.$name) || !filesize($dir.$name)) throw new Problem('Image write failed. Check upload directory permissions.');
        return base_url(self::PATH.$name);
    }
}

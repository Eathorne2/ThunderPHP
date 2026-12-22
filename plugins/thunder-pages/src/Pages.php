<?php
namespace ThunderPages;
defined('ROOTPATH') or exit;

use InvalidArgumentException as Problem;
use PDO;

final class Pages
{
    private PDO $db;
    const COLORS = ['ink'=>'#182c28','paper'=>'#faf9f4','accent'=>'#d6f36c','brand'=>'#21564b',
        'muted'=>'#61736b','surface'=>'#e9eee5','white'=>'#ffffff','warm'=>'#f89866'];

    public function __construct()
    {
        $this->db = (new \Core\Database())->getConnection();
        $this->db->exec('SET NAMES utf8mb4');
    }

    public static function validSlug(string $s): bool
    {
        return strlen($s)<=120 && preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D',$s) === 1;
    }

    public static function occupied(): array
    {
        $names = ['404','app','plugins','assets','uploads','thunder'];
        // Compatible with installations that have the alias patch but no discovery helper.
        $bases = function_exists('route_base_urls') ? route_base_urls() : array_merge([], ...array_values(APP('route_bases') ?? []));
        foreach ($bases as $value) $names[] = $value;
        foreach (APP('available_plugins') ?? [] as $plugin) {
            foreach ($plugin->routes->on ?? [] as $name) {
                if ($name !== 'all' && !str_starts_with($name,'@')) $names[] = $name;
            }
        }
        foreach (APP('route_names') ?? [] as $owners) {
            foreach ($owners as $paths) foreach (array_keys($paths) as $path) {
                // ThunderPHP treats an explicit root route as a claim on /home too.
                $pattern = trim((string)$path,'/');
                $names[] = $pattern === '' ? 'home' : explode('/',$pattern)[0];
            }
        }
        return array_values(array_unique(array_map('strtolower',$names)));
    }

    public static function reserved(string $slug): bool
    {
        return in_array($slug, self::occupied(), true) || file_exists(ROOTPATH.'/'.$slug);
    }

    public function one(string $where, array $args=[]): ?array
    {
        $stmt = $this->db->prepare("SELECT * FROM thunder_pages WHERE $where LIMIT 1");
        $stmt->execute($args);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $row ? self::decode($row) : null;
    }

    private static function decode(array $r): array
    {
        $r['id'] = (int)$r['id'];
        $r['revision'] = (int)$r['revision'];
        $r['published'] = (bool)$r['published'];
        if (isset($r['body'])) $r['body'] = json_decode($r['body'], true, 512, JSON_THROW_ON_ERROR);
        if ($r['kind']==='settings') $r['body'] += ['colors'=>self::COLORS, 'limit'=>1000,'css'=>''];
        return $r;
    }

    public function library(): array
    {
        $sql = "SELECT id,kind,title,slug,published,revision,updated_at,
            CASE WHEN kind='page' THEN NULL ELSE body END AS body
            FROM thunder_pages ORDER BY updated_at DESC,id DESC";
        $records = array_map([self::class,'decode'],$this->db->query($sql)->fetchAll(PDO::FETCH_ASSOC));
        return ['records'=>$records,'reserved'=>self::occupied()];
    }

    public function settings(): array
    {
        return $this->one("kind='settings'") ?? throw new Problem('Run php thunder migrate thunder-pages first.');
    }

    private static function code($value): string
    {
        if (!is_string($value)) throw new Problem('Code fields must be text.');
        return str_replace("\r\n","\n",$value);
    }

    private function clean(string $kind, array $body): array
    {
        $css = self::code($body['css'] ?? '');
        if ($kind === 'style') return compact('css');
        if ($kind === 'settings') {
            $limit = (int)($body['limit'] ?? 0);
            $colors = $body['colors'] ?? null;
            if ($limit < 100 || $limit > 4096) throw new Problem('Choose a maximum dimension between 100 and 4096 pixels.');
            if (!is_array($colors) || count($colors)>48 || array_diff_key(self::COLORS,$colors)) throw new Problem('Keep all built-in palette keys and at most 48 colors.');
            foreach ($colors as $key=>$hex) {
                if (!preg_match('/^[a-z][a-z0-9-]{0,39}$/D',$key) || !is_string($hex) || !preg_match('/^#[0-9a-f]{6}$/iD',$hex))
                    throw new Problem('Use lowercase color names and six-digit hex values.');
            }
            return compact('colors','limit','css');
        }
        $blocks = $styles = [];
        $list = $body['blocks'] ?? null;
        if (!is_array($list) || count($list)>100 || !is_array($body['styles'] ?? [])) throw new Problem('Invalid design or more than 100 blocks.');
        foreach ($list as $item) {
            if (!is_array($item)) throw new Problem('Invalid block.');
            if (isset($item['section'])) {
                $id = (int)$item['section'];
                if ($kind !== 'page' || !$this->one("id=? AND kind='section'",[$id])) throw new Problem('This section is unavailable. Reopen the designer.');
                $blocks[] = ['section'=>$id];
                continue;
            }
            $block = [];
            foreach (['name','html','css','js'] as $field) $block[$field] = self::code($item[$field] ?? '');
            $blocks[] = $block;
        }
        foreach (array_unique($body['styles'] ?? []) as $id) {
            if (!$this->one("id=? AND kind='style'",[(int)$id])) throw new Problem('A selected stylesheet no longer exists.');
            $styles[] = (int)$id;
        }
        $design = compact('blocks','styles','css');
        if ($kind==='page' && isset($body['seo'])) {
            $input = $body['seo'];
            if (!is_array($input)) throw new Problem('Invalid SEO fields.');
            $seo = ['noindex'=>($input['noindex'] ?? false)===true];
            foreach (['title','description','canonical','image','alt'] as $key) {
                $value = trim(self::code($input[$key] ?? ''));
                if (strlen($value)>4096) throw new Problem('SEO field too long: '.$key);
                if ($value!=='' && in_array($key,['canonical','image'],true)) {
                    if (!filter_var($value,FILTER_VALIDATE_URL) || !preg_match('~^https?://~i',$value)
                        || str_contains($value,'#') || parse_url($value,PHP_URL_USER)!==null)
                        throw new Problem('Choose a full HTTP or HTTPS URL without a fragment or credentials for '.$key.'.');
                }
                $seo[$key] = $value;
            }
            $design['seo'] = $seo;
        }
        return $design;
    }

    private function lockEdits(): void
    {
        $this->db->beginTransaction();
        $this->db->query("SELECT id FROM thunder_pages WHERE kind='settings' FOR UPDATE")->fetch();
    }

    public function removeImage(string $url): array
    {
        $name = Media::original($url);
        $created = [];
        try {
            $this->lockEdits();
            // Upgrade saved v1.0 references before removing the gallery file.
            $rows = $this->db->prepare("SELECT id,body FROM thunder_pages WHERE body LIKE ?");
            $rows->execute(['%'.$name.'%']);
            $write = $this->db->prepare('UPDATE thunder_pages SET body=?,revision=revision+1 WHERE id=?');
            foreach ($rows->fetchAll(\PDO::FETCH_ASSOC) as $row) {
                $body = Media::retain($row['body'],$created,$name);
                if ($body!==$row['body']) $write->execute([$body,$row['id']]);
            }
            $this->db->commit();
        } catch (\Throwable $e) {
            if ($this->db->inTransaction()) {
                Media::discard($created);
                $this->db->rollBack();
            }
            throw $e;
        }
        $path = ROOTPATH.'/'.Media::PATH.$name;
        // Avoid unlinking while a concurrent save is copying this original.
        try {
            $this->lockEdits();
            if (is_file($path) && !@unlink($path)) throw new Problem('Could not delete the gallery file.');
            $this->db->commit();
        } catch (\Throwable $e) {
            if ($this->db->inTransaction()) $this->db->rollBack();
            throw $e;
        }
        return $this->library()+['images'=>Media::images()];
    }

    // Recheck after commit under the same lock used by saves and duplicates.
    private function collect(array $candidates): void
    {
        if (!$candidates) return;
        try {
            $this->lockEdits();
            $check = $this->db->prepare("SELECT 1 FROM thunder_pages WHERE body LIKE ? LIMIT 1");
            foreach ($candidates as $name) {
                $check->execute(['%'.Media::USED.$name.'%']);
                if (!$check->fetchColumn()) Media::discard([$name]);
            }
            $this->db->commit();
        } catch (\Throwable $e) {
            if ($this->db->inTransaction()) $this->db->rollBack();
            error_log('Thunder Pages image cleanup: '.$e->getMessage());
        }
    }

    public function change(array $data, bool $delete): array
    {
        $created = [];
        $json = '';
        try {
            $this->lockEdits();
            $id = (int)($data['id'] ?? 0);
            $old = $id ? $this->one('id=?',[$id]) : null;
            if ($id && (!$old || $old['revision'] !== (int)($data['revision'] ?? 0)))
                throw new Problem('This record changed in another tab. Reload before continuing.');
            if ($delete) {
                if (!$old || $old['kind']==='settings') throw new Problem('Cannot delete this entry.');
                if ($old['kind']!=='page') {
                    foreach ($this->db->query("SELECT title,body FROM thunder_pages WHERE kind IN ('page','section')") as $row) {
                        $b = json_decode($row['body'],true);
                        $refs = $old['kind']==='section' ? array_column($b['blocks'],'section') : $b['styles'];
                        if (in_array($id,$refs,true)) throw new Problem('Still used by “'.$row['title'].'”. Remove the reference first.');
                    }
                }
                $this->db->prepare('DELETE FROM thunder_pages WHERE id=?')->execute([$id]);
            } else {
                $kind = $old['kind'] ?? ($data['kind'] ?? '');
                if (!$old && !in_array($kind,['page','section','style'],true)) throw new Problem('Invalid content type.');
                $title = trim(self::code($data['title'] ?? ''));
                if ($title==='' || strlen($title)>180) throw new Problem('Enter a title up to 180 bytes.');
                $slug = $old['slug'] ?? null;
                $live = $kind==='page' && ($data['published'] ?? false) === true;
                if ($kind==='page') {
                    $slug = strtolower(trim(self::code($data['slug'] ?? '')));
                    if (!self::validSlug($slug)) throw new Problem('Use lowercase letters, numbers and single hyphens in the slug.');
                    if (self::reserved($slug) && ($live || $slug!==($old['slug']??''))) throw new Problem('This path is reserved. Choose another slug.');
                    if ($this->one('slug=? AND id<>?',[$slug,$id])) throw new Problem('Another page already uses this URL.');
                }
                $body = $this->clean($kind,$data['body'] ?? []);
                if ($live && !$body['blocks']) throw new Problem('Add a block before publishing.');
                $json = json_encode($body,JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE);
                $json = Media::retain($json,$created);
                if (strlen($json)>1500000) throw new Problem('Design exceeds 1.5 MB. Use the image library for pictures.');
                $args = [$kind,$title,$slug,(int)$live,$json];
                if ($old) {
                    $this->db->prepare('UPDATE thunder_pages SET kind=?,title=?,slug=?,published=?,body=?,revision=revision+1,updated_at=NOW() WHERE id=?')->execute([...$args,$id]);
                } else {
                    $this->db->prepare('INSERT INTO thunder_pages(kind,title,slug,published,body) VALUES(?,?,?,?,?)')->execute($args);
                    $id = (int)$this->db->lastInsertId();
                }
            }
            $result = $this->library();
            if (!$delete) $result['record'] = $this->one('id=?',[$id]);
            $this->db->commit();
            $before = json_encode($old['body'] ?? [],JSON_UNESCAPED_SLASHES);
            $this->collect(array_diff(Media::references($before),Media::references($json)));
            return $result;
        } catch (\Throwable $error) {
            if ($this->db->inTransaction()) {
                Media::discard($created);
                $this->db->rollBack();
            }
            throw $error;
        }
    }
}

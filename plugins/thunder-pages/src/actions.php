<?php
namespace ThunderPages;
defined('ROOTPATH') or exit;
require_once __DIR__.'/Media.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
if (!csrf_verify($_POST,'tp_studio')) {
    http_response_code(403);
    exit('{"error":"Session or token expired. Reload before saving. Check PHP post_max_size for large uploads."}');
}
$token = csrf('tp_studio',2,false);
try {
    $store = new Pages();
    $input = json_decode($_POST['payload'] ?? '{}',true,512,JSON_THROW_ON_ERROR);
    $op = $_POST['op'] ?? '';
    switch ($op) {
        case 'list': $result = $store->library(); break;
        case 'read':
            $result = ['record'=>$store->one('id=?',[(int)$input['id']]) ?? throw new \InvalidArgumentException('Record not found.')];
            break;
        case 'save':
        case 'delete': $result = $store->change($input,$op==='delete'); break;
        case 'removeImage': $result = $store->removeImage((string)($input['url'] ?? '')); break;
        case 'images': $result = ['images'=>Media::images()]; break;
        case 'upload':
            $url = Media::upload($_FILES['image'] ?? [],$store->settings()['body']['limit']);
            $result = ['url'=>$url,'images'=>Media::images()];
            break;
        default: throw new \InvalidArgumentException('Unknown action.');
    }
} catch (\InvalidArgumentException|\JsonException $e) {
    http_response_code(422);
    $result = ['error'=>$e->getMessage()];
} catch (\Throwable $e) {
    error_log('Thunder Pages: '.$e->getMessage());
    http_response_code(500);
    $result = ['error'=>$e->getCode()==='42S02' ? 'Run php thunder migrate thunder-pages to create the table.' : 'Unable to complete this action. Check the server log.'];
}
echo json_encode(['token'=>$token]+$result,JSON_INVALID_UTF8_SUBSTITUTE);
exit;

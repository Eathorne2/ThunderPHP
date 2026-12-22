<?php
namespace {NAMESPACE};

defined('ROOTPATH') or die('Direct script access denied');
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?=esc(plugin_title())?></title>
    <link rel="stylesheet" href="<?=esc(current_look_http('assets/css/style.css'))?>">
</head>
<body class="{PLUGIN_ID}-page">
    <main class="thunder-starter">
        <h1><a href="<?=esc(route_url('{PLUGIN_ID}.index'))?>"><?=esc((string)get_val('title', plugin_title()))?></a></h1>
        <p><?=esc((string)get_val('message', 'Your plugin is ready.'))?></p>
        <p>Edit <code>controllers/frontend/index.php</code> and <code>looks/main/frontend/home.php</code> to start building.</p>
    </main>
    <script src="<?=esc(current_look_http('assets/js/plugin.js'))?>" defer></script>
</body>
</html>

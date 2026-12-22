<?php
namespace ThunderPages;
defined('ROOTPATH') or exit;
?>
<div id="thunder-pages" data-api="<?=esc(route_url('pages.action'))?>"
     data-base="<?=esc(file_get_contents(plugin_path('assets/base.css')))?>" data-root="<?=esc(base_url())?>" data-token="<?=esc(csrf('tp_studio', 2, false))?>"
     data-assets="<?=esc(plugin_http_path('assets/'))?>">Loading Thunder Pages…</div>
<script src="<?=esc(plugin_http_path('assets/blocks.js'))?>?v=1.2.1"></script>
<script src="<?=esc(plugin_http_path('assets/studio.js'))?>?v=1.2.1"></script>

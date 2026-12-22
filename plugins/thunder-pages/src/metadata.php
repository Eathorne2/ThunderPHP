<?php
namespace ThunderPages;
defined('ROOTPATH') or exit;

$seo = $record['body']['seo'] ?? [];
$title = ($seo['title'] ?? '') !== '' ? $seo['title'] : $record['title'];
$url = ($seo['canonical'] ?? '') ?: base_url($record['slug'] === 'home' ? '' : $record['slug']);
$description = $seo['description'] ?? '';
$image = $seo['image'] ?? '';
?>
<title><?=esc($title)?></title>
<link rel="canonical" href="<?=esc($url)?>">
<?php if (!empty($seo['noindex'])): ?>
<meta name="robots" content="noindex, follow">
<?php endif ?>
<meta property="og:type" content="website">
<meta property="og:url" content="<?=esc($url)?>">
<meta property="og:title" content="<?=esc($title)?>">
<meta name="twitter:card" content="<?=$image ? 'summary_large_image' : 'summary'?>">
<meta name="twitter:title" content="<?=esc($title)?>">
<?php if ($description !== ''): ?>
<meta name="description" content="<?=esc($description)?>">
<meta property="og:description" content="<?=esc($description)?>">
<meta name="twitter:description" content="<?=esc($description)?>">
<?php endif ?>
<?php if ($image): ?>
<meta property="og:image" content="<?=esc($image)?>">
<meta name="twitter:image" content="<?=esc($image)?>">
<?php if (($seo['alt'] ?? '') !== ''): ?>
<meta property="og:image:alt" content="<?=esc($seo['alt'])?>">
<meta name="twitter:image:alt" content="<?=esc($seo['alt'])?>">
<?php endif ?>
<?php endif ?>

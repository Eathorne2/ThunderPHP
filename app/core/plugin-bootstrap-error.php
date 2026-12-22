<?php
defined('ROOTPATH') or die('Direct script access denied');

$esc = static fn($value): string => htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$configIssues = $diagnostics['config'] ?? [];
$dependencyIssues = $diagnostics['dependencies'] ?? [];
$title = !$showDetails ? 'Service temporarily unavailable'
    : ($configIssues ? 'Invalid plugin configuration' : 'Required plugins unavailable');
$description = !$showDetails ? 'This page cannot be loaded at the moment. Please contact the site administrator or try again later.'
    : ($configIssues ? 'ThunderPHP found configuration problems that must be corrected before this request can run.'
        : 'One or more plugins needed for this request are not ready. No plugin code was executed.');
$reasonLabels = [
    'missing'=>'Not installed', 'inactive'=>'Inactive', 'outdated'=>'Version too old',
    'outside_range'=>'Version too new',
    'incompatible'=>'Incompatible with the framework', 'invalid_config'=>'Invalid configuration',
    'duplicate_id'=>'Duplicate plugin ID', 'blocked'=>'Unresolved required dependencies',
];
$reasonHelp = [
    'missing'=>'Install the plugin with this ID.', 'inactive'=>'Activate the plugin in config.json.',
    'outdated'=>'Update the dependency to a release within the requested range.',
    'outside_range'=>'Install a compatible release or update the requesting plugin to support this version.',
    'incompatible'=>'Install a release compatible with this ThunderPHP version.',
    'invalid_config'=>'Correct the dependency’s configuration or missing entry file.',
    'duplicate_id'=>'Remove the duplicate or correct the conflicting IDs.',
    'blocked'=>'Resolve the required dependencies listed for this plugin.',
];
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title><?= $esc($title) ?> | ThunderPHP</title>
<style>
:root { color-scheme: dark; font-family: system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; background: #0e1625; color: #eef3fa; }
* { box-sizing: border-box; }
body { margin:0; min-height:100vh; background:radial-gradient(ellipse at 12% 0%,#253955 0,transparent 55%),linear-gradient(145deg,#0c1321,#182334); }
main { max-width: 1000px; padding: 56px 24px 48px; margin:auto; }
header { display:flex; align-items:center; gap:12px; margin-bottom:36px; }
.brand { font-size:16px; font-weight:750; letter-spacing:.02em; }
.brand-icon { width:36px;height:36px;border-radius:10px; display:grid;place-items:center;background:#294763;color:#8ad5fd;font-size:22px;font-weight:800; }
.status { margin-left:auto; font: 600 12px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace; color:#a7bad2; border:1px solid #43516a; padding:5px 10px;border-radius:6px; }
.hero { display:flex; gap:20px; align-items:flex-start; padding:30px; border:1px solid #394660; border-radius:16px; background:#192538; box-shadow:0 12px 30px #060b1550; }
.warning { flex:0 0 48px;height:48px;border-radius:12px; display:grid;place-items:center; background:#4f3431;color:#ffc095;font-size:29px;font-weight:700; }
h1 { margin:0 0 8px; font-size:clamp(25px,4.5vw,36px); line-height:1.18; letter-spacing:-.035em; }
p { margin:0; color:#b8c7da; line-height:1.65; }
section { margin-top:30px; }
h2 { font-size:17px; margin:0 0 12px; font-weight:650; }
.panel { background:#172233;border:1px solid #36455b;border-radius:12px;overflow:hidden; }
.item { padding:19px 22px; }
.item + .item { border-top:1px solid #334159; }
.item-title { display:flex; flex-wrap:wrap; align-items:center; gap:7px 12px; margin:0 0 7px; font-size:16px;font-weight:650; overflow-wrap:anywhere; }
.reason { background:#513a34;color:#ffd2ab; font-size:12px;font-weight:600;padding:4px 8px;border-radius:5px; }
.muted { color:#a7bad2;font-size:14px; }
code { color:#bce6ff;font: 13px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;overflow-wrap:anywhere; }
ul { margin:12px 0 0; padding-left:20px;color:#dce5f1;line-height:1.6;overflow-wrap:anywhere; }
li+li { margin-top:5px; }
dl { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:15px 0; }
dt { font-size:12px;color:#a7bad2;margin-bottom:5px; }
dd { margin:0; font-size:14px;overflow-wrap:anywhere; }
.tip { margin-top:5px;font-size:14px; }
footer { border-top:1px solid #344258;margin-top:34px;padding-top:18px; color:#a7bad2; font-size:13px;line-height:1.6; }
@media(max-width:580px) { main{padding:25px 14px;} header{margin-bottom:22px;} .hero{padding:20px;gap:12px;} .warning{flex-basis:38px;height:38px;font-size:22px;} .item{padding:16px;} dl{grid-template-columns:1fr 1fr;} }
</style>
</head>
<body>
<main>
    <header>
        <div class="brand-icon" aria-hidden="true">ϟ</div>
        <div class="brand">ThunderPHP</div>
        <div class="status">HTTP <?= $esc($httpStatus) ?></div>
    </header>
    <div class="hero">
        <div class="warning" aria-hidden="true">!</div>
        <div>
            <h1><?= $esc($title) ?></h1>
            <p><?= $esc($description) ?></p>
        </div>
    </div>
    <?php if ($showDetails): ?>
        <?php if ($configIssues): ?>
        <section aria-labelledby="configuration">
            <h2 id="configuration">Configuration problems (<?= count($configIssues) ?>)</h2>
            <div class="panel">
                <?php foreach ($configIssues as $issue): ?>
                    <article class="item">
                        <h3 class="item-title"><?= $esc($issue['name']) ?></h3>
                        <code><?= $esc($issue['file']) ?></code>
                        <ul>
                            <?php foreach ($issue['errors'] as $error): ?><li><?= $esc($error) ?></li><?php endforeach; ?>
                        </ul>
                    </article>
                <?php endforeach; ?>
            </div>
        </section>
        <?php endif; ?>
        <?php if ($dependencyIssues): ?>
        <section aria-labelledby="dependencies">
            <h2 id="dependencies">Required dependency problems (<?= count($dependencyIssues) ?>)</h2>
            <div class="panel">
                <?php foreach ($dependencyIssues as $issue): ?>
                    <article class="item">
                        <h3 class="item-title"><?= $esc($issue->name) ?> <span class="reason"><?= $esc($reasonLabels[$issue->reason] ?? 'Unavailable') ?></span></h3>
                        <code><?= $esc($issue->id) ?></code>
                        <dl>
                            <div><dt>Version requirement</dt><dd><?= $esc($issue->version) ?></dd></div>
                            <div><dt>Installed version</dt><dd><?= $esc($issue->installed_version ?? 'Not available') ?></dd></div>
                            <div><dt>Required by</dt><dd><?= $esc($issue->requester_name) ?><br><code><?= $esc($issue->requester_id) ?></code></dd></div>
                        </dl>
                        <p class="tip"><?= $esc($reasonHelp[$issue->reason] ?? 'Check the dependency configuration.') ?></p>
                    </article>
                <?php endforeach; ?>
            </div>
        </section>
        <?php endif; ?>
        <footer>Correct the issues above and reload the original URL. Detailed diagnostics are visible because DEBUG is enabled.</footer>
    <?php endif; ?>
</main>
</body>
</html>

<?php

namespace Core;

/** @internal Request-local dependency resolution; never executes plugin code. */
final class PluginDependencies
{
    public static function isVersion(mixed $value): bool
    {
        return is_string($value) && preg_match('/^\d+(?:\.\d+)*$/D', $value) === 1;
    }

    public static function isConstraint(mixed $value): bool
    {
        return self::isVersion($value) || (is_string($value)
            && preg_match('/^\^\d+(?:\.\d+){0,2}$/D', $value) === 1);
    }

    public static function matches(string $actual, string $constraint): bool
    {
        if (!self::isVersion($actual) || !self::isConstraint($constraint)) return false;
        if ($constraint[0] !== '^') return self::atLeast($actual, $constraint);

        $minimum = substr($constraint, 1);
        if (!self::atLeast($actual, $minimum)) return false;

        // Lock the prefix through the first non-zero component. If every
        // supplied component is zero, lock all supplied components.
        $parts = explode('.', $actual);
        foreach (explode('.', $minimum) as $i => $component) {
            $expected = ltrim($component, '0');
            if (ltrim($parts[$i] ?? '0', '0') !== $expected) return false;
            if ($expected !== '') break;
        }
        return true;
    }

    public static function atLeast(string $actual, string $minimum): bool
    {
        $a = explode('.', $actual);
        $b = explode('.', $minimum);
        for ($i = 0, $n = max(count($a), count($b)); $i < $n; $i++) {
            // Compare arbitrary-length numeric components without integer overflow.
            $left = ltrim($a[$i] ?? '0', '0');
            $right = ltrim($b[$i] ?? '0', '0');
            $cmp = strlen($left) <=> strlen($right);
            if ($cmp === 0) $cmp = strcmp($left, $right);
            if ($cmp !== 0) return $cmp > 0;
        }
        return true;
    }

    /**
     * Resolve version requirements across all discovered active,
     * compatible plugins, independently of their request routes.
     */
    public static function resolve(array $plugins, array $unavailable = []): array
    {
        $candidates = $duplicates = [];
        foreach ($plugins as $plugin) {
            $id = $plugin->id;
            if (isset($candidates[$id])) $duplicates[$id] = true;
            $candidates[$id] = $plugin;
        }
        foreach ($duplicates as $id => $_) {
            unset($candidates[$id]);
            $unavailable[$id] = ['reason' => 'duplicate_id'];
        }

        $eligible = $candidates;
        do {
            $changed = false;
            foreach ($eligible as $id => $plugin) {
                if (self::requirements($plugin, $eligible, $candidates, $unavailable)) {
                    unset($eligible[$id]);
                    $changed = true;
                }
            }
        } while ($changed);

        $issues = [];
        foreach ($candidates as $id => $plugin) {
            if (!isset($eligible[$id])) {
                $issues[$id] = self::requirements($plugin, $eligible, $candidates, $unavailable);
            }
        }
        return ['eligible' => $eligible, 'issues' => $issues];
    }

    private static function requirements(object $plugin, array $eligible, array $candidates, array $unavailable): array
    {
        $issues = [];
        foreach ((array)($plugin->dependencies ?? []) as $id => $dep) {
            if (($dep->required ?? true) === false) continue;
            $constraint = $dep->version;
            $installed = $candidates[$id]->version ?? $unavailable[$id]['version'] ?? null;
            if (isset($candidates[$id]) && !self::matches($candidates[$id]->version, $constraint)) {
                $reason = self::atLeast($installed, ltrim($constraint, '^')) ? 'outside_range' : 'outdated';
            } elseif (isset($eligible[$id])) {
                continue;
            } elseif (isset($candidates[$id])) {
                $reason = 'blocked';
            } else {
                $reason = $unavailable[$id]['reason'] ?? 'missing';
            }
            $issues[] = (object)[
                'id' => (string)$id,
                'name' => $dep->name,
                'version' => $constraint,
                'installed_version' => $installed,
                'required' => true,
                'reason' => $reason,
                'requester_id' => $plugin->id,
                'requester_name' => $plugin->name,
            ];
        }
        return $issues;
    }

    /** Include transitive root causes and preserve every requesting plugin. */
    public static function forRequest(array $issues, array $requesters): array
    {
        $seen = [];
        $result = [];
        $queue = array_values($requesters);
        for ($i = 0; $i < count($queue); $i++) {
            $id = $queue[$i];
            if (isset($seen[$id])) continue;
            $seen[$id] = true;
            foreach ($issues[$id] ?? [] as $issue) {
                $result[] = $issue;
                if ($issue->reason === 'blocked') $queue[] = $issue->id;
            }
        }
        return $result;
    }

    /** Preserve the existing missing_plugins() dependency-ID keys. */
    public static function group(array $issues): array
    {
        $result = [];
        foreach ($issues as $issue) {
            if (!isset($result[$issue->id])) {
                $result[$issue->id] = clone $issue;
                $result[$issue->id]->requests = [];
            }
            $result[$issue->id]->requests[] = $issue;
        }
        return $result;
    }
}

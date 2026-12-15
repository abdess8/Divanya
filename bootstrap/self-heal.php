<?php

/*
 * Hébergement sans accès SSH (Hostinger : synchronisation Git automatique).
 * Le script scripts/hostinger-deploy.sh n'est pas lancé après chaque synchro :
 * les caches de routes / config restent ceux d'une ancienne version et les
 * nouvelles routes répondent 404. Si un fichier de routes/ ou config/ est plus
 * récent que le cache, le cache est supprimé et Laravel relit les fichiers.
 */
(static function (string $base): void {
    $caches = glob($base.'/bootstrap/cache/{config,routes-v7}.php', GLOB_BRACE) ?: [];
    if ($caches === []) {
        return;
    }
    $newest = 0;
    foreach (array_merge(glob($base.'/routes/*.php') ?: [], glob($base.'/config/*.php') ?: []) as $file) {
        $newest = max($newest, (int) @filemtime($file));
    }
    foreach ($caches as $cache) {
        if ((int) @filemtime($cache) < $newest) {
            @unlink($cache);
        }
    }
})(dirname(__DIR__));

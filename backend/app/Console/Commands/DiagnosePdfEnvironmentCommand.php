<?php

namespace App\Console\Commands;

use App\Models\Quotation;
use App\Services\QuotationPdfService;
use Illuminate\Console\Command;
use Symfony\Component\Process\Process;

/**
 * Diagnose Browsershot / Node / Chromium readiness on Hostinger (or any host).
 * Does not change PDF design — only reports what blocks generation.
 */
class DiagnosePdfEnvironmentCommand extends Command
{
    protected $signature = 'pdf:diagnose
                            {--try : Attempt a real PDF generation with the first quotation}
                            {--write-env : Print suggested .env lines for detected binaries}';

    protected $description = 'Diagnose Node/Puppeteer/Chromium/proc_open setup for Browsershot PDF generation';

    public function handle(QuotationPdfService $pdf): int
    {
        $this->info('DIVANYA PDF environment diagnosis');
        $this->line(str_repeat('-', 60));

        $ok = true;

        $ok = $this->checkPhpFunctions() && $ok;
        $ok = $this->checkMemory() && $ok;
        $ok = $this->checkNodeNpm() && $ok;
        $ok = $this->checkPuppeteer() && $ok;
        $ok = $this->checkChrome() && $ok;
        $ok = $this->checkWorkingDirectory() && $ok;
        $this->printEnvHints();

        if ($this->option('try')) {
            $ok = $this->tryGenerate($pdf) && $ok;
        }

        $this->newLine();
        if ($ok) {
            $this->info('Diagnosis finished: environment looks usable for Browsershot.');

            return self::SUCCESS;
        }

        $this->error('Diagnosis finished: one or more blockers were found (see above).');
        $this->warn('On Hostinger shared hosting, Chromium + proc_open are often unavailable — a VPS/Cloud plan with SSH is required.');

        return self::FAILURE;
    }

    private function checkPhpFunctions(): bool
    {
        $this->newLine();
        $this->comment('PHP process functions');

        $disabled = array_filter(array_map('trim', explode(',', (string) ini_get('disable_functions'))));
        $needed = ['proc_open', 'proc_close', 'exec', 'shell_exec', 'passthru'];
        $ok = true;

        foreach ($needed as $fn) {
            $blocked = in_array($fn, $disabled, true) || ! function_exists($fn);
            if ($blocked) {
                $this->error("  ✗ {$fn} is disabled or missing — Browsershot cannot launch Node/Chrome.");
                $ok = false;
            } else {
                $this->line("  ✓ {$fn} available");
            }
        }

        if (! $ok) {
            $this->warn('  Fix: Hostinger hPanel → Advanced → PHP Configuration → remove proc_open/exec from disable_functions');
            $this->warn('  Or use a VPS and edit php.ini. Shared hosting often forbids this permanently.');
        }

        return $ok;
    }

    private function checkMemory(): bool
    {
        $this->newLine();
        $this->comment('Memory / limits');

        $memory = ini_get('memory_limit');
        $maxExec = ini_get('max_execution_time');
        $this->line("  memory_limit={$memory}");
        $this->line("  max_execution_time={$maxExec}");

        $bytes = $this->memoryToBytes((string) $memory);
        if ($bytes > 0 && $bytes < 256 * 1024 * 1024) {
            $this->warn('  ! memory_limit < 256M — Chromium may be killed. Raise to 512M in hPanel if possible.');
        }

        return true;
    }

    private function checkNodeNpm(): bool
    {
        $this->newLine();
        $this->comment('Node.js / npm');

        $node = $this->firstExisting([
            env('NODE_BINARY'),
            trim((string) $this->which('node')),
            '/usr/bin/node',
            '/usr/local/bin/node',
            base_path('node/bin/node'),
            getenv('HOME') ? rtrim((string) getenv('HOME'), '/').'/.nvm/versions/node' : null,
        ]);

        // Resolve nvm node if HOME/.nvm exists
        if (! $node && getenv('HOME')) {
            $nvm = rtrim((string) getenv('HOME'), '/').'/.nvm/versions/node';
            if (is_dir($nvm)) {
                $versions = glob($nvm.'/*/bin/node') ?: [];
                rsort($versions);
                $node = $versions[0] ?? null;
            }
        }

        $npm = $this->firstExisting([
            env('NPM_BINARY'),
            trim((string) $this->which('npm')),
            '/usr/bin/npm',
            '/usr/local/bin/npm',
            $node ? dirname($node).'/npm' : null,
        ]);

        $ok = true;
        if ($node && is_file($node)) {
            $version = $this->runCapture([$node, '-v']);
            $this->line("  ✓ node: {$node} ({$version})");
        } else {
            $this->error('  ✗ node binary not found. Set NODE_BINARY in .env');
            $ok = false;
        }

        if ($npm && is_file($npm)) {
            $version = $this->runCapture([$npm, '-v']);
            $this->line("  ✓ npm: {$npm} ({$version})");
        } else {
            $this->error('  ✗ npm binary not found. Set NPM_BINARY in .env');
            $ok = false;
        }

        $this->detected['NODE_BINARY'] = $node;
        $this->detected['NPM_BINARY'] = $npm;

        return $ok;
    }

    private function checkPuppeteer(): bool
    {
        $this->newLine();
        $this->comment('Puppeteer (npm)');

        $module = base_path('node_modules/puppeteer');
        $cwdModule = getcwd().DIRECTORY_SEPARATOR.'node_modules'.DIRECTORY_SEPARATOR.'puppeteer';

        if (is_dir($module)) {
            $this->line("  ✓ puppeteer at {$module}");
        } else {
            $this->error('  ✗ puppeteer missing at '.base_path('node_modules/puppeteer'));
            $this->warn('  Fix: cd '.base_path().' && npm install puppeteer');

            return false;
        }

        if (! is_dir($cwdModule) && realpath(getcwd()) !== realpath(base_path())) {
            $this->warn('  ! PHP cwd is "'.getcwd().'" — Browsershot may not find node_modules.');
            $this->warn('  Fix: ln -sfn '.base_path('node_modules').' '.rtrim(getcwd(), '/\\').'/node_modules');
            $this->warn('  Or run: bash scripts/hostinger-browsershot-setup.sh');
        }

        return true;
    }

    private function checkChrome(): bool
    {
        $this->newLine();
        $this->comment('Chrome / Chromium');

        $candidates = [
            env('CHROME_PATH'),
            env('PUPPETEER_EXECUTABLE_PATH'),
            'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
            '/usr/bin/google-chrome',
            '/usr/bin/google-chrome-stable',
            '/usr/bin/chromium-browser',
            '/usr/bin/chromium',
            '/usr/lib/chromium/chromium',
        ];

        // Puppeteer cache (Linux)
        $home = getenv('HOME') ?: (getenv('USERPROFILE') ?: null);
        if (is_string($home) && $home !== '') {
            foreach (glob(rtrim($home, '/\\').'/.cache/puppeteer/chrome/*/chrome-linux64/chrome') ?: [] as $path) {
                $candidates[] = $path;
            }
            foreach (glob(rtrim($home, '/\\').'/.cache/puppeteer/chrome/*/chrome-linux/chrome') ?: [] as $path) {
                $candidates[] = $path;
            }
        }

        // Local project cache
        foreach (glob(base_path('.cache/puppeteer/chrome/*/chrome-linux64/chrome')) ?: [] as $path) {
            $candidates[] = $path;
        }

        $chrome = $this->firstExisting($candidates);
        if ($chrome) {
            $this->line("  ✓ chrome: {$chrome}");
            if (! is_executable($chrome) && PHP_OS_FAMILY !== 'Windows') {
                $this->error('  ✗ chrome is not executable — run: chmod +x '.escapeshellarg($chrome));
                $this->detected['CHROME_PATH'] = $chrome;

                return false;
            }
            $this->detected['CHROME_PATH'] = $chrome;

            return true;
        }

        $this->error('  ✗ No Chrome/Chromium binary found.');
        $this->warn('  Fix on VPS: npx puppeteer browsers install chrome');
        $this->warn('  Then set CHROME_PATH to the printed executable path in .env');

        return false;
    }

    private function checkWorkingDirectory(): bool
    {
        $this->newLine();
        $this->comment('Paths');
        $this->line('  base_path: '.base_path());
        $this->line('  getcwd:    '.getcwd());
        $this->line('  PHP SAPI:  '.PHP_SAPI);
        $this->line('  OS:        '.PHP_OS.' / '.php_uname('s').' '.php_uname('m'));

        return true;
    }

    private function printEnvHints(): void
    {
        if (! $this->option('write-env') && empty(array_filter($this->detected))) {
            return;
        }

        $this->newLine();
        $this->comment('Suggested .env (add on Hostinger, then php artisan config:clear)');
        foreach (['NODE_BINARY', 'NPM_BINARY', 'CHROME_PATH'] as $key) {
            if (! empty($this->detected[$key])) {
                $this->line("  {$key}={$this->detected[$key]}");
            }
        }
    }

    private function tryGenerate(QuotationPdfService $pdf): bool
    {
        $this->newLine();
        $this->comment('Live PDF generation test');

        $quotation = Quotation::query()->with(['customer', 'items'])->first();
        if (! $quotation) {
            $this->warn('  No quotation in DB — skipping --try');

            return true;
        }

        try {
            $binary = $pdf->makePdfBinary($quotation);
            $ok = str_starts_with($binary, '%PDF');
            if ($ok) {
                $this->info('  ✓ PDF generated ('.strlen($binary).' bytes) for '.$quotation->quotation_number);

                return true;
            }
            $this->error('  ✗ Output did not start with %PDF');

            return false;
        } catch (\Throwable $e) {
            $this->error('  ✗ '.$e->getMessage());
            $this->line('  '.$e->getFile().':'.$e->getLine());
            report($e);

            return false;
        }
    }

    /** @var array<string, ?string> */
    private array $detected = [];

    /**
     * @param  list<string|null>  $candidates
     */
    private function firstExisting(array $candidates): ?string
    {
        foreach ($candidates as $path) {
            if (is_string($path) && $path !== '' && is_file($path)) {
                return $path;
            }
        }

        return null;
    }

    private function which(string $bin): string
    {
        if (PHP_OS_FAMILY === 'Windows') {
            return trim((string) $this->runCapture(['where', $bin]));
        }

        return trim((string) $this->runCapture(['which', $bin]));
    }

    /**
     * @param  list<string>  $command
     */
    private function runCapture(array $command): string
    {
        if (! function_exists('proc_open')) {
            return '';
        }

        try {
            $process = new Process($command);
            $process->setTimeout(15);
            $process->run();

            return trim($process->getOutput() ?: $process->getErrorOutput());
        } catch (\Throwable) {
            return '';
        }
    }

    private function memoryToBytes(string $value): int
    {
        $value = trim($value);
        if ($value === '' || $value === '-1') {
            return -1;
        }
        $unit = strtolower(substr($value, -1));
        $num = (float) $value;
        return (int) match ($unit) {
            'g' => $num * 1024 * 1024 * 1024,
            'm' => $num * 1024 * 1024,
            'k' => $num * 1024,
            default => (int) $num,
        };
    }
}

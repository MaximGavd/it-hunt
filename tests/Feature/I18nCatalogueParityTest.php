<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\File;
use Tests\TestCase;

/**
 * FR-414 / SC-401: `i18n:check` fails when an interface string used in the
 * code is missing from the ro or ru catalogue.
 *
 * Runs against fixture source and lang directories so the real catalogue
 * (filled in Phase 3, T021) is never read or written here.
 */
class I18nCatalogueParityTest extends TestCase
{
    private string $root;

    protected function setUp(): void
    {
        parent::setUp();

        $this->root = sys_get_temp_dir().'/i18n-check-'.uniqid();

        $this->fixture('src/js/footer.tsx', <<<'TSX'
            export function Footer() {
                const { t } = useT();
                return <p title={t("Find a job")}>{t('Hello :name', { name })} {t(`Contact`)} {t(dynamicKey)}</p>;
            }
            TSX);
        $this->fixture('src/app/Http/LoginRequest.php', <<<'PHP'
            <?php
            throw ValidationException::withMessages(['email' => __('auth.failed')]);
            $status = __('We can\'t find that page.');
            $other = __($status);
            PHP);
        $this->fixture('src/js/footer.test.tsx', "expect(t('Only in a test')).toBe('x');");

        $this->fixture('lang/en.json', '{}');
        $this->fixture('lang/en/auth.php', "<?php return ['failed' => 'These credentials do not match.', 'throttle' => 'Too many attempts. Try again in :seconds seconds.'];");
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->root);

        parent::tearDown();
    }

    private function fixture(string $path, string $contents): void
    {
        File::ensureDirectoryExists(dirname($this->root.'/'.$path));
        File::put($this->root.'/'.$path, $contents);
    }

    private function complete(string $locale): void
    {
        $this->fixture("lang/{$locale}.json", json_encode([
            'Contact' => "{$locale} Contact",
            'Find a job' => "{$locale} Find a job",
            'Hello :name' => "{$locale} :name",
            "We can't find that page." => "{$locale} page",
        ]));
        $this->fixture("lang/{$locale}/auth.php", "<?php return ['failed' => '{$locale} failed', 'throttle' => '{$locale} :seconds'];");
    }

    /**
     * @return array<string, mixed>
     */
    private function checkOptions(array $extra = []): array
    {
        return [
            '--path' => [$this->root.'/src/js', $this->root.'/src/app'],
            '--lang' => $this->root.'/lang',
            ...$extra,
        ];
    }

    public function test_complete_catalogue_passes(): void
    {
        $this->complete('ro');
        $this->complete('ru');

        $this->artisan('i18n:check', $this->checkOptions())
            ->expectsOutputToContain('ro: complete.')
            ->expectsOutputToContain('ru: complete.')
            ->assertExitCode(0);
    }

    public function test_missing_ro_json_key_fails_and_is_listed(): void
    {
        $this->complete('ro');
        $this->complete('ru');
        $ro = json_decode(File::get($this->root.'/lang/ro.json'), true);
        unset($ro['Hello :name']);
        $this->fixture('lang/ro.json', json_encode($ro));

        $this->artisan('i18n:check', $this->checkOptions())
            ->expectsOutputToContain('ro: 1 missing.')
            ->expectsOutputToContain('ro.json  Hello :name')
            ->expectsOutputToContain('ru: complete.')
            ->assertExitCode(1);
    }

    public function test_missing_php_group_key_fails_and_is_listed(): void
    {
        $this->complete('ro');
        $this->complete('ru');
        $this->fixture('lang/ru/auth.php', "<?php return ['failed' => 'ru failed'];");

        $this->artisan('i18n:check', $this->checkOptions())
            ->expectsOutputToContain('ru: 1 missing.')
            ->expectsOutputToContain('ru/auth.php  throttle')
            ->assertExitCode(1);
    }

    public function test_missing_catalogue_files_report_every_key_and_skip_non_literals_and_tests(): void
    {
        $this->artisan('i18n:check', $this->checkOptions(['--locale' => 'ro']))
            ->expectsOutputToContain('ro: 6 missing.')
            ->expectsOutputToContain('ro.json  Find a job')
            ->expectsOutputToContain('ro.json  Hello :name')
            ->expectsOutputToContain('ro.json  Contact')
            ->expectsOutputToContain("ro.json  We can't find that page.")
            ->expectsOutputToContain('ro/auth.php  failed')
            ->expectsOutputToContain('ro/auth.php  throttle')
            ->doesntExpectOutputToContain('Only in a test')
            ->doesntExpectOutputToContain('ro.json  auth.failed')
            ->assertExitCode(1);
    }

    public function test_keys_passed_to_trans_and_trans_choice_are_checked(): void
    {
        $this->fixture('src/views/jobs.blade.php', <<<'BLADE'
            <h1>@lang('Blade lang')</h1>
            <p>{{ trans('Trans helper') }} {{ trans_choice(':count job|:count jobs', $count) }}</p>
            <p>{{ trans("auth.throttle", ['seconds' => 5]) }} {{ trans($dynamic) }} {{ trans_choice($key, 2) }}</p>
            @php($items = $collection->transform('Not a key'))
            BLADE);
        $this->complete('ro');
        $this->complete('ru');
        $options = $this->checkOptions(['--locale' => 'ro', '--path' => [$this->root.'/src/js', $this->root.'/src/app', $this->root.'/src/views']]);

        $this->artisan('i18n:check', $options)
            ->expectsOutputToContain('ro: 3 missing.')
            ->expectsOutputToContain('ro.json  Blade lang')
            ->expectsOutputToContain('ro.json  Trans helper')
            ->expectsOutputToContain('ro.json  :count job|:count jobs')
            ->doesntExpectOutputToContain('auth.throttle')
            ->doesntExpectOutputToContain('Not a key')
            ->assertExitCode(1);

        $ro = json_decode(File::get($this->root.'/lang/ro.json'), true);
        $ro += ['Blade lang' => 'ro lang', 'Trans helper' => 'ro trans', ':count job|:count jobs' => ':count post|:count posturi'];
        $this->fixture('lang/ro.json', json_encode($ro));

        $this->artisan('i18n:check', $options)
            ->expectsOutputToContain('ro: complete.')
            ->assertExitCode(0);
    }

    public function test_rejects_unsupported_locales(): void
    {
        $this->artisan('i18n:check', $this->checkOptions(['--locale' => 'en,de']))
            ->assertExitCode(2);
    }
}

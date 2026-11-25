<?php

namespace Tests\Feature;

use App\Services\Translation\Glossary;
use App\Services\Translation\NullTranslationProvider;
use App\Services\Translation\TextMasker;
use App\Services\Translation\TranslationProvider;
use Closure;
use Illuminate\Support\Facades\File;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * FR-411–413, FR-415, SC-402: `i18n:fill` adds only missing catalogue entries
 * through the bound provider, never overwrites, sends placeholders, markup
 * and glossary terms as opaque tokens, rejects placeholder and markup
 * mismatches and any dropped, duplicated, replaced or invented token, batches ≤ 50 strings and writes sorted files. Uses fixture directories and a fake
 * provider; the real lang/ files are never touched.
 */
class I18nFillTest extends TestCase
{
    private string $root;

    /** @var list<array{texts: list<string>, locale: string}> */
    private array $calls = [];

    protected function setUp(): void
    {
        parent::setUp();

        $this->root = sys_get_temp_dir().'/i18n-fill-'.uniqid();
        config(['translation.glossary' => ['IT-Hunt', 'React']]);

        $this->fixture('src/footer.tsx', <<<'TSX'
            t('Find a job'); t('Apply now'); t(':count vacancies'); t('Work at IT-Hunt with React');
            t('Saved :count of :total');
            TSX);
        $this->fixture('lang/en.json', '{}');
        $this->fixture('lang/en/auth.php', "<?php return ['throttle' => 'Too many attempts. Try again in :seconds seconds.', 'failed' => 'These credentials do not match.', 'nested' => ['deep' => 'Deep :value']];");

        // Human-reviewed entries that must survive every run (SC-402).
        $this->fixture('lang/ro.json', json_encode(['Find a job' => 'Găsește un job (uman)']));
        $this->fixture('lang/ro/auth.php', "<?php return ['failed' => 'Datele nu corespund (uman).'];");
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

    /**
     * @param  Closure(string, string): string  $translate
     */
    private function fakeProvider(Closure $translate): void
    {
        $calls = &$this->calls;

        $this->app->instance(TranslationProvider::class, new class($translate, $calls) implements TranslationProvider
        {
            public function __construct(private Closure $translate, private array &$calls) {}

            public function translate(array $texts, string $targetLocale): array
            {
                $this->calls[] = ['texts' => $texts, 'locale' => $targetLocale];

                return array_map(fn (string $text): array => [
                    'text' => ($this->translate)($text, $targetLocale),
                    'source_locale' => 'en',
                ], $texts);
            }
        });
    }

    private function prefixing(): Closure
    {
        return static fn (string $text, string $locale): string => "[{$locale}] {$text}";
    }

    /**
     * @return array<string, mixed>
     */
    private function fillOptions(array $extra = []): array
    {
        return ['--path' => [$this->root.'/src'], '--lang' => $this->root.'/lang', ...$extra];
    }

    /**
     * @return array<string, mixed>
     */
    private function catalogueJson(string $locale): array
    {
        return json_decode(File::get($this->root."/lang/{$locale}.json"), true);
    }

    /**
     * @return list<string>
     */
    private function sentTexts(): array
    {
        return array_merge(...array_column($this->calls, 'texts'));
    }

    public function test_adds_only_missing_entries_and_never_overwrites_existing_ones(): void
    {
        $this->fakeProvider($this->prefixing());

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))->assertExitCode(0);

        $ro = $this->catalogueJson('ro');
        $this->assertSame('Găsește un job (uman)', $ro['Find a job']);
        $this->assertSame('[ro] Apply now', $ro['Apply now']);
        $this->assertSame('[ro] :count vacancies', $ro[':count vacancies']);

        $auth = require $this->root.'/lang/ro/auth.php';
        $this->assertSame('Datele nu corespund (uman).', $auth['failed']);
        $this->assertSame('[ro] Too many attempts. Try again in :seconds seconds.', $auth['throttle']);
        $this->assertSame(['deep' => '[ro] Deep :value'], $auth['nested']);

        // Only the missing strings were sent (FR-411), only for ro.
        $this->assertNotContains('Find a job', $this->sentTexts());
        $this->assertNotContains('These credentials do not match.', $this->sentTexts());
        $this->assertSame(['ro'], array_unique(array_column($this->calls, 'locale')));
        $this->assertFileDoesNotExist($this->root.'/lang/ru.json');

        // A second run sends nothing and changes nothing (SC-402).
        $before = File::get($this->root.'/lang/ro.json');
        $this->calls = [];
        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))->assertExitCode(0);
        $this->assertSame([], $this->calls);
        $this->assertSame($before, File::get($this->root.'/lang/ro.json'));
    }

    public function test_placeholders_and_glossary_terms_are_sent_as_opaque_tokens_and_restored(): void
    {
        $this->fakeProvider($this->prefixing());

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ru']))->assertExitCode(0);

        $sent = $this->sentTexts();
        $this->assertContains('⟦0⟧ vacancies', $sent);
        $this->assertContains('Work at ⟦0⟧ with ⟦1⟧', $sent);
        $this->assertContains('Saved ⟦0⟧ of ⟦1⟧', $sent);
        foreach ($sent as $text) {
            $this->assertStringNotContainsString(':count', $text);
            $this->assertStringNotContainsString('IT-Hunt', $text);
        }

        $ru = $this->catalogueJson('ru');
        $this->assertSame('[ru] Work at IT-Hunt with React', $ru['Work at IT-Hunt with React']);
        $this->assertSame('[ru] Saved :count of :total', $ru['Saved :count of :total']);
        $this->assertFileExists($this->root.'/lang/ru/auth.php');
    }

    public function test_output_with_dropped_or_renamed_placeholders_is_rejected_and_reported(): void
    {
        $this->fakeProvider(static function (string $text): string {
            return match (true) {
                str_contains($text, 'vacancies') => 'posturi vacante',                 // dropped :count
                str_starts_with($text, 'Saved') => 'Salvat :numar din ⟦1⟧',            // renamed :count
                str_starts_with($text, 'Too many') => 'Prea multe ⟦0⟧ ⟦0⟧ încercări', // duplicated
                default => "ok {$text}",
            };
        });

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))
            ->expectsOutputToContain(':count vacancies')
            ->expectsOutputToContain('Saved :count of :total')
            ->expectsOutputToContain('auth.throttle')
            ->expectsOutputToContain('3 rejected')
            ->assertExitCode(0);

        $ro = $this->catalogueJson('ro');
        $this->assertArrayNotHasKey(':count vacancies', $ro);
        $this->assertArrayNotHasKey('Saved :count of :total', $ro);
        $this->assertSame('ok Apply now', $ro['Apply now']);
        $this->assertArrayNotHasKey('throttle', require $this->root.'/lang/ro/auth.php');

        // Rejected keys stay missing, so the parity check still flags them.
        $this->artisan('i18n:check', $this->fillOptions(['--locale' => 'ro']))
            ->expectsOutputToContain('ro.json  :count vacancies')
            ->assertExitCode(1);
    }

    public function test_output_with_an_unknown_token_or_empty_text_is_rejected(): void
    {
        $this->fakeProvider(static fn (string $text): string => match (true) {
            $text === 'Apply now' => '   ',
            str_starts_with($text, 'Work at') => 'Lucrează la ⟦0⟧ cu ⟦7⟧',
            default => "ok {$text}",
        });

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))
            ->expectsOutputToContain('2 rejected')
            ->assertExitCode(0);

        $ro = $this->catalogueJson('ro');
        $this->assertArrayNotHasKey('Apply now', $ro);
        $this->assertArrayNotHasKey('Work at IT-Hunt with React', $ro);
        foreach ($ro as $value) {
            $this->assertDoesNotMatchRegularExpression('/⟦\d+⟧/u', $value);
        }
    }

    /**
     * The exact English pagination group shipped in lang/en/pagination.php,
     * plus a JSON key with an HTML tag.
     */
    private function markupFixtures(): void
    {
        $this->fixture('lang/en/pagination.php', "<?php return ['previous' => '&laquo; Previous', 'next' => 'Next &raquo;'];");
        $this->fixture('src/terms.tsx', "t('Read the <strong>terms</strong> first');");
    }

    public function test_markup_tags_and_entities_are_sent_as_opaque_tokens_and_restored(): void
    {
        $this->markupFixtures();
        // The provider from regression Finding 1: strips every tag and entity it sees.
        $this->fakeProvider(static fn (string $text, string $locale): string => "[{$locale}] ".trim(
            (string) preg_replace('/&(?:[A-Za-z][A-Za-z0-9]*|#\d+|#[xX][0-9A-Fa-f]+);/', '', strip_tags($text)),
        ));

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))
            ->expectsOutputToContain('0 rejected')
            ->assertExitCode(0);

        $sent = $this->sentTexts();
        $this->assertContains('⟦0⟧ Previous', $sent);
        $this->assertContains('Next ⟦0⟧', $sent);
        $this->assertContains('Read the ⟦0⟧terms⟦1⟧ first', $sent);
        foreach ($sent as $text) {
            $this->assertStringNotContainsString('&laquo;', $text);
            $this->assertStringNotContainsString('<strong>', $text);
        }

        $pagination = require $this->root.'/lang/ro/pagination.php';
        $this->assertSame('[ro] &laquo; Previous', $pagination['previous']);
        $this->assertSame('[ro] Next &raquo;', $pagination['next']);
        $this->assertSame('[ro] Read the <strong>terms</strong> first', $this->catalogueJson('ro')['Read the <strong>terms</strong> first']);
    }

    public function test_output_with_dropped_or_altered_markup_is_rejected_and_reported(): void
    {
        $this->markupFixtures();
        $this->fakeProvider(static fn (string $text): string => match ($text) {
            'Read the ⟦0⟧terms⟦1⟧ first' => 'Citiți termenii mai întâi',   // dropped both tags
            '⟦0⟧ Previous' => '« Înapoi',                                    // entity replaced by its character
            'Next ⟦0⟧' => 'Înainte &gt;',                                    // a different entity
            default => "ok {$text}",
        });

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))
            ->expectsOutputToContain('Read the <strong>terms</strong> first  (markup tags or entities differ from the English source)')
            ->expectsOutputToContain('pagination.previous  (markup')
            ->expectsOutputToContain('pagination.next  (markup')
            ->expectsOutputToContain('3 rejected')
            ->assertExitCode(0);

        $ro = $this->catalogueJson('ro');
        $this->assertArrayNotHasKey('Read the <strong>terms</strong> first', $ro);
        $this->assertSame('ok Apply now', $ro['Apply now']);
        $this->assertFileDoesNotExist($this->root.'/lang/ro/pagination.php');

        // Rejected keys stay missing, so the parity check still flags them.
        $this->artisan('i18n:check', $this->fillOptions(['--locale' => 'ro']))
            ->expectsOutputToContain('ro/pagination.php  previous')
            ->expectsOutputToContain('ro.json  Read the <strong>terms</strong> first')
            ->assertExitCode(1);
    }

    /**
     * One source per protected-token kind, the token that is tampered with,
     * and its original span (regression Finding 5).
     *
     * @return array<string, array{string, string, string}>
     */
    private static function tokenKinds(): array
    {
        return [
            'glossary' => ['Use Golang at IT-Hunt', '⟦0⟧', 'Golang'],
            'contact' => ['Write to hr@acme.md today', '⟦0⟧', 'hr@acme.md'],
            'placeholder' => ['Hello :name, welcome', '⟦0⟧', ':name'],
            'markup' => ['Read the <strong>terms</strong> first', '⟦0⟧', '<strong>'],
        ];
    }

    /**
     * @return array<string, array{string, string, string, string}>
     */
    public static function tamperedTokens(): array
    {
        $cases = [];
        foreach (self::tokenKinds() as $kind => [$source, $token, $span]) {
            foreach (['dropped', 'duplicated', 'replaced', 'unknown extra'] as $tamper) {
                $cases["{$kind} token {$tamper}"] = [$source, $token, $span, $tamper];
            }
        }

        return $cases;
    }

    #[DataProvider('tamperedTokens')]
    public function test_output_that_drops_duplicates_replaces_or_invents_a_token_is_rejected(string $source, string $token, string $span, string $tamper): void
    {
        config(['translation.glossary' => ['IT-Hunt', 'React', 'Golang']]);
        $this->fixture('src/tampered.tsx', 't('.var_export($source, true).');');
        $sent = TextMasker::forCatalogue(Glossary::fromConfig())->mask($source)->text;

        $this->fakeProvider(static function (string $text, string $locale) use ($sent, $token, $span, $tamper): string {
            if ($text !== $sent) {
                return "[{$locale}] {$text}";
            }

            return match ($tamper) {
                'dropped' => "[{$locale}] ".str_replace($token, '', $text),
                'duplicated' => "[{$locale}] {$text} {$token}",
                // The provider types the original span back in place of the token.
                'replaced' => "[{$locale}] ".str_replace($token, $span, $text),
                'unknown extra' => "[{$locale}] {$text} ⟦9⟧",
            };
        });

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))
            ->expectsOutputToContain("✗ ro  {$source}  (")
            ->expectsOutputToContain('1 rejected')
            ->assertExitCode(0);

        $ro = $this->catalogueJson('ro');
        $this->assertArrayNotHasKey($source, $ro);
        $this->assertSame('[ro] Apply now', $ro['Apply now']);
        $this->assertSame('Găsește un job (uman)', $ro['Find a job']);

        // Rejected keys stay missing, so the parity check still flags them.
        $this->artisan('i18n:check', $this->fillOptions(['--locale' => 'ro']))
            ->expectsOutputToContain("ro.json  {$source}")
            ->assertExitCode(1);
    }

    public function test_finding_five_glossary_token_tampering_is_rejected_with_its_reason(): void
    {
        config(['translation.glossary' => ['IT-Hunt', 'React', 'Golang']]);
        $this->fixture('src/glossary.tsx', "t('Use Golang at IT-Hunt'); t('Golang or React at IT-Hunt'); t('Write Golang at IT-Hunt');");

        $this->fakeProvider(static fn (string $text, string $locale): string => match ($text) {
            'Use ⟦0⟧ at ⟦1⟧' => "[{$locale}] ".trim((string) preg_replace('/⟦\d+⟧/u', '', $text)), // drops every token
            '⟦0⟧ or ⟦1⟧ at ⟦2⟧' => "[{$locale}] ".strtr($text, ['⟦0⟧' => '«']),                    // replaces one
            'Write ⟦0⟧ at ⟦1⟧' => "[{$locale}] {$text} ⟦0⟧",                                          // duplicates one
            default => "[{$locale}] {$text}",
        });

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))
            ->expectsOutputToContain('Use Golang at IT-Hunt  (protected terms or tokens were dropped, duplicated or altered)')
            ->expectsOutputToContain('Golang or React at IT-Hunt  (protected terms or tokens were dropped, duplicated or altered)')
            ->expectsOutputToContain('Write Golang at IT-Hunt  (protected terms or tokens were dropped, duplicated or altered)')
            ->expectsOutputToContain('3 rejected')
            ->assertExitCode(0);

        $ro = $this->catalogueJson('ro');
        $this->assertArrayNotHasKey('Use Golang at IT-Hunt', $ro);
        $this->assertArrayNotHasKey('Golang or React at IT-Hunt', $ro);
        $this->assertArrayNotHasKey('Write Golang at IT-Hunt', $ro);
        $this->assertSame('[ro] Work at IT-Hunt with React', $ro['Work at IT-Hunt with React']);
    }

    public function test_a_literal_token_sequence_in_the_source_is_restored_verbatim(): void
    {
        $this->fixture('src/literal.tsx', "t('Keep ⟦0⟧ with React');");
        $this->fakeProvider($this->prefixing());

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))
            ->expectsOutputToContain('0 rejected')
            ->assertExitCode(0);

        $this->assertContains('Keep ⟦0⟧ with ⟦1⟧', $this->sentTexts());
        $this->assertSame('[ro] Keep ⟦0⟧ with React', $this->catalogueJson('ro')['Keep ⟦0⟧ with React']);
    }

    public function test_sends_batches_of_at_most_fifty_strings(): void
    {
        $calls = implode("\n", array_map(static fn (int $i): string => sprintf("t('Label %03d');", $i), range(1, 120)));
        $this->fixture('src/many.tsx', $calls);
        $this->fakeProvider($this->prefixing());

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))->assertExitCode(0);

        $sizes = array_map(static fn (array $call): int => count($call['texts']), $this->calls);
        $this->assertSame(array_sum($sizes), count(array_unique($this->sentTexts())));
        $this->assertGreaterThan(2, count($sizes));
        foreach ($sizes as $size) {
            $this->assertLessThanOrEqual(50, $size);
        }
        $this->assertArrayHasKey('Label 120', $this->catalogueJson('ro'));
    }

    public function test_writes_keys_sorted_alphabetically_including_nested_groups(): void
    {
        $this->fakeProvider($this->prefixing());

        $this->artisan('i18n:fill', $this->fillOptions(['--locale' => 'ro']))->assertExitCode(0);

        $keys = array_keys($this->catalogueJson('ro'));
        $sorted = $keys;
        usort($sorted, static fn (string $a, string $b): int => strcasecmp($a, $b) ?: strcmp($a, $b));
        $this->assertSame($sorted, $keys);
        $this->assertStringEndsWith("}\n", File::get($this->root.'/lang/ro.json'));
        $this->assertStringContainsString('"Găsește un job (uman)"', File::get($this->root.'/lang/ro.json'));

        $this->assertSame(['failed', 'nested', 'throttle'], array_keys(require $this->root.'/lang/ro/auth.php'));
    }

    public function test_dry_run_writes_nothing(): void
    {
        $this->fakeProvider($this->prefixing());
        $roBefore = File::get($this->root.'/lang/ro.json');
        $authBefore = File::get($this->root.'/lang/ro/auth.php');

        $this->artisan('i18n:fill', $this->fillOptions(['--dry-run' => true]))
            ->expectsOutputToContain('Dry run')
            ->expectsOutputToContain('[ro] Apply now')
            ->assertExitCode(0);

        $this->assertNotSame([], $this->calls);
        $this->assertSame($roBefore, File::get($this->root.'/lang/ro.json'));
        $this->assertSame($authBefore, File::get($this->root.'/lang/ro/auth.php'));
        $this->assertFileDoesNotExist($this->root.'/lang/ru.json');
        $this->assertDirectoryDoesNotExist($this->root.'/lang/ru');
    }

    public function test_unavailable_provider_fails_gracefully_without_writing(): void
    {
        $this->app->instance(TranslationProvider::class, new NullTranslationProvider);
        $roBefore = File::get($this->root.'/lang/ro.json');

        $this->artisan('i18n:fill', $this->fillOptions())
            ->expectsOutputToContain('Translation provider unavailable')
            ->assertExitCode(1);

        $this->assertSame($roBefore, File::get($this->root.'/lang/ro.json'));
        $this->assertFileDoesNotExist($this->root.'/lang/ru.json');
    }
}

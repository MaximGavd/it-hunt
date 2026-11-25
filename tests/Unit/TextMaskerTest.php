<?php

namespace Tests\Unit;

use App\Services\Translation\Glossary;
use App\Services\Translation\TextMasker;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * FR-431: contacts are masked before a provider call and restored verbatim;
 * FR-415: glossary terms are never translated; FR-412: placeholders and
 * markup survive.
 */
class TextMaskerTest extends TestCase
{
    private function glossary(): Glossary
    {
        return new Glossary(['IT-Hunt', 'React', 'Java', 'JavaScript', '.NET', 'Node.js']);
    }

    public function test_emails_phones_and_urls_become_numbered_tokens_and_are_restored_verbatim(): void
    {
        $text = "Send your CV to jobs@acme.md or call +373 69 123 456.\n"
            .'Details: https://acme.md/careers?id=7, office (022) 21-43-65.';

        $masker = new TextMasker;
        $masked = $masker->mask($text);

        $this->assertSame(
            "Send your CV to ⟦1⟧ or call ⟦2⟧.\nDetails: ⟦0⟧, office ⟦3⟧.",
            $masked->text,
        );
        $this->assertSame([
            '⟦0⟧' => 'https://acme.md/careers?id=7',
            '⟦1⟧' => 'jobs@acme.md',
            '⟦2⟧' => '+373 69 123 456',
            '⟦3⟧' => '(022) 21-43-65',
        ], $masked->tokens);

        $this->assertStringNotContainsString('@', $masked->text);
        $this->assertStringNotContainsString('123 456', $masked->text);
        $this->assertSame($text, $masker->unmask($masked->text, $masked));
    }

    public function test_restores_tokens_inside_a_translated_sentence(): void
    {
        $masker = new TextMasker;
        $masked = $masker->mask('Write to hr@it-hunt.md today.');

        $translated = 'Scrieți la ⟦0⟧ astăzi.';

        $this->assertSame('Scrieți la hr@it-hunt.md astăzi.', $masker->unmask($translated, $masked));
    }

    public function test_salaries_years_and_short_numbers_are_not_mistaken_for_phones(): void
    {
        $text = 'Salary 2000 - 3000 EUR, since 2026, 0-3 years, 40 000 MDL.';

        $masked = (new TextMasker)->mask($text);

        $this->assertSame($text, $masked->text);
        $this->assertSame([], $masked->tokens);
    }

    public function test_url_trailing_punctuation_stays_in_the_text(): void
    {
        $masked = (new TextMasker)->mask('See www.acme.md/jobs. Or (https://acme.md).');

        $this->assertSame('See ⟦0⟧. Or (⟦1⟧).', $masked->text);
        $this->assertSame('www.acme.md/jobs', $masked->tokens['⟦0⟧']);
        $this->assertSame('https://acme.md', $masked->tokens['⟦1⟧']);
    }

    public function test_glossary_terms_are_masked_as_whole_words_longest_first(): void
    {
        $masker = new TextMasker($this->glossary());
        $masked = $masker->mask('IT-Hunt needs React, JavaScript and .NET, not Java or Reactive.');

        $this->assertSame('⟦0⟧ needs ⟦1⟧, ⟦2⟧ and ⟦3⟧, not ⟦4⟧ or Reactive.', $masked->text);
        $this->assertSame(['IT-Hunt', 'React', 'JavaScript', '.NET', 'Java'], array_values($masked->tokens));
    }

    public function test_placeholders_are_masked_only_when_requested(): void
    {
        $text = ':count vacancies for :name in React';

        $content = (new TextMasker($this->glossary()))->mask($text);
        $catalogue = TextMasker::forCatalogue($this->glossary())->mask($text);

        $this->assertSame(':count vacancies for :name in ⟦0⟧', $content->text);
        $this->assertSame('⟦0⟧ vacancies for ⟦1⟧ in ⟦2⟧', $catalogue->text);
        $this->assertSame($text, TextMasker::forCatalogue($this->glossary())->unmask($catalogue->text, $catalogue));
    }

    public function test_reports_residual_tokens_after_restore(): void
    {
        $masker = new TextMasker;
        $masked = $masker->mask('Mail jobs@acme.md');

        $this->assertFalse(TextMasker::containsTokens($masker->unmask('Scrie la ⟦0⟧', $masked)));
        $this->assertTrue(TextMasker::containsTokens($masker->unmask('Scrie la ⟦0⟧ ⟦7⟧', $masked)));
    }

    public function test_placeholder_multiset_detects_dropped_renamed_and_duplicated_placeholders(): void
    {
        $source = TextMasker::placeholders(':count jobs from :company');

        $this->assertSame($source, TextMasker::placeholders(':company: :count posturi'));
        $this->assertNotSame($source, TextMasker::placeholders(':company posturi'));
        $this->assertNotSame($source, TextMasker::placeholders(':numar posturi de la :company'));
        $this->assertNotSame($source, TextMasker::placeholders(':count :count de la :company'));
    }

    public function test_glossary_reads_terms_and_ignores_blank_entries(): void
    {
        $glossary = new Glossary(['React', ' ', '', 'React', 'Golang']);

        $this->assertSame(['React', 'Golang'], $glossary->terms());
    }

    /**
     * @return array<string, array{string, string}>
     */
    public static function contactForms(): array
    {
        return [
            'ru phone with trunk prefix and area code' => ['Тел.: 8 (495) 123-45-67, звоните.', '8 (495) 123-45-67'],
            'ru toll-free phone' => ['Звоните 8-800-555-35-35 бесплатно', '8-800-555-35-35'],
            'md mobile without 0 or +' => ['Mobil: 69 123 456 (Viber)', '69 123 456'],
            'md mobile with country code, no +' => ['Tel 373 69 123 456.', '373 69 123 456'],
            'md mobile, hyphenated international' => ['Tel: +373-69-123-456', '+373-69-123-456'],
            'md mobile, digits only' => ['Telefon: 069123456, după ora 9', '069123456'],
            'phone after an abbreviation dot' => ['Tel.069123456', '069123456'],
            'two phones joined by a dash' => ['Sunați 069 123 456 - 069 123 457', '069 123 456 - 069 123 457'],
            'scheme-less URL with a path' => ['Visit acme.md/careers for details.', 'acme.md/careers'],
            'scheme-less short link' => ['Telegram: t.me/acme_hr, scrieți-ne', 't.me/acme_hr'],
            'bare host with a known TLD' => ['See jobs.acme.ro. Apply now', 'jobs.acme.ro'],
            'bare host with a Cyrillic TLD' => ['Сайт: работа.рф и всё', 'работа.рф'],
            'internationalised email' => ['Пишите на ivan@почта.рф сегодня', 'ivan@почта.рф'],
            'Cyrillic email' => ['Пишите: вакансии@почта.рф.', 'вакансии@почта.рф'],
            'punycode email' => ['Email: hr@xn--80a1acny.xn--p1ai', 'hr@xn--80a1acny.xn--p1ai'],
            'viber deep link carrying a phone' => ['Scrieți pe viber://chat?number=%2B37369123456 sau sunați', 'viber://chat?number=%2B37369123456'],
            'telegram deep link' => ['Scrieți pe tg://resolve?domain=acme_hr, vă răspundem', 'tg://resolve?domain=acme_hr'],
            'ftp URL' => ['CV la ftp://files.acme.md/cv.', 'ftp://files.acme.md/cv'],
            'sftp URL' => ['Upload: sftp://acme.md now', 'sftp://acme.md'],
            'upper-case scheme' => ['Apply at HTTPS://ACME.MD/JOBS today', 'HTTPS://ACME.MD/JOBS'],
            'protocol-relative URL' => ['CV la ftp://x.md sau //cdn.acme.md/form, mulțumim', '//cdn.acme.md/form'],
            'protocol-relative URL in an attribute' => ['<a href="//cdn.acme.md/form">form</a>', '//cdn.acme.md/form'],
            'mailto: link' => ['Email mailto:hr@acme.md please', 'hr@acme.md'],
            'tel: link' => ['Link: tel:+37369123456 now', '+37369123456'],
        ];
    }

    #[DataProvider('contactForms')]
    public function test_common_contact_forms_are_masked_whole_and_restored_verbatim(string $text, string $contact): void
    {
        $masker = new TextMasker;
        $masked = $masker->mask($text);

        $this->assertContains($contact, $masked->tokens, "'{$contact}' was not masked as one span: {$masked->text}");
        $this->assertStringNotContainsString($contact, $masked->text);
        $this->assertSame($text, $masker->unmask($masked->text, $masked));
    }

    /**
     * @return array<string, array{string}>
     */
    public static function plainSentences(): array
    {
        return [
            'ro' => ['Lucrăm în Chișinău. Aplicați acum, de ex. React sau Node.js, ș.a.m.d. Salariu 2000 - 3000 EUR, din 2024, 3-5 ani.'],
            'ru' => ['Офис в г. Кишинёв. Откликайтесь, т.е. React, Node.js и т.д. Зарплата 25 000 - 35 000 MDL с 2024 года, опыт 3-5 лет.'],
            'en' => ['Work in Chișinău. Apply now, e.g. React. ASP.NET and Vue.js are fine.'],
            'company forms and dotted words' => ['Acme S.R.L. and Beta S.A. use Next.js; see end.of.sentence and Dr.Who.'],
            'code comment, not a protocol-relative URL' => ['Add a comment // note here, or a path a//b and 9:00-18:00.'],
        ];
    }

    #[DataProvider('plainSentences')]
    public function test_ordinary_sentences_are_left_as_text(string $text): void
    {
        $masked = (new TextMasker)->mask($text);

        $this->assertSame($text, $masked->text);
        $this->assertSame([], $masked->tokens);
    }

    public function test_salary_and_year_ranges_and_dates_round_trip_verbatim(): void
    {
        $masker = new TextMasker;

        foreach ([
            'Salariu 2,000–3,500 EUR, din 2024 până în 2026.',
            'Salary 25 000 - 35 000 MDL; 1500-2500 USD net; 2018-2026.',
            'Dates 01.02.2026 – 03.04.2026, ISO 2026-02-01.',
        ] as $text) {
            $masked = $masker->mask($text);

            $this->assertSame($text, $masked->text, 'ranges, years and dates are not contacts');
            $this->assertSame($text, $masker->unmask($masked->text, $masked));
        }

        // Ambiguous figures may be masked; they must still come back unchanged.
        foreach (['Salary 800 - 1200 EUR', 'Budget 1 500 000 MDL', 'Serial 01234567'] as $text) {
            $masked = $masker->mask($text);
            $this->assertSame($text, $masker->unmask($masked->text, $masked));
        }
    }

    public function test_catalogue_masker_sends_markup_as_tokens_and_restores_it(): void
    {
        $masker = TextMasker::forCatalogue($this->glossary());

        foreach ([
            '&laquo; Previous' => '⟦0⟧ Previous',
            'Next &raquo;' => 'Next ⟦0⟧',
            'Read the <strong>terms</strong> first' => 'Read the ⟦0⟧terms⟦1⟧ first',
            'Open <a href="https://acme.md/:id">:name</a><br/> &amp; &#169;' => 'Open ⟦0⟧⟦5⟧⟦1⟧⟦2⟧ ⟦3⟧ ⟦4⟧',
        ] as $text => $sent) {
            $masked = $masker->mask($text);

            $this->assertSame($sent, $masked->text);
            $this->assertSame($text, $masker->unmask($masked->text, $masked));
        }

        // Content translation keeps markup as text; a lone "<" is not markup.
        $this->assertSame('&laquo; Previous', (new TextMasker)->mask('&laquo; Previous')->text);
        $this->assertSame('a < b and c > d', $masker->mask('a < b and c > d')->text);
    }

    public function test_markup_multiset_detects_dropped_added_and_altered_markup(): void
    {
        $source = TextMasker::markup('Read the <strong>terms</strong> &amp; &laquo;rules&raquo;');

        $this->assertSame($source, TextMasker::markup('Citiți &laquo;regulile&raquo; &amp; <strong>termenii</strong>'));
        $this->assertNotSame($source, TextMasker::markup('Citiți termenii &amp; «regulile»'));
        $this->assertNotSame($source, TextMasker::markup('Citiți <b>termenii</b> &amp; &laquo;regulile&raquo;'));
        $this->assertNotSame($source, TextMasker::markup('<strong>Citiți <strong>termenii</strong> &amp; &laquo;regulile&raquo;'));
        $this->assertSame(['&raquo;'], TextMasker::markup('Next &raquo;'));
        $this->assertSame([], TextMasker::markup('[ro] Next'));
    }

    public function test_finding_six_sentences_mask_every_non_http_url_whole(): void
    {
        $masker = new TextMasker;

        foreach ([
            'Scrieți pe viber://chat?number=%2B37369123456 sau tg://resolve?domain=acme_hr' => 'Scrieți pe ⟦0⟧ sau ⟦1⟧',
            'CV la ftp://files.acme.md/cv sau //cdn.acme.md/form' => 'CV la ⟦0⟧ sau ⟦1⟧',
        ] as $text => $sent) {
            $masked = $masker->mask($text);

            $this->assertSame($sent, $masked->text);
            $this->assertSame($text, $masker->unmask($masked->text, $masked));
        }
    }

    public function test_literal_token_sequences_in_the_source_round_trip_verbatim(): void
    {
        $masker = TextMasker::forCatalogue($this->glossary());

        foreach ([
            '⟦0⟧ literal hr@acme.md' => '⟦0⟧ literal ⟦1⟧',
            'Keep ⟦1⟧ and ⟦0⟧, mail jobs@acme.md about React' => 'Keep ⟦1⟧ and ⟦0⟧, mail ⟦2⟧ about ⟦3⟧',
            'Write <b title="⟦0⟧">:name</b> ⟦007⟧' => 'Write ⟦1⟧⟦3⟧⟦2⟧ ⟦007⟧',
        ] as $text => $sent) {
            $masked = $masker->mask($text);

            $this->assertSame($sent, $masked->text);
            $this->assertNotContains($text, array_keys($masked->tokens));
            $this->assertSame($text, $masker->unmask($masked->text, $masked));
            $this->assertTrue($masked->tokensIntact($masked->text));
        }

        // The provider must hand a literal back as well.
        $masked = $masker->mask('⟦0⟧ literal hr@acme.md');
        $this->assertTrue($masked->tokensIntact('literal ⟦1⟧ ⟦0⟧'));
        $this->assertFalse($masked->tokensIntact('literal ⟦1⟧'));
    }

    /**
     * Text holding one token of every kind for the catalogue masker:
     * markup ⟦0⟧ ⟦1⟧ ⟦2⟧, contact ⟦3⟧, placeholder ⟦4⟧, glossary ⟦5⟧ ⟦6⟧.
     */
    private const EVERY_KIND = 'Use <b>Golang</b> at IT-Hunt: write hr@acme.md about :count jobs &raquo;';

    /**
     * @return array<string, array{string, string}>
     */
    public static function tokenTampering(): array
    {
        $cases = [];
        foreach (['glossary' => 'Golang', 'contact' => 'hr@acme.md', 'placeholder' => ':count', 'markup' => '&raquo;'] as $kind => $span) {
            foreach (['dropped', 'duplicated', 'replaced', 'unknown extra'] as $tamper) {
                $cases["{$kind} token {$tamper}"] = [$span, $tamper];
            }
        }

        return $cases;
    }

    #[DataProvider('tokenTampering')]
    public function test_token_integrity_rejects_dropped_duplicated_replaced_and_unknown_tokens(string $span, string $tamper): void
    {
        $masked = TextMasker::forCatalogue(new Glossary(['IT-Hunt', 'Golang']))->mask(self::EVERY_KIND);
        $token = array_search($span, $masked->tokens, true);
        $this->assertIsString($token, "'{$span}' was not masked: {$masked->text}");

        $translated = "Folosiți {$masked->text}";
        $this->assertTrue($masked->tokensIntact($translated));

        $output = match ($tamper) {
            'dropped' => str_replace($token, '', $translated),
            'duplicated' => "{$translated} {$token}",
            // Replaced by other text, or by the original span typed back in.
            'replaced' => str_replace($token, $span, $translated),
            'unknown extra' => "{$translated} ⟦99⟧",
        };

        $this->assertFalse($masked->tokensIntact($output), "{$tamper} {$token} was accepted: {$output}");
        $this->assertFalse($masked->tokensIntact(str_replace($token, '«', $translated)));
    }

    public function test_token_integrity_accepts_reordered_tokens_and_text_without_tokens(): void
    {
        $masker = new TextMasker(new Glossary(['IT-Hunt', 'Golang']));
        $masked = $masker->mask('Use Golang at IT-Hunt');
        $this->assertSame('Use ⟦0⟧ at ⟦1⟧', $masked->text);

        $this->assertTrue($masked->tokensIntact('La ⟦1⟧ folosim ⟦0⟧'));
        $this->assertFalse($masked->tokensIntact('Use  at'));
        $this->assertFalse($masked->tokensIntact('Use « at ⟦1⟧'));
        $this->assertFalse($masked->tokensIntact('Use ⟦0⟧ at ⟦1⟧ ⟦0⟧'));
        $this->assertFalse($masked->tokensIntact('Use ⟦ 0 ⟧ at ⟦1⟧'));

        $plain = $masker->mask('Apply now');
        $this->assertTrue($plain->tokensIntact('Aplicați acum'));
        $this->assertFalse($plain->tokensIntact('Aplicați ⟦0⟧'));
    }

    public function test_configured_glossary_freezes_golang_but_not_the_verb_go(): void
    {
        $config = require dirname(__DIR__, 2).'/config/translation.php';
        $glossary = new Glossary($config['glossary']);

        $this->assertContains('Golang', $glossary->terms());
        $this->assertNotContains('Go', $glossary->terms());

        $masked = (new TextMasker($glossary))->mask('Go back. We use Golang and Go-to-market.');
        $this->assertSame('Go back. We use ⟦0⟧ and Go-to-market.', $masked->text);
    }
}

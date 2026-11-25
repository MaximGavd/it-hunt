<?php

namespace Tests\Unit;

use App\Models\ContentTranslation;
use App\Services\Translation\AnthropicTranslationProvider;
use App\Services\Translation\ContentTranslator;
use App\Services\Translation\Glossary;
use App\Services\Translation\TranslatableField;
use GuzzleHttp\Client as GuzzleClient;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Middleware;
use GuzzleHttp\Promise\Create;
use GuzzleHttp\Psr7\Response;
use Illuminate\Cache\RateLimiter;
use Illuminate\Contracts\Cache\Repository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Psr\Http\Message\RequestInterface;
use Tests\Concerns\BuildsHiringScenario;
use Tests\TestCase;

/**
 * Spec 005 T025 (FR-426): a multi-paragraph description with lists and
 * glossary terms goes through ContentTranslator and the real Anthropic driver
 * (HTTP mocked, no network). The request keeps paragraph and list structure
 * and carries glossary terms only as tokens; the stored translation keeps the
 * structure and every glossary term and contact verbatim.
 */
class TranslationPreservationTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private const DESCRIPTION = <<<'TEXT'
Despre rol

Căutăm un dezvoltator React pentru produsul nostru.

Responsabilități:
- Dezvoltare cu React și TypeScript
- Code review
- Colaborare cu echipa Laravel

Cerințe:
1. 3+ ani de experiență
2. Engleză B2

Trimite CV-ul la hr@acme.md.
TEXT;

    /** What the "model" answers, line by line; tokens and blank lines pass through. */
    private const ENGLISH = [
        'Despre rol' => 'About the role',
        'Căutăm un dezvoltator ⟦1⟧ pentru produsul nostru.' => 'We are looking for a ⟦1⟧ developer for our product.',
        'Responsabilități:' => 'Responsibilities:',
        '- Dezvoltare cu ⟦2⟧ și ⟦3⟧' => '- Development with ⟦2⟧ and ⟦3⟧',
        '- Code review' => '- Code review',
        '- Colaborare cu echipa ⟦4⟧' => '- Working with the ⟦4⟧ team',
        'Cerințe:' => 'Requirements:',
        '1. 3+ ani de experiență' => '1. 3+ years of experience',
        '2. Engleză B2' => '2. English B2',
        'Trimite CV-ul la ⟦0⟧.' => 'Send your CV to ⟦0⟧.',
    ];

    /** @var list<array{request: RequestInterface}> */
    private array $history = [];

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'translation.driver' => 'anthropic',
            'translation.api_key' => 'test-key',
            'translation.glossary' => ['React', 'TypeScript', 'Laravel'],
        ]);
    }

    private function translator(): ContentTranslator
    {
        $handler = HandlerStack::create(function (RequestInterface $request) {
            $body = json_decode((string) $request->getBody(), true);
            $items = json_decode($body['messages'][0]['content'], true)['items'];

            $translations = array_map(function (array $item) {
                $lines = array_map(fn (string $line) => self::ENGLISH[$line] ?? $line, explode("\n", $item['text']));

                return ['index' => $item['index'], 'text' => implode("\n", $lines), 'source_locale' => 'ro'];
            }, $items);

            return Create::promiseFor(new Response(200, ['Content-Type' => 'application/json'], json_encode([
                'id' => 'msg_test', 'type' => 'message', 'role' => 'assistant', 'model' => 'claude-opus-5-5',
                'content' => [['type' => 'text', 'text' => json_encode(['translations' => $translations]), 'citations' => null]],
                'stop_reason' => 'end_turn', 'stop_sequence' => null, 'stop_details' => null,
                'container' => null, 'context_management' => null,
                'usage' => ['input_tokens' => 10, 'output_tokens' => 10],
            ])));
        });
        $handler->push(Middleware::history($this->history));

        return new ContentTranslator(
            AnthropicTranslationProvider::fromConfig(new GuzzleClient(['handler' => $handler])),
            app(RateLimiter::class),
            app(Repository::class),
            Glossary::fromConfig(),
        );
    }

    public function test_paragraphs_lists_and_glossary_terms_survive_the_round_trip(): void
    {
        $vacancy = $this->makeVacancy($this->makeCompany(), ['title' => 'Dezvoltator React', 'description' => self::DESCRIPTION]);
        $field = TranslatableField::for($vacancy, 'description');

        $payload = $this->translator()->translateMissing([$field], 'en', 'client');

        // The request: one item, structure intact, glossary and contact masked.
        $this->assertCount(1, $this->history);
        $body = json_decode((string) $this->history[0]['request']->getBody(), true);
        $sent = json_decode($body['messages'][0]['content'], true)['items'][0]['text'];

        $this->assertSame(
            "Despre rol\n\nCăutăm un dezvoltator ⟦1⟧ pentru produsul nostru.\n\nResponsabilități:\n- Dezvoltare cu ⟦2⟧ și ⟦3⟧\n- Code review\n- Colaborare cu echipa ⟦4⟧\n\nCerințe:\n1. 3+ ani de experiență\n2. Engleză B2\n\nTrimite CV-ul la ⟦0⟧.",
            $sent,
        );
        foreach (['React', 'TypeScript', 'Laravel', 'hr@acme.md'] as $term) {
            $this->assertStringNotContainsString($term, $sent);
        }

        $system = is_string($body['system']) ? $body['system'] : implode("\n", array_column($body['system'], 'text'));
        $this->assertStringContainsString('same paragraphs separated by the same blank lines', $system);
        $this->assertStringContainsString('list marker', $system);
        $this->assertStringContainsString('React, TypeScript, Laravel', $system);

        // The result: same structure, English prose, glossary and contact verbatim.
        $item = $payload['items'][$field->key()];
        $this->assertSame('translated', $item['status']);
        $this->assertSame(
            "About the role\n\nWe are looking for a React developer for our product.\n\nResponsibilities:\n- Development with React and TypeScript\n- Code review\n- Working with the Laravel team\n\nRequirements:\n1. 3+ years of experience\n2. English B2\n\nSend your CV to hr@acme.md.",
            $item['text'],
        );
        $this->assertSame(substr_count(self::DESCRIPTION, "\n"), substr_count($item['text'], "\n"));
        $this->assertSame($item['text'], ContentTranslation::query()->sole()->text);
        $this->assertStringNotContainsString('⟦', $item['text']);
    }
}

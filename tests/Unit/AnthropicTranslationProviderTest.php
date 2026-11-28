<?php

namespace Tests\Unit;

use App\Services\Translation\AnthropicTranslationProvider;
use App\Services\Translation\NullTranslationProvider;
use App\Services\Translation\TranslationProvider;
use App\Services\Translation\TranslationUnavailable;
use GuzzleHttp\Client as GuzzleClient;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Middleware;
use GuzzleHttp\Psr7\Request;
use GuzzleHttp\Psr7\Response;
use Psr\Http\Message\RequestInterface;
use Tests\TestCase;

/**
 * T012: the first real driver behind TranslationProvider, exercised through
 * the official SDK with a mocked HTTP transport — no network, no credentials.
 * Every failure mode surfaces as TranslationUnavailable (NFR-403), and the
 * request carries only the texts (NFR-402).
 */
class AnthropicTranslationProviderTest extends TestCase
{
    /** @var list<array{request: RequestInterface}> */
    private array $history = [];

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'translation.api_key' => 'test-key',
            'translation.model' => 'claude-opus-5-5',
            'translation.timeout' => 8,
            'translation.glossary' => ['IT-Hunt', 'React'],
        ]);
    }

    /**
     * @param  list<Response|\Throwable>  $responses
     */
    private function provider(array $responses): AnthropicTranslationProvider
    {
        $stack = HandlerStack::create(new MockHandler($responses));
        $stack->push(Middleware::history($this->history));

        return AnthropicTranslationProvider::fromConfig(new GuzzleClient(['handler' => $stack]));
    }

    /**
     * @param  array<string, mixed>|string  $output  structured output (encoded) or raw text block
     */
    private function message(array|string $output, string $stopReason = 'end_turn'): Response
    {
        return new Response(200, ['Content-Type' => 'application/json'], json_encode([
            'id' => 'msg_test',
            'type' => 'message',
            'role' => 'assistant',
            'model' => 'claude-opus-5-5',
            'content' => [
                ['type' => 'thinking', 'thinking' => '', 'signature' => 'sig'],
                ['type' => 'text', 'text' => is_string($output) ? $output : json_encode($output), 'citations' => null],
            ],
            'stop_reason' => $stopReason,
            'stop_sequence' => null,
            'stop_details' => null,
            'container' => null,
            'context_management' => null,
            'usage' => ['input_tokens' => 10, 'output_tokens' => 10],
        ]));
    }

    /**
     * @return array<string, mixed>
     */
    private function sentBody(): array
    {
        $this->assertCount(1, $this->history);

        return json_decode((string) $this->history[0]['request']->getBody(), true);
    }

    public function test_maps_structured_output_back_to_input_order(): void
    {
        $provider = $this->provider([$this->message(['translations' => [
            ['index' => 1, 'text' => 'Senior React Developer', 'source_locale' => 'en'],
            ['index' => 0, 'text' => 'Dezvoltator ⟦0⟧ la ⟦1⟧', 'source_locale' => 'RU'],
        ]])]);

        $result = $provider->translate(['Разработчик ⟦0⟧ в ⟦1⟧', 'Senior React Developer'], 'ro');

        $this->assertSame([
            ['text' => 'Dezvoltator ⟦0⟧ la ⟦1⟧', 'source_locale' => 'ru'],
            ['text' => 'Senior React Developer', 'source_locale' => 'en'],
        ], $result);
    }

    public function test_request_uses_structured_output_low_effort_and_server_side_fallbacks_and_only_the_texts(): void
    {
        $provider = $this->provider([$this->message(['translations' => [
            ['index' => 0, 'text' => 'Găsește un job', 'source_locale' => 'en'],
        ]])]);

        $provider->translate(['Find a job'], 'ro');

        $request = $this->history[0]['request'];
        $body = $this->sentBody();

        $this->assertSame('/v1/messages', $request->getUri()->getPath());
        $this->assertStringContainsString('server-side-fallback-2026-07-01', $request->getHeaderLine('anthropic-beta'));
        $this->assertSame('Bearer test-key', $request->getHeaderLine('Authorization'));
        $this->assertSame('', $request->getHeaderLine('Cookie'));
        $this->assertSame('', $request->getHeaderLine('X-Forwarded-For'));

        $this->assertSame('claude-opus-5-5', $body['model']);
        $this->assertSame('default', $body['fallbacks']);
        $this->assertSame('low', $body['output_config']['effort']);
        $this->assertSame('json_schema', $body['output_config']['format']['type']);
        $schema = $body['output_config']['format']['schema'];
        $this->assertFalse($schema['additionalProperties']);
        $this->assertFalse($schema['properties']['translations']['items']['additionalProperties']);
        $this->assertSame(['index', 'text', 'source_locale'], $schema['properties']['translations']['items']['required']);
        foreach (['thinking', 'temperature', 'top_p', 'top_k', 'metadata'] as $absent) {
            $this->assertArrayNotHasKey($absent, $body);
        }

        // Only the texts and the target language reach the provider (NFR-402).
        $this->assertCount(1, $body['messages']);
        $this->assertSame(
            ['target_language' => 'Romanian', 'target_locale' => 'ro', 'items' => [['index' => 0, 'text' => 'Find a job']]],
            json_decode($body['messages'][0]['content'], true),
        );
        $this->assertStringContainsString('⟦0⟧', $this->systemPrompt($body));
        $this->assertStringContainsString('IT-Hunt, React', $this->systemPrompt($body));
    }

    public function test_refusal_is_unavailable(): void
    {
        $this->expectUnavailable($this->provider([$this->message(['translations' => []], 'refusal')]));
    }

    public function test_truncated_output_is_unavailable(): void
    {
        $this->expectUnavailable($this->provider([$this->message('{"translations": [', 'max_tokens')]));
    }

    public function test_malformed_json_is_unavailable(): void
    {
        $this->expectUnavailable($this->provider([$this->message('not json at all')]));
    }

    public function test_missing_duplicate_or_out_of_range_indexes_are_unavailable(): void
    {
        $cases = [
            'missing' => [['index' => 0, 'text' => 'a', 'source_locale' => 'en']],
            'duplicate' => [['index' => 0, 'text' => 'a', 'source_locale' => 'en'], ['index' => 0, 'text' => 'b', 'source_locale' => 'en']],
            'out of range' => [['index' => 0, 'text' => 'a', 'source_locale' => 'en'], ['index' => 5, 'text' => 'b', 'source_locale' => 'en']],
            'wrong type' => [['index' => 0, 'text' => 'a', 'source_locale' => 'en'], ['index' => '1', 'text' => 'b', 'source_locale' => 'en']],
            'bad locale' => [['index' => 0, 'text' => 'a', 'source_locale' => 'en'], ['index' => 1, 'text' => 'b', 'source_locale' => '']],
        ];

        foreach ($cases as $case => $translations) {
            $this->history = [];
            try {
                $this->provider([$this->message(['translations' => $translations])])->translate(['x', 'y'], 'ro');
                $this->fail("Expected unavailable for {$case} indexes.");
            } catch (TranslationUnavailable) {
                $this->addToAssertionCount(1);
            }
        }
    }

    public function test_api_errors_are_unavailable(): void
    {
        foreach ([429, 500, 529, 400, 401] as $status) {
            $this->expectUnavailable($this->provider([new Response($status, ['Content-Type' => 'application/json'], json_encode([
                'type' => 'error',
                'error' => ['type' => 'api_error', 'message' => 'boom'],
            ]))]));
        }
    }

    public function test_connection_failure_or_timeout_is_unavailable_and_not_retried(): void
    {
        $timeout = new ConnectException('cURL error 28: Operation timed out', new Request('POST', 'https://api.anthropic.com/v1/messages'));

        $this->expectUnavailable($this->provider([$timeout, $this->message(['translations' => []])]));
        $this->assertCount(1, $this->history);
    }

    public function test_missing_api_key_is_unavailable_without_a_request(): void
    {
        config(['translation.api_key' => null]);

        $this->expectUnavailable($this->provider([$this->message(['translations' => []])]));
        $this->assertSame([], $this->history);
    }

    public function test_empty_input_makes_no_request(): void
    {
        $this->assertSame([], $this->provider([])->translate([], 'ro'));
        $this->assertSame([], $this->history);
    }

    public function test_binding_defaults_to_the_null_driver_and_selects_anthropic_only_explicitly(): void
    {
        foreach ([null, 'null', '', 'openai'] as $driver) {
            config(['translation.driver' => $driver]);
            $this->assertInstanceOf(NullTranslationProvider::class, app(TranslationProvider::class));
        }

        config(['translation.driver' => 'anthropic']);
        $this->assertInstanceOf(AnthropicTranslationProvider::class, app(TranslationProvider::class));
    }

    private function expectUnavailable(AnthropicTranslationProvider $provider): void
    {
        try {
            $provider->translate(['Find a job', 'Apply'], 'ro');
            $this->fail('Expected TranslationUnavailable.');
        } catch (TranslationUnavailable) {
            $this->addToAssertionCount(1);
        }
    }

    /**
     * @param  array<string, mixed>  $body
     */
    private function systemPrompt(array $body): string
    {
        return is_string($body['system']) ? $body['system'] : implode("\n", array_column($body['system'], 'text'));
    }
}

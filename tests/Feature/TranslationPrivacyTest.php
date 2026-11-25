<?php

namespace Tests\Feature;

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Application;
use App\Models\ApplicationNote;
use App\Models\ContentTranslation;
use App\Models\User;
use App\Models\Vacancy;
use App\Services\Translation\AnthropicTranslationProvider;
use App\Services\Translation\TranslationProvider;
use GuzzleHttp\Client as GuzzleClient;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Middleware;
use GuzzleHttp\Promise\Create;
use GuzzleHttp\Psr7\Response;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Psr\Http\Message\RequestInterface;
use Tests\Concerns\BuildsHiringScenario;
use Tests\Support\FakeTranslationProvider;
use Tests\TestCase;

/**
 * Spec 005 T030 (FR-430, FR-431, NFR-402, SC-406): what reaches the
 * translation provider. Two captures: the texts handed to the TranslationProvider
 * boundary (fake), and the complete HTTP request of the real Anthropic driver
 * (mocked transport). Neither may hold Talent data, identifiers, cookies, IP
 * addresses, emails or phone numbers; masked contacts come back verbatim.
 */
class TranslationPrivacyTest extends TestCase
{
    use BuildsHiringScenario, RefreshDatabase;

    private const DESCRIPTION = "Join our team.\n\nWrite to careers@acme.md or hr.team@acme.md, call +373 69 123 456 or 022 21-43-65.\nApply at https://acme.md/careers?ref=ithunt and see www.acme.md/team.";

    private const CONTACTS = ['careers@acme.md', 'hr.team@acme.md', '+373 69 123 456', '022 21-43-65', 'https://acme.md/careers?ref=ithunt', 'www.acme.md/team'];

    /** Everything personal that exists in the scenario and must never be sent. */
    private const TALENT_SECRETS = [
        'talent.secret@example.com', 'Natalia Secretova', 'Staff engineer with a secret hobby',
        'my private cover note', 'internal note about the candidate', 'guest.secret@example.org', 'Gheorghe Guest',
        'resumes/secret-cv.pdf', '+373 79 000 111',
    ];

    private Vacancy $vacancy;

    private User $talent;

    protected function setUp(): void
    {
        parent::setUp();

        config(['translation.driver' => 'fake', 'translation.glossary' => ['React']]);

        $company = $this->makeCompany(name: 'Acme');
        $this->vacancy = $this->makeVacancy($company, [
            'slug' => 'dezvoltator-react',
            'title' => 'Dezvoltator React',
            'description' => self::DESCRIPTION,
        ]);

        // Talent data that exists next to the vacancy.
        $talent = $this->makeCandidate([
            'headline' => 'Staff engineer with a secret hobby',
            'bio' => 'Call me on +373 79 000 111',
            'resume_path' => 'resumes/secret-cv.pdf',
        ]);
        $talent->forceFill(['name' => 'Natalia Secretova', 'email' => 'talent.secret@example.com'])->save();
        $this->talent = $talent;

        $application = Application::create([
            'vacancy_id' => $this->vacancy->id,
            'candidate_profile_id' => $talent->candidateProfile->id,
            'stage' => 'applied',
            'cover_note' => 'my private cover note',
        ]);
        ApplicationNote::create(['application_id' => $application->id, 'author_user_id' => $this->makeHr($company)->id, 'body' => 'internal note about the candidate']);
        Application::create([
            'vacancy_id' => $this->vacancy->id,
            'guest_email' => 'guest.secret@example.org',
            'guest_name' => 'Gheorghe Guest',
            'stage' => 'applied',
            'cover_note' => 'my private cover note',
        ]);
    }

    /** Signed in as the Talent with a live session, then the page and its deferred follow-up. */
    private function browseAsTalent(): void
    {
        $this->actingAs($this->talent)->withCookie('settings_language', 'en')->get('/jobs/dezvoltator-react')->assertOk();
        $this->actingAs($this->talent)->get('/jobs/dezvoltator-react', $this->partialHeaders('vacancy'))->assertOk();
        $this->actingAs($this->talent)->get('/jobs', $this->partialHeaders('search'))->assertOk();
    }

    /** @return array<string, string> */
    private function partialHeaders(string $component): array
    {
        return array_filter([
            'X-Inertia' => 'true',
            'X-Inertia-Version' => app(HandleInertiaRequests::class)->version(request()),
            'X-Inertia-Partial-Component' => $component,
            'X-Inertia-Partial-Data' => 'contentTranslations',
        ]);
    }

    public function test_the_provider_receives_masked_public_content_only(): void
    {
        $provider = new FakeTranslationProvider('ro');
        $this->app->instance(TranslationProvider::class, $provider);

        $this->browseAsTalent();

        $this->assertGreaterThan(0, $provider->callCount());
        $sent = implode("\n", $provider->sentTexts());

        // Allow-listed public prose went out; contacts, glossary and Talent data did not.
        $this->assertStringContainsString('Dezvoltator', $sent);
        $this->assertStringContainsString('Join our team.', $sent);
        foreach ([...self::CONTACTS, ...self::TALENT_SECRETS, 'React', 'ithunt.test', '127.0.0.1'] as $forbidden) {
            $this->assertStringNotContainsString($forbidden, $sent, "provider payload leaked [{$forbidden}]");
        }
        $this->assertDoesNotMatchRegularExpression('/[\w.+-]+@[\w-]+\.[\w.]+/u', $sent, 'no email-shaped text');
        $this->assertDoesNotMatchRegularExpression('/\d[\d ()\-]{6,}\d/', $sent, 'no phone-shaped text');
        $this->assertDoesNotMatchRegularExpression('#https?://|www\.#', $sent, 'no URL-shaped text');

        // Only texts and the target language cross the boundary.
        foreach ($provider->calls as $call) {
            $this->assertSame(['texts', 'target'], array_keys($call));
            $this->assertSame('en', $call['target']);
        }
    }

    public function test_masked_contacts_are_restored_verbatim_in_the_stored_and_the_returned_translation(): void
    {
        $this->app->instance(TranslationProvider::class, new FakeTranslationProvider('ro'));

        $items = $this->actingAs($this->talent)
            ->get('/jobs/dezvoltator-react', $this->partialHeaders('vacancy'))
            ->json('props.contentTranslations.items');

        $key = "vacancy:{$this->vacancy->id}:description";
        $this->assertSame('translated', $items[$key]['status']);
        $this->assertSame('[en] '.self::DESCRIPTION, $items[$key]['text']);

        $stored = ContentTranslation::query()->where('field', 'description')->sole()->text;
        $this->assertSame('[en] '.self::DESCRIPTION, $stored);
        foreach (self::CONTACTS as $contact) {
            $this->assertStringContainsString($contact, $stored);
        }
        $this->assertStringNotContainsString('⟦', $stored);
        $this->assertSame('Dezvoltator React', $this->vacancy->fresh()->title, 'the original is untouched (FR-427)');
        $this->assertSame(self::DESCRIPTION, $this->vacancy->fresh()->description);
    }

    public function test_applying_and_pipeline_activity_never_call_the_provider(): void
    {
        $provider = new FakeTranslationProvider('ro');
        $this->app->instance(TranslationProvider::class, $provider);

        $this->actingAs($this->talent)->get('/applications')->assertOk();
        $this->actingAs($this->talent)->get('/profile')->assertOk();
        $this->actingAs($this->vacancy->company->members()->first()->user)
            ->get("/employer/vacancies/{$this->vacancy->id}/pipeline")->assertOk();

        $this->assertSame(0, $provider->callCount());
    }

    public function test_the_real_driver_request_carries_no_cookies_identifiers_ip_or_contacts(): void
    {
        config(['translation.api_key' => 'sk-test-key']);

        /** @var list<array{request: RequestInterface}> $history */
        $history = [];
        $stack = HandlerStack::create(function (RequestInterface $request) {
            $items = json_decode(json_decode((string) $request->getBody(), true)['messages'][0]['content'], true)['items'];
            $translations = array_map(fn (array $item) => ['index' => $item['index'], 'text' => '[en] '.$item['text'], 'source_locale' => 'ro'], $items);

            return Create::promiseFor(new Response(200, ['Content-Type' => 'application/json'], json_encode([
                'id' => 'msg_test', 'type' => 'message', 'role' => 'assistant', 'model' => 'claude-opus-5-5',
                'content' => [['type' => 'text', 'text' => json_encode(['translations' => $translations]), 'citations' => null]],
                'stop_reason' => 'end_turn', 'stop_sequence' => null, 'stop_details' => null,
                'container' => null, 'context_management' => null,
                'usage' => ['input_tokens' => 1, 'output_tokens' => 1],
            ])));
        });
        $stack->push(Middleware::history($history));
        $this->app->instance(TranslationProvider::class, AnthropicTranslationProvider::fromConfig(new GuzzleClient(['handler' => $stack])));

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.77', 'HTTP_USER_AGENT' => 'PrivacyProbe/1.0', 'HTTP_X_FORWARDED_FOR' => '198.51.100.9']);
        $response = $this->actingAs($this->talent)
            ->withUnencryptedCookie('probe_cookie', 'cookie-secret-value')
            ->get('/jobs/dezvoltator-react', $this->partialHeaders('vacancy'));
        $response->assertOk();

        $this->assertCount(1, $history);
        $request = $history[0]['request'];

        $headers = '';
        foreach ($request->getHeaders() as $name => $values) {
            if (strtolower($name) !== 'authorization' && strtolower($name) !== 'x-api-key') {
                $headers .= $name.': '.implode(', ', $values)."\n";
            }
        }
        $wire = $headers.(string) $request->getBody();

        $this->assertSame('', $request->getHeaderLine('Cookie'));
        $this->assertSame('', $request->getHeaderLine('X-Forwarded-For'));
        $this->assertSame('api.anthropic.com', $request->getUri()->getHost());

        $secrets = [
            ...self::CONTACTS, ...self::TALENT_SECRETS,
            '203.0.113.77', '198.51.100.9', 'PrivacyProbe', 'cookie-secret-value', 'probe_cookie',
            config('session.cookie'), 'XSRF-TOKEN', (string) $this->talent->email, (string) $this->talent->name,
        ];
        foreach ($secrets as $secret) {
            $this->assertStringNotContainsString($secret, $wire, "the provider request leaked [{$secret}]");
        }

        // What did go out is the public text, with tokens for the masked spans.
        // (The glossary term appears only in the system prompt's never-translate list.)
        $items = json_decode(json_decode((string) $request->getBody(), true)['messages'][0]['content'], true)['items'];
        $texts = implode("\n", array_column($items, 'text'));
        $this->assertStringContainsString('Join our team.', $texts);
        $this->assertStringContainsString('⟦', $texts);
        $this->assertStringNotContainsString('React', $texts);
    }
}

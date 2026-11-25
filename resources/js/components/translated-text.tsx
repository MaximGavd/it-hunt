import { resolveField, settledAfter, sourceLanguageName, type ContentTranslations, type TranslatedField } from '@/lib/content-translation';
import { useT } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { Link, router, usePage } from '@inertiajs/react';
import { useState, useSyncExternalStore, type ElementType } from 'react';

// Whether the deferred follow-up has finished, shared by every TranslatedText on the page. Inertia keeps
// naming `contentTranslations` in `deferredProps` afterwards, so a follow-up that delivered nothing must
// be told apart from one still in flight, or the reserved rows would stay blank for good.
let followUpSettled = false;
const settledListeners = new Set<() => void>();
let stopListening: (() => void) | null = null;

function updateSettled(next: boolean) {
    if (next !== followUpSettled) {
        followUpSettled = next;
        settledListeners.forEach((listener) => listener());
    }
}

function subscribeSettled(listener: () => void) {
    settledListeners.add(listener);

    if (settledListeners.size === 1) {
        const offStart = router.on('start', (event) =>
            updateSettled(settledAfter(followUpSettled, { type: 'start', only: event.detail.visit.only })),
        );
        const offFinish = router.on('finish', (event) => {
            const { only, cancelled, interrupted } = event.detail.visit;
            updateSettled(settledAfter(followUpSettled, { type: 'finish', only, cancelled, interrupted }));
        });
        stopListening = () => {
            offStart();
            offFinish();
        };
    }

    return () => {
        settledListeners.delete(listener);

        if (settledListeners.size === 0) {
            stopListening?.();
            stopListening = null;
        }
    };
}

const KNOWN_LANGUAGES = ['en', 'ro', 'ru'] as const;
// A translation runs up to about 30% longer than its original. While one may still arrive, the text area is
// reserved for that: an invisible stand-in made of the original's own words, 1.3 times as long, takes the height
// and the width (a card's salary wraps below a wider title) a translation would.
const GROWTH = 1.3;
const standIn = (original: string) => `${original} ${original}`.slice(0, Math.ceil(original.length * GROWTH));
// Shared by the real row and its invisible sizers so both wrap alike.
const ROW_LAYOUT = 'flex min-h-6 flex-wrap items-center gap-x-3';
// Label and toggle share a line only where both fit with room to spare in the widest font (Inter): below
// these widths they stack, so the line count never depends on which font is showing (web font swap, NFR-400).
// Russian and Romanian labels are about 25-40% longer than English ones, so they stack on any phone.
const STACKED_EN = 'max-[21rem]:flex-col max-[21rem]:items-start';
const STACKED_LONG = 'max-sm:flex-col max-sm:items-start';
const TOGGLE_BOX = '-mx-1 inline-flex min-h-6 items-center rounded-sm px-1 underline-offset-2';

interface TranslatedTextProps {
    /** Cache key of the field, e.g. "vacancy:42:title" (contracts/content-translation.md). */
    fieldKey: string;
    /** The stored original text; always what is shown until a translation exists. */
    original: string;
    /** The cached translation that came with the page, or null when there was none. */
    hit: TranslatedField | null | undefined;
    /** Element that holds the text. */
    as?: ElementType;
    className?: string;
    /** Wrap the text in a link; its box covers the nearest `relative` ancestor (card pattern). */
    href?: string;
    /** Put the label row before the text instead of after it. */
    labelFirst?: boolean;
    /** Announce a translation that arrives after first paint (off where another field or the page announces it). */
    announce?: boolean;
}

/**
 * Vacancy text in the active language (spec 005 FR-420/421/425, NFR-401).
 *
 * The original is what first paint shows. A cached translation renders with
 * the page; otherwise the deferred `contentTranslations` prop swaps it in.
 * A translation carries a visible label naming the source language and a
 * toggle between translation and original that works without a request; the
 * original keeps its own `lang`. When translation is unavailable the original
 * stays with a short note. While a translation may still arrive, the space of
 * the label row and the room of a longer text are reserved and stay reserved,
 * so nothing shifts whichever way the field resolves (NFR-400); only a
 * follow-up that fails outright gives the space back. With no provider
 * configured nothing is announced, so nothing is reserved or noted.
 */
export function TranslatedText({
    fieldKey,
    original,
    hit,
    as: Tag = 'p',
    className,
    href,
    labelFirst = false,
    announce = true,
}: TranslatedTextProps) {
    const { t, locale } = useT();
    const page = usePage<{ contentTranslations?: ContentTranslations }>();
    const deferred = page.props.contentTranslations;
    // The server announces the follow-up only when a provider is configured and something is uncached.
    const awaiting = Object.values(page.deferredProps ?? {}).some((names) => names?.includes('contentTranslations'));

    const settled = useSyncExternalStore(
        subscribeSettled,
        () => followUpSettled,
        () => false,
    );

    const view = resolveField({ key: fieldKey, hit, deferred, locale, awaiting, settled });

    // Which side the visitor toggled to, per language, so a language switch starts on the translation.
    const [toggled, setToggled] = useState<{ locale: string; original: boolean }>({ locale, original: false });
    const showOriginal = toggled.locale === locale && toggled.original;

    // Reserve the label row if the field was still waiting for its translation when it first rendered.
    const [reserveRow] = useState(view.kind === 'original' && view.pending);

    const isTranslated = view.kind === 'translated';
    const text = isTranslated && !showOriginal ? view.text : original;
    // The original is in another language than the page once a translation exists; say which.
    const lang = isTranslated && showOriginal && view.sourceLocale !== '' ? view.sourceLocale : undefined;
    const language = isTranslated ? sourceLanguageName(view.sourceLocale, locale, t) : '';
    const label = isTranslated ? t('Automatically translated from :language', { language }) : '';

    // A follow-up that ended without a payload releases the reserved row: nothing is coming.
    const released = settled && !deferred;
    const reserved = reserveRow && !released;
    const showRow = isTranslated || view.kind === 'unavailable' || reserved;

    // The row is as tall as the tallest label it can hold, at any width and in any language (NFR-400). The
    // possible labels (one per source language other than the active one) are laid out invisibly in the same
    // grid cell as the real content, so the cell is always as high as the widest case wraps to, whether the
    // label has arrived or not. Their text lives in a pseudo-element, which keeps it out of the DOM text, the
    // accessibility tree and text search. A translation always arrives showing "Show original";
    // "Show translation" appears only after a click.
    const sizerToggle = t('Show original');
    const sizers = showRow
        ? KNOWN_LANGUAGES.filter((code) => code !== locale).map((code) => ({
              code,
              label: t('Automatically translated from :language', { language: sourceLanguageName(code, locale, t) }),
          }))
        : [];

    const layout = cn(ROW_LAYOUT, locale === 'en' ? STACKED_EN : STACKED_LONG);

    const row = showRow && (
        <div className={cn('text-muted-foreground relative z-10 grid grid-cols-1 text-xs', labelFirst ? 'mb-2' : 'mt-1')}>
            {sizers.map(({ code, label: sizerLabel }) => (
                <div key={code} aria-hidden="true" className={cn(layout, 'pointer-events-none invisible col-start-1 row-start-1')}>
                    <span data-text={sizerLabel} className="after:content-[attr(data-text)]" />
                    <span data-text={sizerToggle} className={cn(TOGGLE_BOX, 'underline after:content-[attr(data-text)]')} />
                </div>
            ))}
            <div className={cn(layout, 'col-start-1 row-start-1 self-start')}>
                {isTranslated && (
                    <>
                        <span>{label}</span>
                        <button
                            type="button"
                            aria-pressed={showOriginal}
                            onClick={() => setToggled({ locale, original: !showOriginal })}
                            className={cn(
                                TOGGLE_BOX,
                                'text-foreground/80 hover:text-foreground focus-visible:ring-ring/50 underline transition-colors duration-200 ease-in-out outline-none focus-visible:ring-[3px]',
                            )}
                        >
                            {showOriginal ? t('Show translation') : t('Show original')}
                        </button>
                    </>
                )}
                {view.kind === 'unavailable' && <span>{t('Translation unavailable')}</span>}
            </div>
        </div>
    );

    const content = (
        <Tag lang={lang} className={cn(className, reserved && 'col-start-1 row-start-1 self-start')}>
            {href ? (
                <Link href={href} className="after:absolute after:inset-0">
                    {text}
                </Link>
            ) : (
                text
            )}
        </Tag>
    );

    return (
        <>
            {labelFirst && row}
            {reserved ? (
                // While a translation may still arrive the text area keeps the room of a longer text, so the swap
                // moves nothing below it. The stand-in is invisible and its text lives in a pseudo-element.
                <div className="grid grid-cols-1">
                    <div
                        aria-hidden="true"
                        data-text={standIn(original)}
                        className={cn(className, 'pointer-events-none invisible col-start-1 row-start-1 after:content-[attr(data-text)]')}
                    />
                    {content}
                </div>
            ) : (
                content
            )}
            {!labelFirst && row}
            {announce && (
                <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                    {isTranslated && view.late ? label : ''}
                </span>
            )}
        </>
    );
}

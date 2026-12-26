'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useMutation } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { Button, Input, Select } from '@za/ui';
import {
  cn,
  DEFAULT_HOMEPAGE_TEXTS,
  FOLLOWER_RANGE_LABELS,
  FOLLOWER_RANGES,
  readCollaborationRequest,
  readSocialAccount,
  SOCIAL_PLATFORM_DETAILS,
  SOCIAL_PLATFORMS,
  STORE_CONTACT_LIMITS,
  type CollaborationField,
  type FollowerRange,
  type HomepageTexts,
  type SocialPlatform,
} from '@za/shared';
import { IllustratedBackground } from '@/components/brand';
import { ApiError } from '@/lib/api/client';
import { sendCollaborationRequest } from './api';

const NETWORKS = SOCIAL_PLATFORMS.map((platform) => ({
  value: platform,
  label: SOCIAL_PLATFORM_DETAILS[platform].name,
}));

interface FormWords {
  network: string;
  choose: string;
  followers: Readonly<Record<FollowerRange, string>>;
  invalid: Record<CollaborationField, string>;
  tooMany: string;
  notSent: string;
}

const ENGLISH: FormWords = {
  network: 'Social network',
  choose: 'Choose',
  followers: FOLLOWER_RANGE_LABELS.en,
  invalid: {
    email: 'Enter a valid email address.',
    account: 'Enter your username, or paste a link to your account.',
    followers: 'Choose how many followers you have.',
  },
  tooMany: 'Too many requests. Please try again in ten minutes.',
  notSent: "It wasn't sent. Check your connection and try again.",
};

const ARABIC: FormWords = {
  network: 'الشبكة',
  choose: 'اختر',
  followers: FOLLOWER_RANGE_LABELS.ar,
  invalid: {
    email: 'اكتب بريدًا إلكترونيًا صحيحًا.',
    account: 'اكتب اسم المستخدم، أو الصق رابط حسابك.',
    followers: 'اختر عدد المتابعين.',
  },
  tooMany: 'طلبات كثيرة. أعد المحاولة بعد عشر دقائق.',
  notSent: 'لم يُرسل الطلب. تأكد من الاتصال ثم أعد المحاولة.',
};

/**
 * The invitation to people with an audience: they leave their email, their
 * account and how many follow it, and staff contact them about advertising
 * (admin → Collaborations). Near the end of the homepage, and alone on
 * /collaborate, the link staff send to someone they want to invite.
 *
 * Staff write its texts. Once the form's labels are in Arabic, so are its
 * own few words, and it reads from right to left.
 */
export function CollaborateSection({
  texts = DEFAULT_HOMEPAGE_TEXTS,
  headingAs: Title = 'h2',
}: {
  /** The homepage texts; this reads its `collaborate.*` fields. */
  texts?: Readonly<HomepageTexts>;
  headingAs?: 'h1' | 'h2';
}) {
  const titleId = useId();
  const isArabic = /\p{Script=Arabic}/u.test(texts['collaborate.email']);

  return (
    <section
      aria-labelledby={titleId}
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : undefined}
    >
      <IllustratedBackground tone="plum" className="rounded-brand-xl">
        <div className="mx-auto grid max-w-5xl items-center gap-8 px-5 py-12 sm:px-8 md:grid-cols-2 md:gap-12 md:py-16">
          <div className="flex flex-col items-center gap-4 text-center">
            <p dir="auto" className="font-script text-2xl text-white/90">
              {texts['collaborate.eyebrow']}
            </p>
            <Title
              id={titleId}
              dir="auto"
              className="font-display text-balance text-3xl font-semibold text-white sm:text-4xl"
            >
              {texts['collaborate.title']}
            </Title>
            <p dir="auto" className="max-w-md text-balance text-white/90">
              {texts['collaborate.text']}
            </p>
          </div>
          <CollaborateForm
            texts={texts}
            words={isArabic ? ARABIC : ENGLISH}
            titleId={titleId}
          />
        </div>
      </IllustratedBackground>
    </section>
  );
}

function CollaborateForm({
  texts,
  words,
  titleId,
}: {
  texts: Readonly<HomepageTexts>;
  words: FormWords;
  titleId: string;
}) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [account, setAccount] = useState('');
  const [followers, setFollowers] = useState('');
  const [invalid, setInvalid] = useState<CollaborationField[]>([]);
  const send = useMutation({ mutationFn: sendCollaborationRequest });

  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The button that had the focus is gone.
    if (send.isSuccess) thanks.current?.focus({ preventScroll: true });
  }, [send.isSuccess]);

  const errorOf = (field: CollaborationField) =>
    invalid.includes(field) ? words.invalid[field] : undefined;
  const corrected = (field: CollaborationField) =>
    setInvalid((current) => current.filter((other) => other !== field));

  function onAccountChange(typed: string) {
    setAccount(typed);
    corrected('account');
    // A pasted link says its own network.
    const found = readSocialAccount(platform, typed);
    if (found) setPlatform(found.platform);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (send.isPending) return;
    const { request, invalid: toCorrect } = readCollaborationRequest({
      email,
      platform,
      account,
      followers: followers === '' ? null : Number(followers),
    });
    setInvalid(toCorrect);
    if (request) {
      send.mutate(request);
    } else {
      form.current
        ?.querySelector<HTMLElement>(`[name="${toCorrect[0]}"]`)
        ?.focus();
    }
  }

  return (
    // The thank-you takes the form's place without changing the card's size.
    <div className="rounded-brand-lg bg-brand-paper shadow-brand-soft mx-auto grid w-full max-w-md p-5 sm:p-6">
      <form
        ref={form}
        aria-labelledby={titleId}
        noValidate
        onSubmit={onSubmit}
        className={cn(
          'col-start-1 row-start-1 flex flex-col gap-4',
          send.isSuccess && 'invisible',
        )}
      >
        <Field label={texts['collaborate.email']} htmlFor={`${id}-email`}>
          <Input
            id={`${id}-email`}
            name="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={STORE_CONTACT_LIMITS.email}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              corrected('email');
            }}
            errorText={errorOf('email')}
          />
        </Field>
        <Field label={texts['collaborate.account']} htmlFor={`${id}-account`}>
          {/* Side by side, or one under the other where a username wouldn't fit. */}
          <div className="flex flex-wrap gap-2">
            <div className="min-w-0 grow basis-[8.25rem]">
              <Select
                aria-label={words.network}
                options={NETWORKS}
                value={platform}
                onChange={(event) =>
                  setPlatform(event.target.value as SocialPlatform)
                }
              />
            </div>
            <div className="min-w-0 grow-[99] basis-[8.5rem]">
              <Input
                id={`${id}-account`}
                name="account"
                dir="ltr"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="@username"
                maxLength={STORE_CONTACT_LIMITS.url}
                value={account}
                onChange={(event) => onAccountChange(event.target.value)}
                errorText={errorOf('account')}
                className="w-full"
              />
            </div>
          </div>
        </Field>
        <Field
          label={texts['collaborate.followers']}
          htmlFor={`${id}-followers`}
        >
          <Select
            id={`${id}-followers`}
            name="followers"
            placeholder={words.choose}
            options={FOLLOWER_RANGES.map((range) => ({
              value: String(range),
              label: words.followers[range],
            }))}
            value={followers}
            onChange={(event) => {
              setFollowers(event.target.value);
              corrected('followers');
            }}
            errorText={errorOf('followers')}
          />
        </Field>
        <Button
          type="submit"
          isLoading={send.isPending}
          className="rounded-brand-pill bg-brand-plum text-brand-paper hover:bg-brand-berry mt-1 w-full"
        >
          <span dir="auto">{texts['collaborate.button']}</span>
        </Button>
        {send.isError && (
          <p role="alert" className="text-danger-500 text-center text-sm">
            {send.error instanceof ApiError && send.error.status === 429
              ? words.tooMany
              : words.notSent}
          </p>
        )}
      </form>
      {send.isSuccess && (
        <div
          ref={thanks}
          tabIndex={-1}
          className="motion-safe:animate-brand-fade-up col-start-1 row-start-1 flex flex-col items-center justify-center gap-3 text-center outline-none"
        >
          <Heart
            className="text-brand-rose fill-brand-petal-100 h-10 w-10"
            aria-hidden="true"
          />
          <p dir="auto" className="font-script text-brand-plum text-3xl">
            {texts['collaborate.thanks']}
          </p>
          {/* Where the reply will go, so a slip in it doesn't go unseen. */}
          <p dir="ltr" className="text-brand-ink break-all text-sm">
            {send.variables.email}
          </p>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        dir="auto"
        className="text-brand-ink text-sm font-medium"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

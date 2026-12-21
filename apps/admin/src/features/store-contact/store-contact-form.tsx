'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from 'lucide-react';
import {
  formatContactPhone,
  normalizeContactPhone,
  normalizeSocialUrl,
  SOCIAL_PLATFORM_DETAILS,
  SOCIAL_PLATFORMS,
  STORE_CONTACT_LIMITS,
  storeContactProblems,
  type SocialLink,
  type SocialPlatform,
  type StoreContact,
  type StoreContactProblem,
} from '@za/shared';
import {
  Button,
  Callout,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Text,
  useToast,
} from '@za/ui';
import { useApiErrorMessage, useFormat, useMessages } from '@/lib/i18n';
import { useUpdateStoreContactMutation } from './api';
import { storeContactMessages } from './messages';

type Messages = (typeof storeContactMessages)['en'];

const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

/** A social account being edited, with a key that follows it when rows move. */
type DraftLink = SocialLink & { key: number };
type Draft = Omit<StoreContact, 'socials'> & { socials: DraftLink[] };

let lastKey = 0;
const draftLink = (link: SocialLink): DraftLink => ({
  platform: link.platform,
  url: link.url,
  key: (lastKey += 1),
});
const toDraft = (contact: StoreContact): Draft => ({
  ...contact,
  socials: contact.socials.map(draftLink),
});
const toContact = (draft: Draft): StoreContact => ({
  ...draft,
  socials: draft.socials.map(({ platform, url }) => ({ platform, url })),
});
const sameContact = (a: StoreContact, b: StoreContact) =>
  JSON.stringify(a) === JSON.stringify(b);

/** A web address without https:// and www., as people read it. */
const readableUrl = (url: string) =>
  url.replace(/^https:\/\//, '').replace(/^www\./, '');

/** "Shown as +964 770 123 4567" under a number that can be read. */
function phoneHelper(value: string, hint: string, m: Messages): string {
  const phone = normalizeContactPhone(value);
  return phone ? `${m.shownAs(formatContactPhone(phone))} · ${hint}` : hint;
}

/** One social account: its network, its link, and the buttons that move or remove it. */
function SocialRow({
  link,
  index,
  count,
  taken,
  problem,
  onChange,
  onMove,
  onRemove,
  m,
}: {
  link: DraftLink;
  index: number;
  count: number;
  /** Networks other rows already use. */
  taken: ReadonlySet<SocialPlatform>;
  problem: StoreContactProblem['problem'] | undefined;
  onChange: (link: SocialLink) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
  m: Messages;
}) {
  const { name, profileUrl } = SOCIAL_PLATFORM_DETAILS[link.platform];
  const url = normalizeSocialUrl(link.platform, link.url);
  const errorText =
    problem === 'duplicate'
      ? m.duplicate(name)
      : problem === 'invalidLink'
        ? link.url.trim() === ''
          ? m.emptyLink
          : m.invalidLink(name)
        : undefined;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-neutral-200 bg-neutral-50/60 p-4 sm:flex-row sm:items-start dark:border-neutral-800 dark:bg-neutral-900/40">
      <div className="sm:w-44 sm:shrink-0">
        <Select
          label={m.network}
          value={link.platform}
          options={SOCIAL_PLATFORMS.filter(
            (platform) => platform === link.platform || !taken.has(platform),
          ).map((platform) => ({
            value: platform,
            label: SOCIAL_PLATFORM_DETAILS[platform].name,
          }))}
          onChange={(event) =>
            onChange({
              platform: event.target.value as SocialPlatform,
              url: link.url,
            })
          }
        />
      </div>
      <div className="min-w-0 flex-1">
        <Input
          label={m.link}
          value={link.url}
          dir="ltr"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          maxLength={STORE_CONTACT_LIMITS.url}
          placeholder={m.linkPlaceholder(readableUrl(profileUrl('za_store')))}
          errorText={errorText}
          helperText={url ? m.opensProfile(readableUrl(url)) : undefined}
          onChange={(event) =>
            onChange({ platform: link.platform, url: event.target.value })
          }
        />
      </div>
      <div className="flex items-center gap-1 sm:pt-7">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={m.moveUp(name)}
          disabled={index === 0}
          onClick={() => onMove(-1)}
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={m.moveDown(name)}
          disabled={index === count - 1}
          onClick={() => onMove(1)}
        >
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={m.remove(name)}
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

/**
 * The store's contacts: support email, phone, WhatsApp, address and social
 * accounts. Saved whole; anything left empty is hidden on the store.
 */
export function StoreContactForm({
  initial,
  updatedAt,
}: {
  initial: StoreContact;
  updatedAt: string | null;
}) {
  const m = useMessages(storeContactMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const mutation = useUpdateStoreContactMutation();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [savedAt, setSavedAt] = useState(updatedAt);
  const [triedToSave, setTriedToSave] = useState(false);
  const contact = useMemo(() => toContact(draft), [draft]);
  const isDirty = !sameContact(contact, saved);
  const problems = useMemo(() => storeContactProblems(contact), [contact]);
  /** A field's problem, once the first save has been tried. */
  const problemOf = (field: string) =>
    triedToSave
      ? problems.find((problem) => problem.field === field)?.problem
      : undefined;
  const taken = new Set(draft.socials.map((link) => link.platform));
  const freePlatform = SOCIAL_PLATFORMS.find(
    (platform) => !taken.has(platform),
  );

  // Leaving the page with unsaved changes asks first.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const setField = (
    field: 'email' | 'phone' | 'whatsapp' | 'address',
    value: string,
  ) => setDraft((current) => ({ ...current, [field]: value }));
  const setLink = (index: number, link: SocialLink) =>
    setDraft((current) => ({
      ...current,
      socials: current.socials.map((existing, at) =>
        at === index ? { ...existing, ...link } : existing,
      ),
    }));
  const moveLink = (index: number, by: -1 | 1) =>
    setDraft((current) => {
      const socials = [...current.socials];
      const [link] = socials.splice(index, 1);
      socials.splice(index + by, 0, link!);
      return { ...current, socials };
    });
  const removeLink = (index: number) =>
    setDraft((current) => ({
      ...current,
      socials: current.socials.filter((_, at) => at !== index),
    }));
  const addLink = () => {
    if (!freePlatform) return;
    setDraft((current) => ({
      ...current,
      socials: [
        ...current.socials,
        draftLink({ platform: freePlatform, url: '' }),
      ],
    }));
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setTriedToSave(true);
    if (problems.length > 0) {
      showToast({
        tone: 'danger',
        title: m.couldNotSave,
        description: m.fixProblems,
      });
      return;
    }
    try {
      const result = await mutation.mutateAsync(contact);
      // Saved contacts come back tidied: numbers as +964…, links as https.
      setSaved(result.contact);
      setDraft(toDraft(result.contact));
      setSavedAt(result.updatedAt);
      setTriedToSave(false);
      showToast({ tone: 'success', title: m.saved, description: m.savedHint });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotSave,
        description: describeError(error),
      });
    }
  }

  const saveButton = (
    <Button
      type="submit"
      form="store-contact-form"
      isLoading={mutation.isPending}
    >
      {m.save}
    </Button>
  );

  return (
    <form
      id="store-contact-form"
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      className="pb-24"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Text size="sm" muted>
          {savedAt ? m.lastSaved(format.dateTime(savedAt)) : m.usingDefaults}
        </Text>
        <div className="flex flex-wrap gap-2">
          <a
            href={`${STOREFRONT_URL}/contact`}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-visible:shadow-focus inline-flex h-10 items-center justify-center gap-2 rounded-md border border-neutral-300 px-4 text-base font-medium text-neutral-900 hover:bg-neutral-50 focus-visible:outline-none dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            {m.viewContactPage}
          </a>
          {saveButton}
        </div>
      </div>

      <Callout className="mb-6">{m.howItWorks}</Callout>

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{m.supportTitle}</CardTitle>
            <CardDescription>{m.supportHint}</CardDescription>
          </CardHeader>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label={m.email}
              type="email"
              dir="ltr"
              autoComplete="off"
              maxLength={STORE_CONTACT_LIMITS.email}
              value={draft.email}
              helperText={m.emailHint}
              errorText={problemOf('email') ? m.invalidEmail : undefined}
              onChange={(event) => setField('email', event.target.value)}
            />
            <Input
              label={m.phone}
              type="tel"
              dir="ltr"
              autoComplete="off"
              maxLength={24}
              value={draft.phone}
              helperText={phoneHelper(draft.phone, m.phoneHint, m)}
              errorText={problemOf('phone') ? m.invalidPhone : undefined}
              onChange={(event) => setField('phone', event.target.value)}
            />
            <div className="flex flex-col gap-2">
              <Input
                label={m.whatsapp}
                type="tel"
                dir="ltr"
                autoComplete="off"
                maxLength={24}
                value={draft.whatsapp}
                helperText={phoneHelper(draft.whatsapp, m.whatsappHint, m)}
                errorText={problemOf('whatsapp') ? m.invalidPhone : undefined}
                onChange={(event) => setField('whatsapp', event.target.value)}
              />
              {draft.phone.trim() !== '' &&
                draft.phone.trim() !== draft.whatsapp.trim() && (
                  <div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setField('whatsapp', draft.phone)}
                    >
                      {m.sameAsPhone}
                    </Button>
                  </div>
                )}
            </div>
            <Input
              label={m.address}
              dir="auto"
              maxLength={STORE_CONTACT_LIMITS.address}
              value={draft.address}
              helperText={m.addressHint}
              onChange={(event) => setField('address', event.target.value)}
            />
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{m.socialsTitle}</CardTitle>
            <CardDescription>{m.socialsHint}</CardDescription>
          </CardHeader>
          {draft.socials.length === 0 ? (
            <Text size="sm" muted>
              {m.noSocials}
            </Text>
          ) : (
            <ol className="flex flex-col gap-3">
              {draft.socials.map((link, index) => (
                <li key={link.key}>
                  <SocialRow
                    link={link}
                    index={index}
                    count={draft.socials.length}
                    taken={
                      new Set(
                        draft.socials
                          .filter((_, at) => at !== index)
                          .map((other) => other.platform),
                      )
                    }
                    problem={problemOf(`socials.${index}`)}
                    onChange={(changed) => setLink(index, changed)}
                    onMove={(by) => moveLink(index, by)}
                    onRemove={() => removeLink(index)}
                    m={m}
                  />
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              disabled={!freePlatform}
              onClick={addLink}
            >
              {m.addSocial}
            </Button>
            {!freePlatform && (
              <Text size="sm" muted>
                {m.allSocialsAdded}
              </Text>
            )}
          </div>
        </Card>
      </div>

      {isDirty && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur md:ms-64 dark:border-neutral-800 dark:bg-neutral-900/95">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Text size="sm">{m.unsavedChanges}</Text>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setDraft(toDraft(saved));
                  setTriedToSave(false);
                }}
              >
                {m.discardChanges}
              </Button>
              {saveButton}
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

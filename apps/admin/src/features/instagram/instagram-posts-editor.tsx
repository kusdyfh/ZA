'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ExternalLink, ImagePlus, Play, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  Input,
  Text,
  useToast,
} from '@za/ui';
import { commonMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';
import {
  instagramImageUrl,
  useAddInstagramPostMutation,
  useRemoveInstagramPostMutation,
  type InstagramPost,
} from './api';
import { instagramMessages } from './messages';

const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

/** The same rules as the API's. */
const PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const PICTURE_MAX_BYTES = 10 * 1024 * 1024;

/** The Instagram page: add a post, and see or remove those on the homepage. */
export function InstagramPostsEditor({ posts }: { posts: InstagramPost[] }) {
  return (
    <div className="flex flex-col gap-6">
      <AddPost />
      <ShownPosts posts={posts} />
    </div>
  );
}

/** A chosen file's address for a preview, released when it changes. */
function usePreviewUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

function AddPost() {
  const m = useMessages(instagramMessages);
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const add = useAddInstagramPostMutation();
  const pictureId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [picture, setPicture] = useState<File | null>(null);
  const [link, setLink] = useState('');
  const [pictureProblem, setPictureProblem] = useState<string | null>(null);
  const [linkProblem, setLinkProblem] = useState<string | null>(null);
  const preview = usePreviewUrl(picture);

  function choose(file: File) {
    const problem = !PICTURE_TYPES.includes(file.type)
      ? m.pictureType
      : file.size > PICTURE_MAX_BYTES
        ? m.pictureTooBig
        : null;
    setPictureProblem(problem);
    setPicture(problem ? null : file);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pasted = link.trim();
    setPictureProblem(picture ? null : (pictureProblem ?? m.pictureRequired));
    setLinkProblem(pasted ? null : m.linkRequired);
    if (!picture || !pasted) return;
    try {
      await add.mutateAsync({ link: pasted, picture });
      setPicture(null);
      setLink('');
      showToast({ tone: 'success', title: m.added });
    } catch (error) {
      setLinkProblem(describeError(error));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.addTitle}</CardTitle>
        <CardDescription>{m.addHint}</CardDescription>
      </CardHeader>
      <form
        onSubmit={(event) => void onSubmit(event)}
        noValidate
        className="flex flex-col items-start gap-5"
      >
        <div
          role="group"
          aria-labelledby={`${pictureId}-label`}
          aria-describedby={`${pictureId}-hint`}
          className="flex items-center gap-4"
        >
          <span className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- a local file, not yet uploaded
              <img
                src={preview}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <ImagePlus className="h-7 w-7" aria-hidden="true" />
            )}
          </span>
          <div className="flex flex-col items-start gap-1.5">
            <span id={`${pictureId}-label`} className="text-sm font-medium">
              {m.pictureLabel}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInput.current?.click()}
            >
              {picture ? m.changePicture : m.choosePicture}
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept={PICTURE_TYPES.join(',')}
              className="hidden"
              data-testid="instagram-picture-input"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) choose(file);
                event.target.value = '';
              }}
            />
            <span
              id={`${pictureId}-hint`}
              className="text-xs text-neutral-500 dark:text-neutral-400"
            >
              {m.pictureHint}
            </span>
            {pictureProblem ? (
              <span role="alert" className="text-danger-500 text-xs">
                {pictureProblem}
              </span>
            ) : null}
          </div>
        </div>
        <div className="w-full">
          <Input
            label={m.linkLabel}
            helperText={m.linkHint}
            type="url"
            dir="ltr"
            autoComplete="off"
            maxLength={500}
            placeholder="https://www.instagram.com/p/…"
            value={link}
            errorText={linkProblem ?? undefined}
            onChange={(event) => {
              setLink(event.target.value);
              setLinkProblem(null);
            }}
          />
        </div>
        <Button
          type="submit"
          isLoading={add.isPending}
          leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          {m.add}
        </Button>
      </form>
    </Card>
  );
}

function ShownPosts({ posts }: { posts: InstagramPost[] }) {
  const m = useMessages(instagramMessages);
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const remove = useRemoveInstagramPostMutation();
  const [removing, setRemoving] = useState<InstagramPost | null>(null);

  async function onRemove(post: InstagramPost) {
    try {
      await remove.mutateAsync(post.id);
      setRemoving(null);
      showToast({ tone: 'success', title: m.removed });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotRemove,
        description: describeError(error),
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.shownTitle(posts.length)}</CardTitle>
        <CardDescription>{m.shownHint}</CardDescription>
      </CardHeader>
      {posts.length === 0 ? (
        <Text size="sm" muted>
          {m.noPosts}
        </Text>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {posts.map((post, index) => (
            <li key={post.id} className="flex flex-col gap-2">
              <a
                href={post.permalink}
                target="_blank"
                rel="noopener noreferrer"
                className="focus-visible:shadow-focus relative block aspect-square overflow-hidden rounded-md bg-neutral-100 focus-visible:outline-none dark:bg-neutral-800"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- a stored picture the API serves as is */}
                <img
                  src={instagramImageUrl(post)}
                  alt={m.post(index + 1)}
                  className="h-full w-full object-cover"
                />
                {post.isVideo ? (
                  <span className="absolute end-2 top-2 rounded-full bg-neutral-900/60 p-1.5 text-white">
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="sr-only">{m.video}</span>
                  </span>
                ) : null}
                <span className="sr-only"> {m.opensInstagram}</span>
              </a>
              <Button
                variant="outline"
                size="sm"
                aria-label={m.removePost(index + 1)}
                leadingIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                onClick={() => setRemoving(post)}
              >
                {m.remove}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <a
          href={`${STOREFRONT_URL}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-visible:shadow-focus inline-flex h-8 items-center justify-center gap-2 rounded-md border border-neutral-300 px-3 text-sm font-medium text-neutral-900 hover:bg-neutral-50 focus-visible:outline-none dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          {m.viewHomepage}
        </a>
      </div>

      <Dialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={m.removeTitle}
        description={m.removeConfirm}
        footer={
          <>
            <Button variant="outline" onClick={() => setRemoving(null)}>
              {common.actions.cancel}
            </Button>
            <Button
              variant="destructive"
              isLoading={remove.isPending}
              onClick={() => {
                if (removing) void onRemove(removing);
              }}
            >
              {m.remove}
            </Button>
          </>
        }
      />
    </Card>
  );
}

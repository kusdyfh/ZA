'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { Crosshair, Expand, Maximize } from 'lucide-react';
import { Button, Dialog, Spinner } from '@za/ui';
import { cn, type InstagramFraming } from '@za/shared';
import { isSameFraming } from '@/components/photo-framing/framing-math';
import { FramingStage } from '@/components/photo-framing/framing-stage';
import { photoFramingMessages } from '@/components/photo-framing/messages';
import { ZoomControl } from '@/components/photo-framing/zoom-control';
import { commonMessages, useMessages } from '@/lib/i18n';
import { INSTAGRAM_SQUARE_COLOUR, InstagramPicture } from './instagram-picture';
import { instagramMessages } from './messages';
import { pictureFramingRules, type PictureSize } from './picture-framing';

/** A picture and how it sits in its square: null fills the square from its middle. */
interface EditedPicture {
  src: string;
  framing: InstagramFraming | null;
}

interface PictureFramingDialogProps {
  /** Null keeps the dialog closed. */
  picture: EditedPicture | null;
  saveLabel: string;
  isSaving?: boolean;
  onClose: () => void;
  onSave: (framing: InstagramFraming) => void;
}

/**
 * Moves and zooms an Instagram picture until the right part of it is in the
 * homepage's square (client request, Dec 2026), with the same tools as a
 * product's photos.
 */
export function PictureFramingDialog({
  picture,
  onClose,
  ...rest
}: PictureFramingDialogProps) {
  const m = useMessages(instagramMessages).framing;
  return (
    <Dialog
      open={picture !== null}
      onClose={onClose}
      title={m.title}
      description={m.description}
      size="lg"
    >
      {picture && (
        <PictureEditor
          key={picture.src}
          picture={picture}
          onClose={onClose}
          {...rest}
        />
      )}
    </Dialog>
  );
}

type EditorProps = PictureFramingDialogProps & { picture: EditedPicture };

/** How far a picture may move and zoom depends on its shape, so its size comes first. */
function PictureEditor(props: EditorProps) {
  const m = useMessages(instagramMessages).framing;
  const size = usePictureSize(props.picture.src);
  if (size === 'loading' || size === 'failed') {
    return (
      <div className="flex min-h-[17rem] items-center justify-center">
        {size === 'loading' ? (
          <Spinner />
        ) : (
          <p role="alert" className="text-danger-500 text-sm">
            {m.couldNotLoad}
          </p>
        )}
      </div>
    );
  }
  return <SizedPictureEditor {...props} size={size} />;
}

function usePictureSize(src: string): PictureSize | 'loading' | 'failed' {
  const [size, setSize] = useState<PictureSize | 'loading' | 'failed'>(
    'loading',
  );
  useEffect(() => {
    const image = new Image();
    image.onload = () =>
      setSize({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => setSize('failed');
    image.src = src;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);
  return size;
}

function SizedPictureEditor({
  picture,
  size,
  saveLabel,
  isSaving = false,
  onClose,
  onSave,
}: EditorProps & { size: PictureSize }) {
  const m = useMessages(instagramMessages).framing;
  const tools = useMessages(photoFramingMessages);
  const common = useMessages(commonMessages);
  const helpId = useId();
  const rules = useMemo(() => pictureFramingRules(size), [size]);
  const [framing, setFraming] = useState<InstagramFraming>(() =>
    rules.clamp(picture.framing ?? rules.fill),
  );

  return (
    <>
      {/* The rest of the window (title, description, buttons) stays in view. */}
      <div className="-mx-1 max-h-[calc(100dvh-17rem)] overflow-y-auto p-1 sm:max-h-[calc(100dvh-14rem)]">
        <div className="grid gap-5 sm:grid-cols-[17rem_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-[17rem]">
            <FramingStage
              framing={framing}
              rules={rules}
              onChange={setFraming}
              label={m.stage}
              describedBy={helpId}
              // Outlined, so the square's edges show around a white picture too.
              className={cn(
                'aspect-square ring-1 ring-neutral-900/10 dark:ring-white/10',
                INSTAGRAM_SQUARE_COLOUR,
              )}
            >
              <InstagramPicture src={picture.src} alt="" framing={framing} />
            </FramingStage>
          </div>
          <div className="flex flex-col gap-4">
            <ZoomControl
              framing={framing}
              rules={rules}
              onChange={setFraming}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                leadingIcon={<Expand className="h-4 w-4" aria-hidden="true" />}
                disabled={isSameFraming(framing, rules.fill)}
                onClick={() => setFraming(rules.fill)}
              >
                {m.fill}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                leadingIcon={
                  <Maximize className="h-4 w-4" aria-hidden="true" />
                }
                disabled={isSameFraming(framing, rules.whole)}
                onClick={() => setFraming(rules.whole)}
              >
                {tools.whole}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                leadingIcon={
                  <Crosshair className="h-4 w-4" aria-hidden="true" />
                }
                disabled={framing.offsetX === 0 && framing.offsetY === 0}
                onClick={() =>
                  setFraming({ ...framing, offsetX: 0, offsetY: 0 })
                }
              >
                {tools.centre}
              </Button>
            </div>
            <p
              id={helpId}
              className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400"
            >
              {tools.help}
            </p>
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={onClose}>
          {common.actions.cancel}
        </Button>
        <Button
          type="button"
          isLoading={isSaving}
          onClick={() => onSave(framing)}
        >
          {saveLabel}
        </Button>
      </div>
    </>
  );
}

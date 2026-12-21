import type { ComponentType } from 'react';
import {
  AtSign,
  Facebook,
  Ghost,
  Instagram,
  Music2,
  Send,
  Youtube,
} from 'lucide-react';
import type { SocialPlatform } from '@za/shared';

interface IconProps {
  className?: string;
}

/** X's mark, drawn in the same line style as the other icons. */
function XMark({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 4h4.5L20 20h-4.5z" />
      <path d="M20 4l-6.7 7.6M10.7 12.4 4 20" />
    </svg>
  );
}

/** WhatsApp's mark — a chat bubble around a phone — in the same line style. */
export function WhatsAppIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3.5 20.5l1.4-4.1a8.5 8.5 0 1 1 3.2 2.9z" />
      <path
        transform="translate(7.2 7.2) scale(0.4)"
        strokeWidth={4.5}
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
      />
    </svg>
  );
}

const ICONS: Record<SocialPlatform, ComponentType<IconProps>> = {
  instagram: Instagram,
  tiktok: Music2,
  facebook: Facebook,
  snapchat: Ghost,
  x: XMark,
  youtube: Youtube,
  telegram: Send,
  threads: AtSign,
};

/** The icon of a social network, for links that name the network in words too. */
export function SocialIcon({
  platform,
  className,
}: IconProps & { platform: SocialPlatform }) {
  const Icon = ICONS[platform];
  return <Icon className={className} aria-hidden="true" />;
}

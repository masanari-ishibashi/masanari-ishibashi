import type { EntryType } from '@/data/types';

// Per-type presentation. Class names resolve against the colors declared in
// tailwind.config.js + global.css (so they follow light/dark automatically).
export const TYPE_META: Record<
  EntryType,
  {
    label: string;
    emoji: string;
    /** text/icon color class */
    fg: string;
    /** soft chip / accent background class */
    softBg: string;
    /** thin left border accent for cards */
    border: string;
    /** solid dot background */
    dot: string;
  }
> = {
  kindness: {
    label: '善行',
    emoji: '🌱',
    fg: 'text-kindness',
    softBg: 'bg-kindness-soft',
    border: 'border-l-kindness',
    dot: 'bg-kindness',
  },
  gratitude: {
    label: '感謝',
    emoji: '🙏',
    fg: 'text-gratitude',
    softBg: 'bg-gratitude-soft',
    border: 'border-l-gratitude',
    dot: 'bg-gratitude',
  },
  gift: {
    label: 'プレゼント',
    emoji: '🎁',
    fg: 'text-gift',
    softBg: 'bg-gift-soft',
    border: 'border-l-gift',
    dot: 'bg-gift',
  },
};

export const DIRECTION_LABEL: Record<'did' | 'received', string> = {
  did: '自分がした',
  received: '受け取った・感じた',
};

// Compact variant for segmented controls, where three options share one row.
export const DIRECTION_SHORT_LABEL: Record<'did' | 'received', string> = {
  did: '自分がした',
  received: '受け取った',
};

// A small, friendly palette for the optional emoji picker.
export const EMOJI_CHOICES = [
  '🌱', '🙏', '🎁', '☕️', '🌼', '😊', '💌', '🍪',
  '🤝', '🌈', '✨', '📚', '🚲', '🧹', '🍵', '🫶',
];

import { IOffer } from '../services/api';

export interface ICategoryMeta {
  label: string;
  icon: string;
}

export const CATEGORY_META: Record<IOffer['category'], ICategoryMeta> = {
  TECH: { label: 'Tecnologia', icon: 'laptop-outline' },
  HOME: { label: 'Casa', icon: 'home-outline' },
  SMARTPHONES: { label: 'Smartphones', icon: 'phone-portrait-outline' },
  AUDIO: { label: 'Áudio', icon: 'headset-outline' },
  BEAUTY: { label: 'Beleza', icon: 'sparkles-outline' },
  OTHER: { label: 'Outros', icon: 'grid-outline' },
};

export const CATEGORIES: Array<{ slug: IOffer['category']; label: string; icon: string }> =
  (Object.keys(CATEGORY_META) as IOffer['category'][]).map((slug) => ({
    slug,
    ...CATEGORY_META[slug],
  }));

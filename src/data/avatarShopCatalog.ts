import { AvatarConfig } from '../types';

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  skinColor: '#F3C6A5',
  hairStyle: 'spiky',
  hairColor: '#1E293B',
  outfit: 'hoodie',
  outfitColor: '#49C5FF',
  accessory: 'none',
  bgColor: '#0E2544',
  expression: 'happy',
};

export interface AvatarOption {
  id: string;
  itemKey: string;
  labelAr: string;
  labelEn: string;
  cost: number;
  value?: string;
}

export interface ShopGiftOrBoostItem {
  id: string;
  category: 'gift' | 'motivation';
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  accent: string;
  effectType: 'gift' | 'streak_freeze' | 'double_xp' | 'mystery_box';
}

export const SKIN_TONES: AvatarOption[] = [
  { id: 'skin_fair', itemKey: 'skin_fair', labelAr: 'فاتح دافئ', labelEn: 'Warm Fair', cost: 0, value: '#FAD7C0' },
  { id: 'skin_peach', itemKey: 'skin_peach', labelAr: 'قمحي فاتح', labelEn: 'Light Peach', cost: 0, value: '#F3C6A5' },
  { id: 'skin_olive', itemKey: 'skin_olive', labelAr: 'قمحي مصري', labelEn: 'Golden Olive', cost: 0, value: '#DDA97E' },
  { id: 'skin_bronze', itemKey: 'skin_bronze', labelAr: 'أسمر برونزي', labelEn: 'Warm Bronze', cost: 0, value: '#B57B52' },
  { id: 'skin_deep', itemKey: 'skin_deep', labelAr: 'بني داكن', labelEn: 'Deep Umber', cost: 0, value: '#7A4C32' },
];

export const HAIR_STYLES: AvatarOption[] = [
  { id: 'spiky', itemKey: 'hair_spiky', labelAr: 'شعر شائك عصري', labelEn: 'Spiky', cost: 0 },
  { id: 'bob', itemKey: 'hair_bob', labelAr: 'قصة قصيرة ناعمة', labelEn: 'Classic Bob', cost: 0 },
  { id: 'hijab', itemKey: 'hair_hijab', labelAr: 'حجاب أنيق', labelEn: 'Hijab Wrap', cost: 0 },
  { id: 'curly', itemKey: 'hair_curly', labelAr: 'شعر كيرلي كثيف', labelEn: 'Curly Afro', cost: 40 },
  { id: 'wavy', itemKey: 'hair_wavy', labelAr: 'شعر مموج', labelEn: 'Wavy Flow', cost: 60 },
  { id: 'fade', itemKey: 'hair_fade', labelAr: 'قصة رياضية Fade', labelEn: 'Sharp Fade', cost: 80 },
  { id: 'long', itemKey: 'hair_long', labelAr: 'شعر طويل منسدل', labelEn: 'Long Waves', cost: 90 },
  { id: 'bun', itemKey: 'hair_bun', labelAr: 'كعكة علوية أنيقة', labelEn: 'Top Bun', cost: 110 },
];

export const HAIR_COLORS: AvatarOption[] = [
  { id: 'hc_black', itemKey: 'hc_black', labelAr: 'أسود داكن', labelEn: 'Jet Black', cost: 0, value: '#1E293B' },
  { id: 'hc_brown', itemKey: 'hc_brown', labelAr: 'بني كستنائي', labelEn: 'Chestnut', cost: 0, value: '#5C3A21' },
  { id: 'hc_amber', itemKey: 'hc_amber', labelAr: 'أشقر ذهبي', labelEn: 'Golden Blonde', cost: 50, value: '#EAB308' },
  { id: 'hc_cyan', itemKey: 'hc_cyan', labelAr: 'أزرق سماوي نيون', labelEn: 'Electric Cyan', cost: 90, value: '#49C5FF' },
  { id: 'hc_violet', itemKey: 'hc_violet', labelAr: 'بنفسجي ملكي', labelEn: 'Royal Violet', cost: 120, value: '#9B83FF' },
  { id: 'hc_lime', itemKey: 'hc_lime', labelAr: 'أخضر دولينجو', labelEn: 'Champion Lime', cost: 150, value: '#B7F36B' },
];

export const OUTFITS: AvatarOption[] = [
  { id: 'hoodie', itemKey: 'outfit_hoodie', labelAr: 'هودي المذاكرة', labelEn: 'Study Hoodie', cost: 0 },
  { id: 'tee', itemKey: 'outfit_tee', labelAr: 'تيشيرت رياضي', labelEn: 'Casual Tee', cost: 0 },
  { id: 'varsity', itemKey: 'outfit_varsity', labelAr: 'جاكيت الأبطال', labelEn: 'Varsity Jacket', cost: 75 },
  { id: 'labcoat', itemKey: 'outfit_labcoat', labelAr: 'بالطو العلوم والطب', labelEn: 'Science Lab Coat', cost: 120 },
  { id: 'astronaut', itemKey: 'outfit_astronaut', labelAr: 'بدلة رائد الفضاء', labelEn: 'Space Suit', cost: 200 },
  { id: 'royal_cape', itemKey: 'outfit_royal_cape', labelAr: 'عباءة العبقري الملكية', labelEn: 'Royal Genius Cape', cost: 300 },
];

export const OUTFIT_COLORS: AvatarOption[] = [
  { id: 'oc_cyan', itemKey: 'oc_cyan', labelAr: 'أزرق سماوي', labelEn: 'Sky Cyan', cost: 0, value: '#49C5FF' },
  { id: 'oc_lime', itemKey: 'oc_lime', labelAr: 'أخضر ليموني', labelEn: 'Lime Boost', cost: 0, value: '#84CC16' },
  { id: 'oc_violet', itemKey: 'oc_violet', labelAr: 'بنفسجي', labelEn: 'Violet', cost: 0, value: '#9B83FF' },
  { id: 'oc_rose', itemKey: 'oc_rose', labelAr: 'وردي حماسي', labelEn: 'Coral Rose', cost: 0, value: '#FF648E' },
  { id: 'oc_gold', itemKey: 'oc_gold', labelAr: 'ذهبي', labelEn: 'Gold', cost: 60, value: '#F59E0B' },
];

export const ACCESSORIES: AvatarOption[] = [
  { id: 'none', itemKey: 'acc_none', labelAr: 'بدون إكسسوار', labelEn: 'None', cost: 0 },
  { id: 'glasses', itemKey: 'acc_glasses', labelAr: 'نظارة ذكاء كلاسيك', labelEn: 'Smart Glasses', cost: 50 },
  { id: 'headphones', itemKey: 'acc_headphones', labelAr: 'سماعات التركيز', labelEn: 'Focus Headphones', cost: 90 },
  { id: 'visor', itemKey: 'acc_visor', labelAr: 'نظارة المستقبل Neon', labelEn: 'Neon Visor', cost: 140 },
  { id: 'crown', itemKey: 'acc_crown', labelAr: 'تاج الأوائل الذهبي', labelEn: 'Champion Crown', cost: 250 },
];

export const AVATAR_BACKGROUNDS: AvatarOption[] = [
  { id: 'bg_navy', itemKey: 'bg_navy', labelAr: 'ليلي عميق', labelEn: 'Deep Navy', cost: 0, value: '#0E2544' },
  { id: 'bg_teal', itemKey: 'bg_teal', labelAr: 'أكوا مشرق', labelEn: 'Aqua Glow', cost: 0, value: '#0D3B4C' },
  { id: 'bg_violet', itemKey: 'bg_violet', labelAr: 'بنفسجي كوني', labelEn: 'Cosmic Violet', cost: 40, value: '#2E1A47' },
  { id: 'bg_emerald', itemKey: 'bg_emerald', labelAr: 'زمردي حماسي', labelEn: 'Emerald Spark', cost: 60, value: '#12382B' },
];

export const GIFTS_AND_MOTIVATION_ITEMS: ShopGiftOrBoostItem[] = [
  {
    id: 'boost_streak_freeze',
    category: 'motivation',
    titleAr: 'درع حماية السلسلة (Streak Freeze)',
    titleEn: 'Streak Freeze Shield',
    descAr: 'يحمي سلسلة التزامك تلقائياً ليوم كامل إذا فاتتك المذاكرة، تماماً مثل دولينجو.',
    descEn: 'Automatically protects your study streak for a missed day, just like Duolingo.',
    cost: 120,
    accent: '#49C5FF',
    effectType: 'streak_freeze',
  },
  {
    id: 'boost_double_xp',
    category: 'motivation',
    titleAr: 'مضاعف الحماسة 2x XP (ساعة كاملة)',
    titleEn: '2x XP Motivation Boost (1 Hour)',
    descAr: 'يضاعف نقاط XP التي تكسبها من المهام وجلسات التركيز لمدة 60 دقيقة.',
    descEn: 'Doubles every XP reward from tasks and Pomodoro sessions for 60 minutes.',
    cost: 80,
    accent: '#B7F36B',
    effectType: 'double_xp',
  },
  {
    id: 'gift_mystery_box',
    category: 'gift',
    titleAr: 'صندوق الهدايا المفاجئ',
    titleEn: 'Mystery Study Gift Box',
    descAr: 'افتح الهدية لتربح درع حماية السلسلة أو مضاعف 2x XP أو وساماً نادراً!',
    descEn: 'Open this mystery gift to unlock a Streak Freeze, 2x XP boost, or rare collectible!',
    cost: 100,
    accent: '#FF648E',
    effectType: 'mystery_box',
  },
  {
    id: 'gift_owl_companion',
    category: 'gift',
    titleAr: 'رفيق المذاكرة الذكي',
    titleEn: 'Wise Study Owl Gift',
    descAr: 'هدية تذكارية مميزة تُعرض في ملفك الشخصي وتمنحك شارة الحماسة.',
    descEn: 'Collectible wise owl mascot showcased on your student profile.',
    cost: 90,
    accent: '#74E5ED',
    effectType: 'gift',
  },
  {
    id: 'gift_golden_trophy',
    category: 'gift',
    titleAr: 'كأس بطل التفوق الذهبي',
    titleEn: 'Golden Achiever Trophy',
    descAr: 'هدية تكريمية لإنجازاتك الدراسية المتواصلة، تزين صفحتك الشخصية.',
    descEn: 'Prestige golden trophy celebrating consistent study milestones.',
    cost: 160,
    accent: '#F59E0B',
    effectType: 'gift',
  },
  {
    id: 'gift_diamond_star',
    category: 'gift',
    titleAr: 'نجمة المذاكرة الماسية',
    titleEn: 'Diamond Focus Star',
    descAr: 'أندر هدية تحفيزية في متجر ZAKER لطلاب القمة.',
    descEn: 'The rarest motivational gem gift in ZAKER for top learners.',
    cost: 240,
    accent: '#9B83FF',
    effectType: 'gift',
  },
];

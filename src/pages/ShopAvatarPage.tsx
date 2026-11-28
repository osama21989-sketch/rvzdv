import React, { useState } from 'react';
import {
  Check,
  Flame,
  Gift,
  Lock,
  Shirt,
  Shield,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AvatarConfig } from '../types';
import { DuolingoAvatar } from '../components/DuolingoAvatar';
import {
  ACCESSORIES,
  AVATAR_BACKGROUNDS,
  DEFAULT_AVATAR_CONFIG,
  GIFTS_AND_MOTIVATION_ITEMS,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFITS,
  OUTFIT_COLORS,
  SKIN_TONES,
  AvatarOption,
  ShopGiftOrBoostItem,
} from '../data/avatarShopCatalog';

export const ShopAvatarPage: React.FC = () => {
  const {
    user,
    language,
    availableXp,
    updateAvatarConfig,
    spendXpAndBuy,
    notifyToast,
  } = useApp();

  const isAr = language === 'ar';
  const [activeTab, setActiveTab] = useState<'avatar' | 'gifts' | 'motivation'>('avatar');
  const [busyId, setBusyId] = useState('');

  const currentAvatar: AvatarConfig = {
    ...DEFAULT_AVATAR_CONFIG,
    ...(user?.avatarConfig || {}),
  };

  const unlockedSet = new Set(Array.isArray(user?.unlockedItems) ? user.unlockedItems : []);
  const giftsSet = new Set(Array.isArray(user?.giftsOwned) ? user.giftsOwned : []);
  const doubleXpActive = (user?.doubleXpUntil || 0) > Date.now();
  const doubleXpMinsLeft = doubleXpActive
    ? Math.max(1, Math.ceil(((user?.doubleXpUntil || 0) - Date.now()) / 60000))
    : 0;

  const isItemUnlocked = (opt: AvatarOption) => opt.cost === 0 || unlockedSet.has(opt.itemKey);

  const handleSelectAvatarPart = async (
    field: keyof AvatarConfig,
    value: string,
    opt: AvatarOption
  ) => {
    const nextConfig: AvatarConfig = { ...currentAvatar, [field]: value };
    if (isItemUnlocked(opt)) {
      try {
        await updateAvatarConfig(nextConfig);
        notifyToast('success', isAr ? 'تم تحديث شخصيتك!' : 'Avatar updated!');
      } catch (err) {
        notifyToast('error', err instanceof Error ? err.message : String(err));
      }
      return;
    }

    if (availableXp < opt.cost) {
      notifyToast(
        'error',
        isAr
          ? `تحتاج إلى ${opt.cost} XP لفتح "${opt.labelAr}"`
          : `You need ${opt.cost} XP to unlock "${opt.labelEn}"`
      );
      return;
    }

    setBusyId(opt.itemKey);
    try {
      await spendXpAndBuy({
        cost: opt.cost,
        unlockItemKey: opt.itemKey,
        avatarConfig: nextConfig,
      });
      notifyToast(
        'success',
        isAr
          ? `مبروك! اشتريت وركّبت "${opt.labelAr}" (-${opt.cost} XP)`
          : `Unlocked & equipped "${opt.labelEn}" (-${opt.cost} XP)`
      );
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyId('');
    }
  };

  const handleBuyGiftOrBoost = async (item: ShopGiftOrBoostItem) => {
    if (item.effectType === 'gift' && giftsSet.has(item.id)) {
      notifyToast('info', isAr ? 'هذه الهدية موجودة بالفعل في مجموعتك!' : 'Already in your collection!');
      return;
    }
    if (availableXp < item.cost) {
      notifyToast(
        'error',
        isAr ? `رصيدك المتاح (${availableXp} XP) لا يكفي.` : `Not enough XP (${availableXp} XP available).`
      );
      return;
    }

    setBusyId(item.id);
    try {
      if (item.effectType === 'streak_freeze') {
        await spendXpAndBuy({ cost: item.cost, addStreakFreeze: 1 });
        notifyToast('success', isAr ? 'تم شراء درع حماية السلسلة!' : 'Streak Freeze added!');
      } else if (item.effectType === 'double_xp') {
        await spendXpAndBuy({ cost: item.cost, doubleXpMinutes: 60 });
        notifyToast('success', isAr ? 'تم تفعيل مضاعف الحماسة 2x XP لمدة ساعة!' : '2x XP activated for 60 min!');
      } else if (item.effectType === 'mystery_box') {
        const winFreeze = Math.random() >= 0.45;
        await spendXpAndBuy({
          cost: item.cost,
          giftId: item.id,
          addStreakFreeze: winFreeze ? 1 : 0,
          doubleXpMinutes: winFreeze ? 0 : 45,
        });
        notifyToast(
          'success',
          winFreeze
            ? isAr
              ? 'مفاجأة الصندوق: ربحت درع حماية السلسلة!'
              : 'Mystery Box: You won a Streak Freeze!'
            : isAr
              ? 'مفاجأة الصندوق: ربحت مضاعف 2x XP لمدة 45 دقيقة!'
              : 'Mystery Box: You won 45m of 2x XP!'
        );
      } else {
        await spendXpAndBuy({ cost: item.cost, giftId: item.id });
        notifyToast(
          'success',
          isAr ? `تمت إضافة "${item.titleAr}" لهداياك!` : `Added "${item.titleEn}" to your gifts!`
        );
      }
    } catch (err) {
      notifyToast('error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header + Spendable XP Balance */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <DuolingoAvatar
            config={currentAvatar}
            size={84}
            className="rounded-3xl border-2 border-[#49C5FF]/50 shadow-lg shrink-0"
          />
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold">
              {isAr ? 'استوديو الشخصية ومتجر الحماسة والأزياء' : 'Avatar Studio & XP Shop'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-300 mt-1">
              {isAr
                ? 'صمّم شخصيتك مثل دولينجو (الشعر، الأزياء، الإكسسوارات) وأنفق نقاط XP في الهدايا ودروع الحماسة!'
                : 'Customize your character hair, outfits & accessories and spend XP on gifts and streak boosts!'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="glass-subtle rounded-2xl px-4 py-2.5 text-center">
            <p className="text-[11px] text-slate-400 font-semibold">
              {isAr ? 'رصيد XP المتاح للشراء' : 'Spendable XP'}
            </p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-[#B7F36B]">
              {availableXp} XP
            </p>
          </div>

          <div className="glass-subtle rounded-2xl px-4 py-2.5 text-center">
            <p className="text-[11px] text-slate-400 font-semibold">
              {isAr ? 'دروع السلسلة' : 'Streak Freezes'}
            </p>
            <p className="text-xl font-extrabold font-mono tabular-nums text-[#49C5FF] flex items-center justify-center gap-1">
              <Shield className="w-4 h-4" />
              <span>{user?.streakFreezes || 0}</span>
            </p>
          </div>

          {doubleXpActive && (
            <div className="rounded-2xl px-3.5 py-2.5 bg-[#B7F36B]/15 border border-[#B7F36B]/45 text-[#B7F36B] text-xs font-extrabold flex items-center gap-1.5">
              <Zap className="w-4 h-4" />
              <span>2x XP ({doubleXpMinsLeft}m)</span>
            </div>
          )}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-3 p-1.5 rounded-2xl glass-card gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('avatar')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer min-h-[44px] ${
            activeTab === 'avatar' ? 'btn-primary-glow' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Shirt className="w-4 h-4 shrink-0" />
          <span className="truncate">{isAr ? 'الأزياء والشعر' : 'Outfits & Hair'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('gifts')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer min-h-[44px] ${
            activeTab === 'gifts' ? 'btn-secondary-glow' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Gift className="w-4 h-4 shrink-0" />
          <span className="truncate">{isAr ? 'خانة الهدايا' : 'Gifts'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('motivation')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer min-h-[44px] ${
            activeTab === 'motivation' ? 'btn-primary-glow' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Flame className="w-4 h-4 shrink-0" />
          <span className="truncate">{isAr ? 'خانة الحماسة' : 'Motivation'}</span>
        </button>
      </div>

      {/* TAB 1: Duolingo-style Avatar & Outfits Customizer */}
      {activeTab === 'avatar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live Character Stage */}
          <div className="lg:col-span-4 glass-card rounded-3xl p-6 flex flex-col items-center text-center gap-4 lg:sticky lg:top-6">
            <DuolingoAvatar
              config={currentAvatar}
              size={180}
              className="rounded-3xl border-2 border-[#49C5FF]/40 shadow-2xl"
            />
            <div>
              <h2 className="text-lg font-extrabold flex items-center justify-center gap-2">
                <User className="w-4 h-4 text-[#49C5FF]" />
                <span>{user?.name}</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {isAr
                  ? 'اضغط على أي تسريحة شعر أو زي لتجربتها وشرائها بالـ XP'
                  : 'Tap any hairstyle, outfit, or accessory to unlock & equip'}
              </p>
            </div>
          </div>

          {/* Options Columns */}
          <div className="lg:col-span-8 space-y-5">
            {/* Hair Style */}
            <div className="glass-card rounded-3xl p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-[#74E5ED]">
                {isAr ? '1. تسريحة الشعر (ركّب الشعر)' : '1. Hairstyle'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {HAIR_STYLES.map((opt) => {
                  const unlocked = isItemUnlocked(opt);
                  const active = currentAvatar.hairStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={busyId === opt.itemKey}
                      onClick={() => handleSelectAvatarPart('hairStyle', opt.id, opt)}
                      className={`p-3 rounded-2xl text-xs font-bold flex flex-col items-start gap-1.5 transition cursor-pointer border min-h-[68px] ${
                        active
                          ? 'btn-primary-glow border-transparent'
                          : 'glass-subtle border-white/10 hover:bg-white/15'
                      }`}
                    >
                      <span className="line-clamp-1">{isAr ? opt.labelAr : opt.labelEn}</span>
                      <span className="text-[11px] font-mono tabular-nums inline-flex items-center gap-1 opacity-90">
                        {active ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{isAr ? 'مُركّب' : 'Equipped'}</span>
                          </>
                        ) : unlocked ? (
                          <span>{isAr ? 'متاح مجاناً' : 'Unlocked'}</span>
                        ) : (
                          <>
                            <Lock className="w-3 h-3 text-[#B7F36B]" />
                            <span className="text-[#B7F36B]">{opt.cost} XP</span>
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Hair Colors */}
              <div className="pt-2 space-y-2">
                <p className="text-xs font-bold text-slate-400">
                  {isAr ? 'لون الشعر:' : 'Hair Color:'}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {HAIR_COLORS.map((opt) => {
                    const unlocked = isItemUnlocked(opt);
                    const active = currentAvatar.hairColor === opt.value;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={busyId === opt.itemKey}
                        onClick={() =>
                          handleSelectAvatarPart('hairColor', opt.value || '#1E293B', opt)
                        }
                        className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer border transition ${
                          active
                            ? 'border-[#49C5FF] bg-[#49C5FF]/20'
                            : 'glass-subtle border-white/10 hover:bg-white/15'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                          style={{ backgroundColor: opt.value }}
                        />
                        <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                        {!unlocked && (
                          <span className="font-mono text-[10px] text-[#B7F36B]">
                            {opt.cost} XP
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Skin Tone & Background */}
            <div className="glass-card rounded-3xl p-5 space-y-4">
              <h3 className="text-sm font-extrabold text-[#74E5ED]">
                {isAr ? '2. لون البشرة والخلفية' : '2. Skin Tone & Backdrop'}
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {SKIN_TONES.map((opt) => {
                  const active = currentAvatar.skinColor === opt.value;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleSelectAvatarPart('skinColor', opt.value || '#F3C6A5', opt)
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer border ${
                        active
                          ? 'border-[#B7F36B] bg-[#B7F36B]/15'
                          : 'glass-subtle border-white/10 hover:bg-white/15'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                        style={{ backgroundColor: opt.value }}
                      />
                      <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {AVATAR_BACKGROUNDS.map((opt) => {
                  const unlocked = isItemUnlocked(opt);
                  const active = currentAvatar.bgColor === opt.value;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleSelectAvatarPart('bgColor', opt.value || '#0E2544', opt)
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer border ${
                        active
                          ? 'border-[#49C5FF] bg-[#49C5FF]/20'
                          : 'glass-subtle border-white/10 hover:bg-white/15'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-md border border-white/40 shrink-0"
                        style={{ backgroundColor: opt.value }}
                      />
                      <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                      {!unlocked && (
                        <span className="font-mono text-[10px] text-[#B7F36B]">
                          {opt.cost} XP
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Outfits */}
            <div className="glass-card rounded-3xl p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-[#74E5ED]">
                {isAr ? '3. الأزياء والملابس' : '3. Outfits & Costumes'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {OUTFITS.map((opt) => {
                  const unlocked = isItemUnlocked(opt);
                  const active = currentAvatar.outfit === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={busyId === opt.itemKey}
                      onClick={() => handleSelectAvatarPart('outfit', opt.id, opt)}
                      className={`p-3.5 rounded-2xl text-xs font-bold flex flex-col items-start gap-1.5 transition cursor-pointer border min-h-[70px] ${
                        active
                          ? 'btn-secondary-glow border-transparent'
                          : 'glass-subtle border-white/10 hover:bg-white/15'
                      }`}
                    >
                      <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                      <span className="text-[11px] font-mono tabular-nums inline-flex items-center gap-1">
                        {active ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{isAr ? 'مُرتدى' : 'Equipped'}</span>
                          </>
                        ) : unlocked ? (
                          <span>{isAr ? 'مفتوح' : 'Unlocked'}</span>
                        ) : (
                          <>
                            <Lock className="w-3 h-3 text-[#B7F36B]" />
                            <span className="text-[#B7F36B]">{opt.cost} XP</span>
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                {OUTFIT_COLORS.map((opt) => {
                  const unlocked = isItemUnlocked(opt);
                  const active = currentAvatar.outfitColor === opt.value;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleSelectAvatarPart('outfitColor', opt.value || '#49C5FF', opt)
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer border ${
                        active
                          ? 'border-[#49C5FF] bg-[#49C5FF]/20'
                          : 'glass-subtle border-white/10 hover:bg-white/15'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                        style={{ backgroundColor: opt.value }}
                      />
                      <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                      {!unlocked && (
                        <span className="font-mono text-[10px] text-[#B7F36B]">
                          {opt.cost} XP
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accessories */}
            <div className="glass-card rounded-3xl p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-[#74E5ED]">
                {isAr ? '4. الإكسسوارات والنظارات والتاج' : '4. Accessories & Crowns'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {ACCESSORIES.map((opt) => {
                  const unlocked = isItemUnlocked(opt);
                  const active = currentAvatar.accessory === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={busyId === opt.itemKey}
                      onClick={() => handleSelectAvatarPart('accessory', opt.id, opt)}
                      className={`p-3.5 rounded-2xl text-xs font-bold flex flex-col items-start gap-1.5 transition cursor-pointer border min-h-[68px] ${
                        active
                          ? 'btn-primary-glow border-transparent'
                          : 'glass-subtle border-white/10 hover:bg-white/15'
                      }`}
                    >
                      <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                      <span className="text-[11px] font-mono tabular-nums inline-flex items-center gap-1">
                        {active ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{isAr ? 'مُركّب' : 'Equipped'}</span>
                          </>
                        ) : unlocked ? (
                          <span>{isAr ? 'متاح' : 'Unlocked'}</span>
                        ) : (
                          <>
                            <Lock className="w-3 h-3 text-[#B7F36B]" />
                            <span className="text-[#B7F36B]">{opt.cost} XP</span>
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2 & TAB 3: Gifts & Motivation XP Shop */}
      {(activeTab === 'gifts' || activeTab === 'motivation') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GIFTS_AND_MOTIVATION_ITEMS.filter((item) =>
            activeTab === 'gifts'
              ? item.category === 'gift'
              : item.category === 'motivation'
          ).map((item) => {
            const ownedGift = item.effectType === 'gift' && giftsSet.has(item.id);
            const canAfford = availableXp >= item.cost;
            return (
              <div
                key={item.id}
                className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 border border-white/10"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="p-3 rounded-2xl shrink-0"
                      style={{ backgroundColor: `${item.accent}22`, color: item.accent }}
                    >
                      {item.effectType === 'streak_freeze' ? (
                        <Shield className="w-6 h-6" />
                      ) : item.effectType === 'double_xp' ? (
                        <Zap className="w-6 h-6" />
                      ) : (
                        <Gift className="w-6 h-6" />
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-sm font-extrabold text-[#B7F36B]">
                      {item.cost} XP
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold">
                    {isAr ? item.titleAr : item.titleEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-300 leading-relaxed">
                    {isAr ? item.descAr : item.descEn}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyId === item.id || ownedGift || !canAfford}
                  onClick={() => handleBuyGiftOrBoost(item)}
                  className={`w-full py-3 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition min-h-[46px] ${
                    ownedGift
                      ? 'glass-subtle text-[#B7F36B] cursor-default'
                      : canAfford
                        ? 'btn-primary-glow cursor-pointer'
                        : 'glass-subtle text-slate-400 opacity-70 cursor-not-allowed'
                  }`}
                >
                  {ownedGift ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{isAr ? 'مُقتناة في مجموعتك' : 'Owned in Collection'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {canAfford
                          ? isAr
                            ? `شراء الآن بـ ${item.cost} XP`
                            : `Buy Now for ${item.cost} XP`
                          : isAr
                            ? `تحتاج ${item.cost - availableXp} XP إضافية`
                            : `Need ${item.cost - availableXp} more XP`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

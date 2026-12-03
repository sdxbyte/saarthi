import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Bell,
  Bookmark,
  Calculator,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  DollarSign,
  Eye,
  EyeOff,
  Flame,
  Landmark,
  Pause,
  PhoneCall,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBasket,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import himalayanHeroImg from '../../assets/images/saarthi_himalayan_hero_1795643294663.jpg';
import { useGlobalTime } from '../../context/GlobalTimeContext';
import { useSyncAuth } from '../../context/SyncAuthContext';
import { useOptionalRadioAudio } from '../../context/RadioAudioContext';
import { RadioStation } from '../../types/sajiloTypes';
import {
  DASHBOARD_LAYOUT_SYNC_ID,
  DASHBOARD_WIDGET_CATALOG,
  DashboardPreferences,
  DashboardWidgetId,
  DEFAULT_WIDGET_ORDER,
  decodeDashboardPrefsFromSync,
  encodeDashboardPrefsForSync,
  loadLocalDashboardPreferences,
  loadRecentModules,
  RecentModuleEntry,
  saveLocalDashboardPreferences,
} from '../../services/dashboardPrefsService';
import { isNativeAndroidShell } from '../../utils/apiClient';
import { triggerHaptic } from '../../utils/appFeedback';
import { liveSyncEngine } from '../../utils/liveSyncEngine';
import { useOptionalTheme } from '../../context/ThemeContext';
import { PullToRefreshContainer } from './PullToRefreshContainer';
import { Button, Card, EmptyState, SectionHeader } from '../ui';

interface EditorialHomeViewProps {
  currentLang: 'en' | 'ne';
  onNavigateTab: (tab: string) => void;
  onOpenSearch?: () => void;
  onOpenAccount?: () => void;
}

interface LiveHighlightState {
  loading: boolean;
  forexText: string;
  forexMeta: string;
  goldText: string;
  goldMeta: string;
  fuelText: string;
  nepseText: string;
  nepseMeta: string;
  ipoCountText: string;
  notices: Array<{ title: string; source: string; url?: string; date?: string }>;
}

function getKathmanduGreeting(isNe: boolean, timeZone: string = 'Asia/Kathmandu'): string {
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: false,
      timeZone,
    }).format(new Date());
    const parsedHr = Number.parseInt(hourStr, 10);
    const hr = Number.isFinite(parsedHr) ? parsedHr % 24 : 12;
    if (hr < 12) return isNe ? 'शुभ बिहानी' : 'Good Morning';
    if (hr < 17) return isNe ? 'शुभ दिउँसो' : 'Good Afternoon';
    return isNe ? 'शुभ साँझ' : 'Good Evening';
  } catch {
    return isNe ? 'नमस्ते' : 'Namaste';
  }
}

export const EditorialHomeView: React.FC<EditorialHomeViewProps> = ({
  currentLang,
  onNavigateTab,
  onOpenSearch,
  onOpenAccount,
}) => {
  const { timeState } = useGlobalTime();
  const {
    userProfile,
    savedItems,
    keeperItems,
    conflicts,
    syncStatus,
    toggleSavedItem,
    upsertSavedItemRecord,
  } = useSyncAuth();
  const {
    currentStation,
    isPlaying: isRadioPlaying,
    isLoading: isRadioLoading,
    playStation,
    togglePlay,
  } = useOptionalRadioAudio();

  const { resolvedTheme } = useOptionalTheme();
  const isNe = currentLang === 'ne';
  const isNativeApk = isNativeAndroidShell();

  const [prefs, setPrefs] = useState<DashboardPreferences>(() => loadLocalDashboardPreferences());
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [recentModules, setRecentModules] = useState<RecentModuleEntry[]>(() => loadRecentModules());
  const [radioStations, setRadioStations] = useState<RadioStation[]>([]);
  const [isRefreshingAll, setIsRefreshingAll] = useState(false);

  // Sync dashboard preferences from cloud savedItems if newer
  useEffect(() => {
    const cloudPrefRecord = savedItems.find((s) => s.id === DASHBOARD_LAYOUT_SYNC_ID);
    if (!cloudPrefRecord) return;
    const decoded = decodeDashboardPrefsFromSync(cloudPrefRecord.tags, cloudPrefRecord.subtitle);
    if (decoded && decoded.updatedAtIso > prefs.updatedAtIso) {
      setPrefs(saveLocalDashboardPreferences(decoded));
    }
  }, [savedItems, prefs.updatedAtIso]);

  useEffect(() => {
    setRecentModules(loadRecentModules());
  }, []);

  const persistDashboardPrefs = (next: DashboardPreferences) => {
    const savedLocal = saveLocalDashboardPreferences(next);
    setPrefs(savedLocal);
    const encoded = encodeDashboardPrefsForSync(savedLocal);
    if (upsertSavedItemRecord) {
      void upsertSavedItemRecord({
        id: DASHBOARD_LAYOUT_SYNC_ID,
        kind: 'note',
        targetId: 'dashboard-layout',
        title: 'SAARTHI Dashboard Layout Preferences',
        subtitle: encoded.subtitle,
        tags: encoded.tags,
        pinned: false,
      });
    }
  };

  const moveWidget = (id: DashboardWidgetId, direction: 'up' | 'down') => {
    const idx = prefs.widgetOrder.indexOf(id);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= prefs.widgetOrder.length) return;
    const nextOrder = [...prefs.widgetOrder];
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);
    persistDashboardPrefs({ ...prefs, widgetOrder: nextOrder });
  };

  const toggleWidgetVisibility = (id: DashboardWidgetId) => {
    const hidden = prefs.hiddenWidgets.includes(id)
      ? prefs.hiddenWidgets.filter((w) => w !== id)
      : [...prefs.hiddenWidgets, id];
    persistDashboardPrefs({ ...prefs, hiddenWidgets: hidden });
  };

  const resetDefaultLayout = () => {
    persistDashboardPrefs({
      widgetOrder: [...DEFAULT_WIDGET_ORDER],
      hiddenWidgets: [],
      updatedAtIso: new Date().toISOString(),
    });
  };

  const [liveState, setLiveState] = useState<LiveHighlightState>({
    loading: true,
    forexText: isNe ? 'राष्ट्र बैंक दर लोड हुँदैछ...' : 'Loading NRB official rates...',
    forexMeta: 'Nepal Rastra Bank',
    goldText: isNe ? 'सुनचाँदी दर लोड हुँदैछ...' : 'Loading bullion rates...',
    goldMeta: 'FENEGOSIDA',
    fuelText: isNe ? 'इन्धन मूल्य जाँच हुँदैछ...' : 'Loading NOC fuel tariff...',
    nepseText: isNe ? 'नेप्से तथ्याङ्क लोड हुँदैछ...' : 'Loading NEPSE feed...',
    nepseMeta: 'Nepal Stock Exchange',
    ipoCountText: isNe ? 'आइपिओ विवरण जाँच हुँदैछ...' : 'Checking CDSC IPO pipeline...',
    notices: [],
  });

  const loadOfficialFeeds = useCallback(async () => {
    try {
      const [forexRes, metalsRes, fuelRes, nepseRes, ipoRes, newsRes, radioRes] =
        await Promise.allSettled([
          fetch('/api/live/forex').then((r) => (r.ok ? r.json() : null)),
          fetch('/api/live/metals').then((r) => (r.ok ? r.json() : null)),
          fetch('/api/live/fuel').then((r) => (r.ok ? r.json() : null)),
          fetch('/api/live/nepse').then((r) => (r.ok ? r.json() : null)),
          fetch('/api/live/nepse/ipo').then((r) => (r.ok ? r.json() : null)),
          fetch('/api/live/news').then((r) => (r.ok ? r.json() : null)),
          isNativeApk
            ? fetch('/api/live/radio-stations').then((r) => (r.ok ? r.json() : null))
            : Promise.resolve(null),
        ]);

      const unavailable = 'Official data is currently unavailable.';

      // 1. NRB Forex (never invent values)
      let forexText = unavailable;
      let forexMeta = 'Nepal Rastra Bank (NRB)';
      if (forexRes.status === 'fulfilled' && forexRes.value?.data) {
        const rates = Array.isArray(forexRes.value.data)
          ? forexRes.value.data
          : forexRes.value.data?.rates || [];
        const usd = rates.find(
          (r: any) => String(r.code || r.currency?.iso3 || '').toUpperCase() === 'USD'
        );
        if (usd && (usd.buy || usd.sell)) {
          forexText = `USD ${usd.buy} / ${usd.sell}`;
          forexMeta = forexRes.value.dataSource || forexMeta;
        }
      }

      // 2. Bullion Metals (never invent values)
      let goldText = unavailable;
      let goldMeta = 'FENEGOSIDA';
      if (metalsRes.status === 'fulfilled' && metalsRes.value?.data) {
        const items = Array.isArray(metalsRes.value.data)
          ? metalsRes.value.data
          : metalsRes.value.data?.rates || [];
        const fineGold = items.find(
          (m: any) =>
            m.id === 'fine-gold-24k' ||
            /fine\s*gold|hallmark|chapawal|chhapawal/i.test(String(m.categoryEn || m.item || m.name || ''))
        );
        const tolaVal = fineGold?.nprPerTola ?? fineGold?.perTola;
        if (fineGold && tolaVal) {
          goldText = `NPR ${Number(tolaVal).toLocaleString()} / tola`;
          goldMeta = metalsRes.value.dataSource || goldMeta;
        }
      }

      // 2b. NOC Fuel Tariff
      let fuelText = unavailable;
      if (fuelRes.status === 'fulfilled' && fuelRes.value) {
        const fuelItems = Array.isArray(fuelRes.value.tariffs)
          ? fuelRes.value.tariffs
          : Array.isArray(fuelRes.value.data)
          ? fuelRes.value.data
          : [];
        const petrol = fuelItems.find((f: any) =>
          /petrol/i.test(String(f.itemEn || f.item || ''))
        );
        if (petrol && petrol.priceNpr) {
          fuelText = `Petrol NPR ${Number(petrol.priceNpr).toFixed(2)}/${petrol.unitEn || petrol.unit || 'L'}`;
        }
      }

      // 3. NEPSE Market (never invent values)
      let nepseText = unavailable;
      let nepseMeta = 'Nepal Stock Exchange (NEPSE)';
      if (nepseRes.status === 'fulfilled' && nepseRes.value?.data) {
        const idx = nepseRes.value.data?.index || nepseRes.value.data?.indices?.[0];
        if (idx && typeof idx.value === 'number') {
          const sign = (idx.pChange ?? 0) >= 0 ? '+' : '';
          nepseText = `${idx.value.toFixed(2)} (${sign}${Number(idx.pChange ?? 0).toFixed(2)}%)`;
          nepseMeta = nepseRes.value.dataSource || nepseMeta;
        }
      }

      // 4. IPO Pipeline count
      let ipoCountText = unavailable;
      if (ipoRes.status === 'fulfilled' && ipoRes.value?.data) {
        const ipos = Array.isArray(ipoRes.value.data)
          ? ipoRes.value.data
          : ipoRes.value.data?.ipos || [];
        const openIpos = ipos.filter(
          (i: any) => String(i.status || '').toLowerCase() === 'open'
        );
        ipoCountText =
          ipos.length > 0
            ? `${openIpos.length} open / ${ipos.length} tracked`
            : 'No active IPO entries';
      }

      // 5. Public notices / market headlines
      const notices: Array<{ title: string; source: string; url?: string; date?: string }> = [];
      if (newsRes.status === 'fulfilled' && newsRes.value?.data) {
        const articles = Array.isArray(newsRes.value.data)
          ? newsRes.value.data
          : newsRes.value.data?.articles || [];
        for (const art of articles.slice(0, 5)) {
          const title = isNe
            ? art?.headlineNp || art?.headlineEn || art?.title
            : art?.headlineEn || art?.headlineNp || art?.title;
          if (title) {
            notices.push({
              title,
              source: art.sourceName || art.source || art.publisher || 'Verified Feed',
              url: art.sourceUrl || art.url,
              date: art.publishedAtBs || art.publishedAtAd || art.publishedAt || art.date,
            });
          }
        }
      }

      // 6. Radio Stations (for instant 1-tap Home companion in APK)
      if (
        radioRes.status === 'fulfilled' &&
        radioRes.value?.stations &&
        Array.isArray(radioRes.value.stations)
      ) {
        setRadioStations(radioRes.value.stations.slice(0, 4));
      }

      setLiveState({
        loading: false,
        forexText,
        forexMeta,
        goldText,
        goldMeta,
        fuelText,
        nepseText,
        nepseMeta,
        ipoCountText,
        notices,
      });
    } catch {
      setLiveState((prev) => ({
        ...prev,
        loading: false,
        forexText: 'Official data is currently unavailable.',
        goldText: 'Official data is currently unavailable.',
        fuelText: 'Official data is currently unavailable.',
        nepseText: 'Official data is currently unavailable.',
        ipoCountText: 'Official data is currently unavailable.',
      }));
    }
  }, [isNativeApk, isNe]);

  useEffect(() => {
    void loadOfficialFeeds();
  }, [loadOfficialFeeds]);

  const handleRefreshAll = async () => {
    triggerHaptic('medium');
    setIsRefreshingAll(true);
    try {
      await Promise.allSettled([loadOfficialFeeds(), liveSyncEngine.syncNow(true)]);
    } finally {
      setIsRefreshingAll(false);
    }
  };

  const navigateWithHaptic = (tab: string) => {
    triggerHaptic('light');
    onNavigateTab(tab);
  };

  // Derive genuine notifications (upcoming expiry alerts + sync conflicts)
  const notifications = useMemo(() => {
    const items: Array<{ id: string; kind: 'warning' | 'info'; title: string; detail: string; targetTab: string }> = [];
    if (conflicts.length > 0) {
      items.push({
        id: 'sync-conflict',
        kind: 'warning',
        title: isNe
          ? `${conflicts.length} सिङ्क द्वन्द्व समाधान गर्न बाँकी`
          : `${conflicts.length} sync conflict(s) require review`,
        detail: isNe
          ? 'हेडरको सिङ्क बटन थिचेर सुरक्षित संस्करण छान्नुहोस्।'
          : 'Tap the Sync status badge in header or Account to resolve safely.',
        targetTab: 'account',
      });
    }
    const nowMs = Date.now();
    for (const k of keeperItems) {
      if (!k.expiryDateAd) continue;
      const diffDays = Math.ceil((new Date(k.expiryDateAd).getTime() - nowMs) / 86400000);
      if (diffDays <= (k.remindDaysBefore ?? 30) && diffDays >= -7) {
        items.push({
          id: `keeper-${k.id}`,
          kind: diffDays <= 7 ? 'warning' : 'info',
          title: `${k.title}`,
          detail:
            diffDays < 0
              ? isNe
                ? `${Math.abs(diffDays)} दिन अघि म्याद सकियो`
                : `Expired ${Math.abs(diffDays)} day(s) ago (${k.expiryDateAd})`
              : isNe
              ? `${diffDays} दिन बाँकी (${k.expiryDateAd})`
              : `Due in ${diffDays} day(s) (${k.expiryDateAd})`,
          targetTab: 'expiry',
        });
      }
    }
    if (!userProfile.isLoggedIn && keeperItems.length > 0) {
      items.push({
        id: 'cloud-backup-hint',
        kind: 'info',
        title: isNe ? 'क्लाउड सिङ्क सक्रिय गर्नुहोस्' : 'Enable cross-device cloud sync',
        detail: isNe
          ? 'तपाईँका म्याद रिमाइन्डर वेब र एन्ड्रोइडमा साझा गर्न गुगलबाट साइन इन गर्नुहोस्।'
          : 'Sign in with Google to sync your expiry reminders across Web and Android.',
        targetTab: 'account',
      });
    }
    return items.slice(0, 6);
  }, [conflicts.length, isNe, keeperItems, userProfile.isLoggedIn]);

  // Visible saved items excluding internal dashboard layout metadata record
  const userShortcuts = useMemo(
    () => savedItems.filter((item) => item.id !== DASHBOARD_LAYOUT_SYNC_ID),
    [savedItems]
  );

  const appLauncherTiles = [
    {
      id: 'nepse',
      label: isNe ? 'नेप्से/IPO' : 'NEPSE',
      icon: TrendingUp,
      tone: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      id: 'forex',
      label: isNe ? 'विदेशी मुद्रा' : 'Forex',
      icon: DollarSign,
      tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      id: 'gold',
      label: isNe ? 'सुन/इन्धन' : 'Gold/Fuel',
      icon: Coins,
      tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      id: 'calendar',
      label: isNe ? 'पात्रो' : 'BS Patro',
      icon: Calendar,
      tone: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    },
    {
      id: 'expiry',
      label: isNe ? 'म्याद' : 'Expiry',
      icon: Clock,
      tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
      badge: keeperItems.length > 0 ? String(keeperItems.length) : undefined,
    },
    {
      id: 'bluebook',
      label: isNe ? 'ब्लुबुक' : 'Bluebook',
      icon: Car,
      tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    },
    {
      id: 'tax',
      label: isNe ? 'आयकर' : 'IRD Tax',
      icon: Landmark,
      tone: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    },
    {
      id: 'emi',
      label: isNe ? 'ई.एम.आई.' : 'Loan EMI',
      icon: Calculator,
      tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    },
    {
      id: 'sajilo',
      label: isNe ? 'FM रेडियो' : 'FM Radio',
      icon: Radio,
      tone: 'bg-pink-50 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400',
    },
    {
      id: 'sajilo',
      keyId: 'kalimati',
      label: isNe ? 'कालिमाटी' : 'Kalimati',
      icon: ShoppingBasket,
      tone: 'bg-lime-50 text-lime-700 dark:bg-lime-950/60 dark:text-lime-400',
    },
    {
      id: 'loksewa',
      label: isNe ? 'लोक सेवा' : 'Lok Sewa',
      icon: Compass,
      tone: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
    },
    {
      id: 'services',
      label: isNe ? 'हेल्पलाइन' : 'Civic/SOS',
      icon: PhoneCall,
      tone: 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400',
    },
  ];

  const frequentServices = [
    {
      id: 'nepse',
      title: isNe ? 'नेप्से र आइपिओ' : 'NEPSE & IPO Suite',
      category: isNe ? 'वित्त · सेयर बजार' : 'Finance · Capital Market',
      source: liveState.nepseMeta,
      highlight: liveState.loading ? (isNe ? 'सिङ्क हुँदैछ...' : 'Syncing feed...') : liveState.nepseText,
      icon: TrendingUp,
    },
    {
      id: 'forex',
      title: isNe ? 'विदेशी मुद्रा दर (NRB)' : 'Nepal Forex Rates',
      category: isNe ? 'वित्त · विनिमय दर' : 'Finance · Currency',
      source: liveState.forexMeta,
      highlight: liveState.loading ? (isNe ? 'सिङ्क हुँदैछ...' : 'Syncing feed...') : liveState.forexText,
      icon: DollarSign,
    },
    {
      id: 'gold',
      title: isNe ? 'सुन, चाँदी र इन्धन' : 'Gold, Silver & Fuel',
      category: isNe ? 'वित्त · वस्तु दर' : 'Finance · Commodities',
      source: liveState.goldMeta,
      highlight: liveState.loading ? (isNe ? 'सिङ्क हुँदैछ...' : 'Syncing feed...') : liveState.goldText,
      icon: Coins,
    },
    {
      id: 'calendar',
      title: isNe ? 'विक्रम संवत् पात्रो' : 'BS / AD Calendar',
      category: isNe ? 'औजार · तिथि र बिदा' : 'Tools · Date & Tithi',
      source: 'Nepal Panchanga',
      highlight: isNe ? timeState.bsFormattedNp : timeState.bsFormattedEn,
      icon: Calendar,
    },
    {
      id: 'bluebook',
      title: isNe ? 'ब्लुबुक र सवारी कर' : 'Bluebook & Vehicle Tax',
      category: isNe ? 'नागरिक · यातायात' : 'Civic · DoTM Transport',
      source: 'Provincial FY 2083/84',
      highlight: isNe ? 'दुई र चार पाङ्ग्रे कर' : 'Two & Four Wheelers',
      icon: Car,
    },
    {
      id: 'expiry',
      title: isNe ? 'म्याद ट्र्याकर र रिमाइन्डर' : 'Expiry Tracker & Reminders',
      category: isNe ? 'औजार · क्रस-डिभाइस सिङ्क' : 'Tools · Cross-Device Sync',
      source: userProfile.isLoggedIn ? 'Cloud + IndexedDB' : 'Local IndexedDB',
      highlight: isNe
        ? `${keeperItems.length} सक्रिय रिमाइन्डर`
        : `${keeperItems.length} active reminder(s)`,
      icon: Clock,
    },
  ];

  const hiddenWidgetSet = new Set(prefs.hiddenWidgets);
  const hiddenWidgetsList = DASHBOARD_WIDGET_CATALOG.filter((w) => hiddenWidgetSet.has(w.id));

  const renderWidgetControls = (widgetId: DashboardWidgetId, index: number) => {
    if (!isCustomizing) return null;
    const meta = DASHBOARD_WIDGET_CATALOG.find((w) => w.id === widgetId);
    const isHidden = hiddenWidgetSet.has(widgetId);
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs">
        <span className="font-semibold text-[#0B1F3A] dark:text-blue-200">
          {isNe ? meta?.titleNe : meta?.titleEn}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => moveWidget(widgetId, 'up')}
            disabled={index === 0}
            className="min-h-[34px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
            title="Move up"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => moveWidget(widgetId, 'down')}
            disabled={index === prefs.widgetOrder.length - 1}
            className="min-h-[34px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
            title="Move down"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => toggleWidgetVisibility(widgetId)}
            className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
          >
            {isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{isHidden ? (isNe ? 'देखाउनुहोस्' : 'Show') : isNe ? 'लुकाउनुहोस्' : 'Hide'}</span>
          </button>
        </div>
      </div>
    );
  };

  const renderWidget = (widgetId: DashboardWidgetId, index: number) => {
    // On APK, the top Horizontal Snap Live Market Strip already presents live_snapshot prominently
    if (isNativeApk && widgetId === 'live_snapshot' && !isCustomizing) {
      return null;
    }

    const isHidden = hiddenWidgetSet.has(widgetId);
    if (isHidden && !isCustomizing) return null;

    let body: React.ReactNode = null;

    if (widgetId === 'live_snapshot') {
      body = (
        <section className="space-y-3">
          <SectionHeader
            title={isNe ? 'आधिकारिक वित्तीय झलक' : 'Official Market & Rate Snapshot'}
            subtitle={
              isNe
                ? 'प्रमाणित सार्वजनिक स्रोतबाट मात्र (अनुमानित वा नक्कली तथ्याङ्क बिना)'
                : 'Live verified source snapshots (no estimated or synthetic figures)'
            }
            action={
              <button
                type="button"
                onClick={() => navigateWithHaptic('finance')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                {isNe ? 'वित्त केन्द्र →' : 'Finance Hub →'}
              </button>
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => navigateWithHaptic('forex')}
              className="smooth-card p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 hover:border-blue-400/70 dark:hover:border-blue-500/60 text-left cursor-pointer group flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                  {liveState.forexMeta}
                </span>
                <DollarSign className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity" />
              </div>
              <span className="text-sm sm:text-base font-semibold text-[#0B1F3A] dark:text-white font-mono tabular-nums block truncate">
                {liveState.forexText}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateWithHaptic('gold')}
              className="smooth-card p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 hover:border-blue-400/70 dark:hover:border-blue-500/60 text-left cursor-pointer group flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                  {liveState.goldMeta}
                </span>
                <Coins className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity" />
              </div>
              <span className="text-sm sm:text-base font-semibold text-[#0B1F3A] dark:text-white font-mono tabular-nums block truncate">
                {liveState.goldText}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateWithHaptic('nepse')}
              className="smooth-card p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 hover:border-blue-400/70 dark:hover:border-blue-500/60 text-left cursor-pointer group flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                  {liveState.nepseMeta}
                </span>
                <TrendingUp className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity" />
              </div>
              <span className="text-sm sm:text-base font-semibold text-[#0B1F3A] dark:text-white font-mono tabular-nums block truncate">
                {liveState.nepseText}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateWithHaptic('gold')}
              className="smooth-card p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 hover:border-blue-400/70 dark:hover:border-blue-500/60 text-left cursor-pointer group flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 block truncate">
                  NOC · CDSC {isNe ? 'ताजा विवरण' : 'Feed'}
                </span>
                <Flame className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity" />
              </div>
              <span className="text-sm sm:text-base font-semibold text-[#0B1F3A] dark:text-white font-mono tabular-nums block truncate">
                {liveState.fuelText !== 'Official data is currently unavailable.'
                  ? `${liveState.fuelText} · ${liveState.ipoCountText}`
                  : liveState.ipoCountText}
              </span>
            </button>
          </div>
        </section>
      );
    } else if (widgetId === 'personal_shortcuts') {
      body = (
        <section className="space-y-3">
          <SectionHeader
            title={isNe ? 'सुरक्षित सर्टकटहरू' : 'Saved Shortcuts & Watchlist'}
            action={
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {userShortcuts.length} {isNe ? 'सिङ्क गरिएको' : 'synced'}
              </span>
            }
          />
          {userShortcuts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {userShortcuts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateWithHaptic(item.targetId)}
                  className="smooth-card p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0D1525] hover:border-blue-400/70 dark:hover:border-blue-500/60 text-left cursor-pointer flex items-center justify-between gap-2 min-h-[48px] group"
                >
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {item.title}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              ))}
            </div>
          ) : (
            <Card className="p-4 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {isNe
                  ? 'कुनै सर्टकट पिन गरिएको छैन। तलका सेवा कार्डको बुकमार्क आइकन थिचेर छिटो पहुँचमा थप्नुहोस्।'
                  : 'No shortcuts pinned yet. Tap the bookmark icon on any service card below to pin it across devices.'}
              </p>
              <Button variant="secondary" size="sm" onClick={() => navigateWithHaptic('services')}>
                {isNe ? 'सेवाहरू हेर्नुहोस्' : 'Browse Services'}
              </Button>
            </Card>
          )}
        </section>
      );
    } else if (widgetId === 'recent_services') {
      if (recentModules.length === 0 && !isCustomizing) return null;
      body = (
        <section className="space-y-3">
          <SectionHeader
            title={isNe ? 'भर्खरै प्रयोग गरिएका सेवाहरू' : 'Recently Used'}
            subtitle={
              isNe ? 'तपाईँले भर्खरै खोल्नुभएको मोड्युलमा छिटो फर्किनुहोस्।' : 'Jump straight back into your recently visited modules.'
            }
          />
          {recentModules.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {recentModules.map((entry) => (
                <button
                  key={entry.tab}
                  type="button"
                  onClick={() => navigateWithHaptic(entry.tab)}
                  className="smooth-card p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0D1525] hover:border-blue-400/70 dark:hover:border-blue-500/60 text-left cursor-pointer space-y-1 min-h-[48px]"
                >
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span className="truncate">{entry.category}</span>
                  </span>
                  <span className="text-xs font-semibold text-[#0B1F3A] dark:text-white block truncate">
                    {isNe ? entry.titleNe : entry.titleEn}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              title={isNe ? 'अहिलेसम्म कुनै इतिहास छैन' : 'No recent modules yet'}
              description={
                isNe
                  ? 'तपाईँले खोल्नुभएका सेवा र औजारहरू स्वतः यहाँ देखिनेछन्।'
                  : 'Modules you open will appear here automatically for quick access.'
              }
            />
          )}
        </section>
      );
    } else if (widgetId === 'frequent_services') {
      body = (
        <section className="space-y-4">
          <SectionHeader
            title={isNe ? 'धेरै प्रयोग हुने सेवाहरू' : 'Frequently Used Services'}
            subtitle={
              isNe
                ? 'बजार दर, कर तथा ई.एम.आई. हिसाब, पात्रो र सिङ्क गरिएको म्याद ट्र्याकरमा सीधा पहुँच।'
                : 'Direct access to market feeds, tax & EMI calculators, civic directories, and your synced expiry tracker.'
            }
            action={
              <button
                type="button"
                onClick={() => navigateWithHaptic('services')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                {isNe ? 'सबै सेवा →' : 'All Services →'}
              </button>
            }
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {frequentServices.map((svc) => {
              const Icon = svc.icon;
              const isSaved = userShortcuts.some((s) => s.targetId === svc.id);
              return (
                <div
                  key={svc.id}
                  className="smooth-card p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0D1525] hover:border-blue-400/70 dark:hover:border-blue-500/60 flex flex-col justify-between gap-4 shadow-[var(--shadow-card)]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {svc.category} · {svc.source}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          void toggleSavedItem({
                            id: `shortcut-${svc.id}`,
                            kind: 'shortcut',
                            targetId: svc.id,
                            title: svc.title,
                            pinned: !isSaved,
                          });
                        }}
                        className={`smooth-press min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                          isSaved
                            ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`}
                        title={isSaved ? 'Remove shortcut' : 'Pin shortcut'}
                        aria-label={isSaved ? `Unpin ${svc.title}` : `Pin ${svc.title}`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateWithHaptic(svc.id)}
                      className="w-full text-left group cursor-pointer space-y-2"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl bg-blue-50/90 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <h3 className="text-sm sm:text-base font-semibold text-[#0B1F3A] dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                          {svc.title}
                        </h3>
                      </div>
                      <p className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums pl-12 truncate">
                        {svc.highlight}
                      </p>
                    </button>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => navigateWithHaptic(svc.id)}
                      className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer inline-flex items-center gap-1 min-h-[32px] group/open"
                    >
                      <span>{isNe ? 'मोड्युल खोल्नुहोस्' : 'Open Module'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover/open:translate-x-0.5 group-hover/open:-translate-y-0.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      );
    } else if (widgetId === 'civic_tax') {
      body = (
        <section className="space-y-3">
          <SectionHeader
            title={isNe ? 'नागरिक तथा कर सेवाहरू' : 'Civic & Tax Services'}
            action={
              <button
                type="button"
                onClick={() => navigateWithHaptic('services')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                {isNe ? 'सबै सेवा →' : 'All Services →'}
              </button>
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            {[
              {
                tab: 'tax',
                title: isNe ? 'आयकर हिसाब (IRD)' : 'Income Tax Calculator',
                desc: isNe ? 'आ.व. २०८३/८४ एकल तथा दम्पती कर स्ल्याब' : 'IRD FY 2083/84 individual & married slabs',
              },
              {
                tab: 'emi',
                title: isNe ? 'ऋण ई.एम.आई. तालिका' : 'Loan EMI Amortization',
                desc: isNe ? 'मासिक किस्ता तथा ब्याज विवरण' : 'Monthly installment & interest breakdown',
              },
              {
                tab: 'loksewa',
                title: isNe ? 'लोक सेवा र रोजगारी' : 'Lok Sewa & Career Notices',
                desc: isNe ? 'लोक सेवा, शिक्षक सेवा र सूचना' : 'PSC, TSC & public vacancy listings',
              },
              {
                tab: 'devtrack',
                title: isNe ? 'DevTrack परियोजना' : 'DevTrack Projects',
                desc: isNe ? 'राष्ट्रिय पूर्वाधार प्रगति निगरानी' : 'National infrastructure progress monitoring',
              },
            ].map((item) => (
              <button
                key={item.tab}
                type="button"
                onClick={() => navigateWithHaptic(item.tab)}
                className="smooth-card p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0D1525] hover:border-blue-400/70 dark:hover:border-blue-500/60 text-left cursor-pointer space-y-1.5 min-h-[82px] group shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-[#0B1F3A] dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {item.title}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                </div>
                <span className="text-slate-600 dark:text-slate-400 block leading-relaxed">{item.desc}</span>
              </button>
            ))}
          </div>
        </section>
      );
    } else if (widgetId === 'important_notices') {
      body = (
        <Card className="p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-semibold text-[#0B1F3A] dark:text-white">
              {isNe ? 'महत्त्वपूर्ण सार्वजनिक सूचनाहरू' : 'Important Public Notices'}
            </h2>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {isNe ? 'प्रमाणित स्रोत' : 'Verified Feeds'}
            </span>
          </div>

          {liveState.notices.length > 0 ? (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {liveState.notices.map((n, idx) => (
                <li key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 block">
                    {n.source}{n.date ? ` · ${n.date}` : ''}
                  </span>
                  {n.url ? (
                    <a
                      href={n.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 inline-flex items-start gap-1"
                    >
                      <span>{n.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    </a>
                  ) : (
                    <span className="font-medium text-slate-900 dark:text-slate-100 block">{n.title}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {liveState.loading
                ? isNe
                  ? 'प्रमाणित सार्वजनिक सूचना लोड हुँदैछ...'
                  : 'Loading verified public notices...'
                : isNe
                ? 'हाल प्रत्यक्ष सूचना फिड उपलब्ध छैन। आधिकारिक सेवा पोर्टलका लागि सेवा निर्देशिका खोल्नुहोस्।'
                : 'No live public notices available right now. Open Finance or Civic Services for direct source portals.'}
            </p>
          )}
        </Card>
      );
    }

    return (
      <div key={widgetId} className={`space-y-2 ${isHidden ? 'opacity-50' : ''}`}>
        {renderWidgetControls(widgetId, index)}
        {body}
      </div>
    );
  };

  const featuredRadioStation = radioStations[0] || null;

  const content = (
    <div className={`max-w-6xl mx-auto w-full px-3.5 sm:px-8 ${isNativeApk ? 'py-4 sm:py-8 space-y-5' : 'py-6 sm:py-10 space-y-8'} app-screen-transition`}>
      {/* =====================================================================
          NATIVE ANDROID APK: APP-FIRST LAUNCHER HEADER + SWIPE STRIPS + BENTO
          (Replaces website marketing hero banner so APK opens like a native app)
         ===================================================================== */}
      {isNativeApk ? (
        <div className="space-y-4">
          {/* App Command Card */}
          <section className="rounded-2xl bg-[#0B1F3A] dark:bg-[#0F1E36] border border-[#1E3A5F] text-white p-4 sm:p-6 shadow-sm space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-blue-200 truncate">
                  {getKathmanduGreeting(isNe, timeState.timeZoneIana)}
                  {userProfile.isLoggedIn && userProfile.name ? `, ${userProfile.name.split(' ')[0]}` : ''}
                </p>
                <h1 className="text-lg sm:text-2xl font-semibold tracking-tight text-white leading-snug">
                  {isNe ? timeState.bsFormattedNp : timeState.bsFormattedEn}
                </h1>
                <p className="text-[11px] font-mono text-slate-300 tabular-nums truncate">
                  {timeState.time12h} {timeState.tzAbbrev} · {timeState.adDateFormatted} AD
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleRefreshAll()}
                  disabled={isRefreshingAll}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-transform active:scale-95 cursor-pointer disabled:opacity-60"
                  aria-label="Sync live rates and updates"
                  title="Sync now"
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshingAll ? 'animate-spin' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsNotificationsOpen((prev) => !prev);
                  }}
                  className="relative min-h-[40px] min-w-[40px] rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center gap-1 px-2.5 transition-transform active:scale-95 cursor-pointer"
                  aria-label="Open notifications"
                >
                  <Bell className="w-4 h-4" />
                  {notifications.length > 0 && (
                    <span className="font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                      {notifications.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsCustomizing((prev) => !prev);
                  }}
                  className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                    isCustomizing
                      ? 'border-blue-400 bg-blue-600 text-white'
                      : 'border-white/15 bg-white/10 hover:bg-white/20 text-white'
                  }`}
                  aria-label="Customize app home layout"
                  title={isNe ? 'विजेट मिलाउनुहोस्' : 'Customize layout'}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Thumb-friendly native Search Input Bar */}
            {onOpenSearch && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onOpenSearch();
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-left flex items-center gap-2.5 text-xs text-slate-200 transition-transform active:scale-[0.99] cursor-pointer"
              >
                <Search className="w-4 h-4 text-blue-300 shrink-0" />
                <span className="truncate">
                  {isNe
                    ? 'नेप्से, विदेशी मुद्रा, कर, ब्लुबुक, रेडियो खोज्नुहोस्...'
                    : 'Search NEPSE, Forex, Tax, Bluebook, Radio...'}
                </span>
              </button>
            )}
          </section>

          {/* Horizontal Snap Swipeable Live Market Strip */}
          <section aria-label="Live Official Rates Strip" className="-mx-3.5 px-3.5 sm:mx-0 sm:px-0">
            <div className="flex items-stretch gap-2.5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => navigateWithHaptic('forex')}
                className="smooth-card snap-start shrink-0 min-w-[168px] p-3.5 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 text-left cursor-pointer space-y-1"
              >
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <DollarSign className="w-3 h-3 shrink-0" />
                  <span className="truncate">{liveState.forexMeta}</span>
                </span>
                <span className="text-xs font-semibold font-mono tabular-nums text-[#0B1F3A] dark:text-white block truncate">
                  {liveState.forexText}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateWithHaptic('gold')}
                className="smooth-card snap-start shrink-0 min-w-[168px] p-3.5 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 text-left cursor-pointer space-y-1"
              >
                <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Coins className="w-3 h-3 shrink-0" />
                  <span className="truncate">{liveState.goldMeta}</span>
                </span>
                <span className="text-xs font-semibold font-mono tabular-nums text-[#0B1F3A] dark:text-white block truncate">
                  {liveState.goldText}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateWithHaptic('nepse')}
                className="smooth-card snap-start shrink-0 min-w-[168px] p-3.5 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 text-left cursor-pointer space-y-1"
              >
                <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 shrink-0" />
                  <span className="truncate">{liveState.nepseMeta}</span>
                </span>
                <span className="text-xs font-semibold font-mono tabular-nums text-[#0B1F3A] dark:text-white block truncate">
                  {liveState.nepseText}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateWithHaptic('fuel')}
                className="smooth-card snap-start shrink-0 min-w-[168px] p-3.5 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 text-left cursor-pointer space-y-1"
              >
                <span className="text-[10px] font-mono text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <Flame className="w-3 h-3 shrink-0" />
                  <span className="truncate">NOC · CDSC</span>
                </span>
                <span className="text-xs font-semibold font-mono tabular-nums text-[#0B1F3A] dark:text-white block truncate">
                  {liveState.fuelText !== 'Official data is currently unavailable.'
                    ? liveState.fuelText
                    : liveState.ipoCountText}
                </span>
              </button>
            </div>
          </section>

          {/* 4-Column Quick App Launcher Bento Grid */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isNe ? 'द्रुत एप सेवाहरू' : 'Quick App Services'}
              </h2>
              <button
                type="button"
                onClick={() => navigateWithHaptic('tools')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {isNe ? 'सबै औजार →' : 'All Tools →'}
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
              {appLauncherTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.keyId || tile.id}
                    type="button"
                    onClick={() => navigateWithHaptic(tile.id)}
                    className="smooth-card relative min-h-[78px] p-2 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 hover:border-blue-400/70 dark:hover:border-blue-500/60 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer"
                  >
                    {tile.badge && (
                      <span className="absolute top-1.5 right-1.5 text-[10px] font-mono font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                        {tile.badge}
                      </span>
                    )}
                    <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${tile.tone}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 leading-tight truncate max-w-full">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Exclusive Mobile App Companion Strip: Live FM Radio + Expiry Tracker */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* 1-Tap Live Nepali Radio Player */}
            <div className="smooth-card p-3.5 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-[#0B1F3A] dark:text-white block truncate">
                    {currentStation
                      ? isNe
                        ? currentStation.nameNp
                        : currentStation.name
                      : featuredRadioStation
                      ? isNe
                        ? featuredRadioStation.nameNp
                        : featuredRadioStation.name
                      : isNe
                      ? 'नेपाली लाइभ रेडियो'
                      : 'Nepal Live FM Radio'}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 block truncate">
                    {currentStation
                      ? `${currentStation.frequency} · ${isRadioLoading ? 'Connecting...' : isRadioPlaying ? 'Playing Live' : 'Paused'}`
                      : featuredRadioStation
                      ? `${featuredRadioStation.frequency} · 1-Tap Background Stream`
                      : isNe
                      ? 'प्रत्यक्ष एफ.एम. स्ट्रिम सुन्नुहोस्'
                      : 'Stream live stations in background'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {(currentStation || featuredRadioStation) && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      if (currentStation) {
                        togglePlay();
                      } else if (featuredRadioStation) {
                        playStation(featuredRadioStation);
                      }
                    }}
                    className="smooth-press min-h-[40px] min-w-[40px] rounded-xl bg-[#0B1F3A] dark:bg-blue-600 text-white flex items-center justify-center cursor-pointer"
                    aria-label={isRadioPlaying ? 'Pause radio' : 'Play radio'}
                  >
                    {isRadioPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigateWithHaptic('sajilo')}
                  className="smooth-press min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {isNe ? 'स्टेशन' : 'Stations'}
                </button>
              </div>
            </div>

            {/* Expiry Tracker & Sync Readiness Card */}
            <button
              type="button"
              onClick={() => navigateWithHaptic('expiry')}
              className="smooth-card p-3.5 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 hover:border-blue-400/70 dark:hover:border-blue-500/60 flex items-center justify-between gap-3 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-[#0B1F3A] dark:text-white block truncate">
                    {isNe ? 'म्याद ट्र्याकर र रिमाइन्डर' : 'Expiry Tracker & Reminders'}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 block truncate tabular-nums">
                    {keeperItems.length} {isNe ? 'सक्रिय रिमाइन्डर' : 'active reminders'} · {syncStatus}
                  </span>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </section>
        </div>
      ) : (
        /* =====================================================================
           WEBSITE & DESKTOP EDITORIAL HERO BANNER + QUICK LAUNCH DOCK
           ===================================================================== */
        <div className="space-y-6">
          <section className="relative rounded-3xl overflow-hidden border border-[#1E3A5F]/80 bg-[#081529] text-white shadow-[var(--shadow-floating)]">
            <img
              src={himalayanHeroImg}
              alt={isNe ? 'हिमाली शृङ्खला पृष्ठभूमि' : 'Nepal Himalayan peaks at calm dawn'}
              className="absolute inset-0 w-full h-full object-cover object-center opacity-50 pointer-events-none select-none scale-[1.02]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#060E1D]/95 via-[#0B1F3A]/85 to-[#0B1F3A]/55"
            />

            <div className="relative z-10 p-6 sm:p-9 lg:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-4 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-blue-200/90">
                  <span>
                    {userProfile.isLoggedIn
                      ? isNe
                        ? `स्वागत छ, ${userProfile.name}`
                        : `Welcome back, ${userProfile.name}`
                      : getKathmanduGreeting(isNe, timeState.timeZoneIana)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{isNe ? timeState.bsFormattedNp : `${timeState.bsFormattedEn} BS`}</span>
                  <span aria-hidden="true">·</span>
                  <span>{timeState.adDateFormatted} AD</span>
                </div>

                <h1 className="text-2xl sm:text-4xl lg:text-[2.5rem] font-semibold tracking-tight text-white leading-[1.15] [text-wrap:balance]">
                  {isNe
                    ? 'नेपालका आधिकारिक वित्तीय तथ्याङ्क, नागरिक सेवा र सिङ्क गरिएको व्यक्तिगत रेकर्ड।'
                    : 'Authentic financial feeds, civic tools, and synced personal records for Nepal.'}
                </h1>

                <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-xl">
                  {isNe
                    ? 'वेबसाइट, पी.डब्लु.ए. र एन्ड्रोइड ए.पी.के. भरि एउटै खाता, अफलाइन-प्रथम भण्डारण र प्रमाणित सार्वजनिक स्रोतहरू।'
                    : 'One unified account across Website, PWA, and Android APK with offline-first storage and verified public sources.'}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => (onOpenSearch ? onOpenSearch() : navigateWithHaptic('services'))}
                    className="smooth-press min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-blue-950/50 cursor-pointer whitespace-nowrap"
                  >
                    <Search className="w-4 h-4" />
                    <span>{isNe ? 'मोड्युल र सेवा खोज्नुहोस्' : 'Search Modules & Services'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsCustomizing((prev) => !prev)}
                    className={`smooth-press min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap backdrop-blur-md transition-colors ${
                      isCustomizing
                        ? 'border-blue-400 bg-blue-600/30 text-white'
                        : 'border-white/20 bg-white/10 hover:bg-white/15 text-blue-100'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>
                      {isCustomizing
                        ? isNe
                          ? 'सम्पन्न गर्नुहोस्'
                          : 'Done Customizing'
                        : isNe
                        ? 'ड्यासबोर्ड मिलाउनुहोस्'
                        : 'Customize Layout'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsNotificationsOpen((prev) => !prev)}
                    className="smooth-press relative min-h-[44px] min-w-[44px] px-3 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 backdrop-blur-md text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
                    aria-label="Open notifications"
                  >
                    <Bell className="w-4 h-4" />
                    {notifications.length > 0 && (
                      <span className="font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                        {notifications.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Right Column: Translucent Glass Kathmandu Clock & 1-Click Jumps */}
              <div className="hidden lg:flex flex-col justify-between gap-4 w-[280px] shrink-0 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 p-5 shadow-lg">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-blue-200/80 block">
                    {timeState.timeZoneIana === 'Asia/Kathmandu'
                      ? isNe
                        ? 'काठमाडौँ समय (NPT)'
                        : 'Kathmandu Time (NPT)'
                      : `${timeState.countryName} (${timeState.tzAbbrev})`}
                  </span>
                  <div className="text-2xl font-mono font-semibold text-white tabular-nums tracking-tight">
                    {timeState.time12h}
                  </div>
                  <p className="text-xs font-mono text-slate-200/90 tabular-nums">
                    {isNe ? timeState.bsFormattedNp : timeState.bsFormattedEn}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/15 space-y-1.5">
                  {[
                    { tab: 'nepse', label: isNe ? 'नेप्से बजार' : 'NEPSE Market' },
                    { tab: 'expiry', label: isNe ? 'म्याद ट्र्याकर' : 'Expiry Tracker' },
                    { tab: 'services', label: isNe ? 'सेवा निर्देशिका' : 'Services Directory' },
                  ].map((q) => (
                    <button
                      key={q.tab}
                      type="button"
                      onClick={() => navigateWithHaptic(q.tab)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-100 hover:bg-white/15 transition-colors cursor-pointer group"
                    >
                      <span>{q.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-blue-300 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Web Compact Quick Launch Dock */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isNe ? 'द्रुत पहुँच' : 'Quick Launch'}
              </h2>
              <button
                type="button"
                onClick={() => navigateWithHaptic('services')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {isNe ? 'सबै सेवा →' : 'All Services →'}
              </button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2.5">
              {appLauncherTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.keyId || tile.id}
                    type="button"
                    onClick={() => navigateWithHaptic(tile.id)}
                    className="smooth-card relative min-h-[76px] p-2 rounded-2xl bg-white dark:bg-[#0D1525] border border-slate-200/80 dark:border-slate-800/80 hover:border-blue-400/70 dark:hover:border-blue-500/60 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer"
                  >
                    {tile.badge && (
                      <span className="absolute top-1.5 right-1.5 text-[10px] font-mono font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                        {tile.badge}
                      </span>
                    )}
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${tile.tone}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 leading-tight truncate max-w-full">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Notification Inbox Drawer / Panel */}
      {isNotificationsOpen && (
        <Card className="p-4 sm:p-5 space-y-3 border-blue-200 dark:border-blue-900">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>{isNe ? 'सूचना तथा रिमाइन्डर केन्द्र' : 'Notifications & Reminders'}</span>
            </h2>
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {isNe ? 'बन्द गर्नुहोस्' : 'Close'}
            </button>
          </div>

          {notifications.length > 0 ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setIsNotificationsOpen(false);
                    if (n.targetTab === 'account' && onOpenAccount) {
                      onOpenAccount();
                    } else {
                      navigateWithHaptic(n.targetTab);
                    }
                  }}
                  className="w-full py-2.5 flex items-start justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-900/60 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-2.5">
                    {n.kind === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="text-xs font-semibold text-[#0B1F3A] dark:text-white block">
                        {n.title}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 block">
                        {n.detail}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-1" />
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isNe
                ? `कुनै नयाँ चेतावनी छैन। सिङ्क अवस्था: ${syncStatus}।`
                : `All caught up. Current account sync status: ${syncStatus}.`}
            </p>
          )}
        </Card>
      )}

      {/* Customization Toolbar (Add / Restore hidden widgets + Reset) */}
      {isCustomizing && (
        <Card className="p-4 space-y-3 border-blue-300 dark:border-blue-800 bg-blue-50/40 dark:bg-[#0F1E36]/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0B1F3A] dark:text-white">
                {isNe ? 'ड्यासबोर्ड विजेट व्यवस्थापन' : 'Customize Dashboard Widgets'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isNe
                  ? 'विजेट माथि/तल सार्नुहोस् वा लुकाउनुहोस्। यो सेटिङ तपाईँको खातामा सिङ्क हुन्छ।'
                  : 'Reorder or hide sections below. Layout changes save locally and sync across signed-in devices.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={resetDefaultLayout}>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isNe ? 'डिफल्ट राख्नुहोस्' : 'Reset Default'}</span>
              </Button>
              <Button variant="primary" size="sm" onClick={() => setIsCustomizing(false)}>
                <span>{isNe ? 'सम्पन्न' : 'Done'}</span>
              </Button>
            </div>
          </div>

          {hiddenWidgetsList.length > 0 && (
            <div className="pt-2 border-t border-blue-200 dark:border-blue-900 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {isNe ? 'लुकाइएका थप्नुहोस्:' : 'Restore hidden widgets:'}
              </span>
              {hiddenWidgetsList.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => toggleWidgetVisibility(w.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#0B1F3A] dark:text-white hover:border-blue-400 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>{isNe ? w.titleNe : w.titleEn}</span>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Dynamic Ordered Dashboard Widgets */}
      <div className={isNativeApk ? 'space-y-6' : 'space-y-10'}>
        {prefs.widgetOrder.map((widgetId, index) => renderWidget(widgetId, index))}
      </div>
    </div>
  );

  if (isNativeApk) {
    return (
      <PullToRefreshContainer
        onRefresh={handleRefreshAll}
        currentLang={currentLang}
        theme={resolvedTheme}
        lastRefreshedAt={timeState.time12h}
      >
        {content}
      </PullToRefreshContainer>
    );
  }

  return content;
};

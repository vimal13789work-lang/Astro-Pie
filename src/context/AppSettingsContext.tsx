import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CacheNamespace,
  OfflineCacheStats,
  clearOfflineCache,
  getOfflineCacheStats,
} from '../lib/offlineCache';
import {
  UsageAnalyticsStats,
  UsageEventSource,
  loadUsageAnalytics,
  recordUsageAnalyticsEvent,
  resetUsageAnalytics,
} from '../lib/usageAnalytics';

import {
  DEFAULT_HOMEPAGE_CONFIG,
  HomepageBlockConfigItem,
  HomepageBlockId,
  mergeHomepageConfig,
} from '../types/homepageConfig';

export type AppConnectionMode = 'offline' | 'online';

export interface AppConnectionSettings {
  mode: AppConnectionMode;
  /**
   * When in Online mode, if true, cards still will NOT auto-call the API on mount —
   * they only call the API when the user explicitly clicks the card's online fetch button.
   */
  onlineManualOnly: boolean;
}

const STORAGE_APP_SETTINGS_KEY = 'surya_panchang_app_settings_v1';
const STORAGE_HOMEPAGE_CONFIG_KEY = 'surya_panchang_homepage_config_v1';

const DEFAULT_SETTINGS: AppConnectionSettings = {
  mode: 'offline',
  onlineManualOnly: false,
};

function loadAppSettings(): AppConnectionSettings {
  try {
    const raw = localStorage.getItem(STORAGE_APP_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppConnectionSettings>;
    return {
      mode: parsed.mode === 'online' ? 'online' : 'offline',
      onlineManualOnly: Boolean(parsed.onlineManualOnly),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveAppSettings(settings: AppConnectionSettings): void {
  try {
    localStorage.setItem(STORAGE_APP_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function loadHomepageConfig(): HomepageBlockConfigItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_HOMEPAGE_CONFIG_KEY);
    if (!raw) return DEFAULT_HOMEPAGE_CONFIG;
    return mergeHomepageConfig(JSON.parse(raw));
  } catch {
    return DEFAULT_HOMEPAGE_CONFIG;
  }
}

function saveHomepageConfig(config: HomepageBlockConfigItem[]): void {
  try {
    localStorage.setItem(STORAGE_HOMEPAGE_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

interface AppSettingsContextValue {
  settings: AppConnectionSettings;
  isOffline: boolean;
  isOnline: boolean;
  setMode: (mode: AppConnectionMode) => void;
  setOnlineManualOnly: (manualOnly: boolean) => void;
  cacheStats: OfflineCacheStats;
  refreshCacheStats: () => void;
  clearCache: (namespace?: CacheNamespace) => void;
  usageStats: UsageAnalyticsStats;
  trackUsageEvent: (
    namespace: CacheNamespace,
    source: UsageEventSource,
    dedupeKey?: string
  ) => void;
  resetUsageStats: () => void;
  /** Opens the App Settings section from anywhere in the UI */
  onOpenSettings: () => void;
  /** Customizable Homepage configuration (ordered blocks + visibility) */
  homepageConfig: HomepageBlockConfigItem[];
  toggleHomepageBlock: (id: HomepageBlockId) => void;
  reorderHomepageBlocks: (fromIndex: number, toIndex: number) => void;
  moveHomepageBlockByStep: (id: HomepageBlockId, delta: -1 | 1) => void;
  setAllHomepageBlocks: (enabled: boolean) => void;
  applyHomepagePreset: (enabledIdsInOrder: HomepageBlockId[]) => void;
  resetHomepageConfig: () => void;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

interface AppSettingsProviderProps {
  onOpenSettings: () => void;
  children: React.ReactNode;
}

export const AppSettingsProvider: React.FC<AppSettingsProviderProps> = ({
  onOpenSettings,
  children,
}) => {
  const [settings, setSettings] = useState<AppConnectionSettings>(() =>
    loadAppSettings()
  );
  const [homepageConfig, setHomepageConfig] = useState<HomepageBlockConfigItem[]>(
    () => loadHomepageConfig()
  );
  const [cacheStats, setCacheStats] = useState<OfflineCacheStats>(() =>
    getOfflineCacheStats()
  );
  const [usageStats, setUsageStats] = useState<UsageAnalyticsStats>(() =>
    loadUsageAnalytics()
  );

  useEffect(() => {
    saveAppSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveHomepageConfig(homepageConfig);
  }, [homepageConfig]);

  const setMode = useCallback((mode: AppConnectionMode) => {
    setSettings((prev) => ({ ...prev, mode }));
  }, []);

  const setOnlineManualOnly = useCallback((onlineManualOnly: boolean) => {
    setSettings((prev) => ({ ...prev, onlineManualOnly }));
  }, []);

  const refreshCacheStats = useCallback(() => {
    setCacheStats(getOfflineCacheStats());
  }, []);

  const clearCache = useCallback((namespace?: CacheNamespace) => {
    clearOfflineCache(namespace);
    setCacheStats(getOfflineCacheStats());
  }, []);

  const trackUsageEvent = useCallback(
    (namespace: CacheNamespace, source: UsageEventSource, dedupeKey?: string) => {
      const updated = recordUsageAnalyticsEvent(namespace, source, dedupeKey);
      setUsageStats(updated);
    },
    []
  );

  const resetUsageStats = useCallback(() => {
    const empty = resetUsageAnalytics();
    setUsageStats(empty);
  }, []);

  const toggleHomepageBlock = useCallback((id: HomepageBlockId) => {
    setHomepageConfig((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      )
    );
  }, []);

  const reorderHomepageBlocks = useCallback((fromIndex: number, toIndex: number) => {
    setHomepageConfig((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const moveHomepageBlockByStep = useCallback(
    (id: HomepageBlockId, delta: -1 | 1) => {
      setHomepageConfig((prev) => {
        const index = prev.findIndex((item) => item.id === id);
        if (index === -1) return prev;
        const targetIndex = index + delta;
        if (targetIndex < 0 || targetIndex >= prev.length) return prev;
        const next = [...prev];
        const [moved] = next.splice(index, 1);
        next.splice(targetIndex, 0, moved);
        return next;
      });
    },
    []
  );

  const setAllHomepageBlocks = useCallback((enabled: boolean) => {
    setHomepageConfig((prev) => prev.map((item) => ({ ...item, enabled })));
  }, []);

  const applyHomepagePreset = useCallback(
    (enabledIdsInOrder: HomepageBlockId[]) => {
      const presetSet = new Set(enabledIdsInOrder);
      setHomepageConfig((prev) => {
        const prioritized = enabledIdsInOrder.map((id) => ({
          id,
          enabled: true,
        }));
        const remaining = prev
          .filter((item) => !presetSet.has(item.id))
          .map((item) => ({ id: item.id, enabled: false }));
        return [...prioritized, ...remaining];
      });
    },
    []
  );

  const resetHomepageConfig = useCallback(() => {
    setHomepageConfig(DEFAULT_HOMEPAGE_CONFIG.map((item) => ({ ...item })));
  }, []);

  const value = useMemo<AppSettingsContextValue>(
    () => ({
      settings,
      isOffline: settings.mode === 'offline',
      isOnline: settings.mode === 'online',
      setMode,
      setOnlineManualOnly,
      cacheStats,
      refreshCacheStats,
      clearCache,
      usageStats,
      trackUsageEvent,
      resetUsageStats,
      onOpenSettings,
      homepageConfig,
      toggleHomepageBlock,
      reorderHomepageBlocks,
      moveHomepageBlockByStep,
      setAllHomepageBlocks,
      applyHomepagePreset,
      resetHomepageConfig,
    }),
    [
      settings,
      setMode,
      setOnlineManualOnly,
      cacheStats,
      refreshCacheStats,
      clearCache,
      usageStats,
      trackUsageEvent,
      resetUsageStats,
      onOpenSettings,
      homepageConfig,
      toggleHomepageBlock,
      reorderHomepageBlocks,
      moveHomepageBlockByStep,
      setAllHomepageBlocks,
      applyHomepagePreset,
      resetHomepageConfig,
    ]
  );

  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  );
};

export function useAppSettings(): AppSettingsContextValue {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error('useAppSettings must be used inside AppSettingsProvider');
  }
  return ctx;
}

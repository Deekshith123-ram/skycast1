import React, { useState, useEffect, useRef } from 'react';
import { LocationData } from '../types/weather';
import {
  searchLocations,
  ALL_KARNATAKA_DISTRICTS,
  DEFAULT_LOCATION,
  KARNATAKA_DEFAULT_LOCATION,
  reverseGeocodeLocation,
} from '../services/geocodingService';
import { PWAInstallButton } from './PWAInstallButton';
import { Language, TRANSLATIONS } from '../services/languageService';
import {
  Satellite,
  Search,
  MapPin,
  RefreshCw,
  Moon,
  Sun,
  Settings,
  Navigation,
  X,
  Sparkles,
  Check,
} from 'lucide-react';

interface NavbarProps {
  currentLocation: LocationData;
  onSelectLocation: (loc: LocationData) => void;
  onRefresh: () => void;
  isLoading: boolean;
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
  onOpenSettings: () => void;
  onOpenAI?: () => void;
  lang?: Language;
  isVisible?: boolean;
  onReveal?: () => void;
  onSearchFocusChange?: (focused: boolean) => void;
  onHeaderHover?: (hovering: boolean) => void;
  onLocationUnavailable?: (reason: 'denied' | 'unavailable') => void;
  onLocationDetected?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentLocation,
  onSelectLocation,
  onRefresh,
  isLoading,
  theme,
  setTheme,
  onOpenSettings,
  onOpenAI,
  lang = 'en',
  isVisible = true,
  onReveal,
  onSearchFocusChange,
  onHeaderHover,
  onLocationUnavailable,
  onLocationDetected,
}) => {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationData[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const setDropdownOpen = (open: boolean) => {
    setIsDropdownOpen(open);
    onSearchFocusChange?.(open);
  };

  // Debounced search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([KARNATAKA_DEFAULT_LOCATION, ...ALL_KARNATAKA_DISTRICTS.slice(0, 10)]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchLocations(searchQuery);
        setSearchResults(results);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRequestUserLocation = () => {
    if (!navigator.geolocation) {
      console.warn('Geolocation is not supported by this browser/environment.');
      onLocationUnavailable?.('unavailable');
      return;
    }

    setIsLocating(true);
    const onLocationSuccess = async (pos: GeolocationPosition) => {
      setIsLocating(false);
      const lat = Number(pos.coords.latitude.toFixed(4));
      const lon = Number(pos.coords.longitude.toFixed(4));
      try {
        const userLoc = await reverseGeocodeLocation(lat, lon);
        userLoc.latitude = lat;
        userLoc.longitude = lon;
        userLoc.isEstimate = false;
        onSelectLocation(userLoc);
        onLocationDetected?.();
        localStorage.setItem('skycast_location_approved', 'true');
        localStorage.setItem('skycast_user_location', JSON.stringify(userLoc));
      } catch {
        const userLoc: LocationData = {
          id: `custom-coords-${lat.toFixed(3)}`,
          name: lang === 'kn' ? 'ಪ್ರಸ್ತುತ ಸ್ಥಳ' : 'Current Location',
          district: lang === 'kn' ? 'ಪತ್ತೆಯಾದ ಸ್ಥಳ' : 'Detected Location',
          state: 'Karnataka',
          country: 'India',
          latitude: lat,
          longitude: lon,
          isEstimate: false,
        };
        onSelectLocation(userLoc);
        onLocationDetected?.();
        localStorage.setItem('skycast_location_approved', 'true');
        localStorage.setItem('skycast_user_location', JSON.stringify(userLoc));
      }
    };

    const onLocationError = (err: GeolocationPositionError) => {
      // If high accuracy times out (code 3) or is temporarily unavailable (code 2), retry with network/Wi-Fi standard accuracy
      if (err.code === 3 || err.code === 2) {
        navigator.geolocation.getCurrentPosition(
          onLocationSuccess,
          (fallbackErr) => {
            setIsLocating(false);
            console.warn('Fallback location failed:', fallbackErr);
            onLocationUnavailable?.(fallbackErr.code === 1 ? 'denied' : 'unavailable');
          },
          { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
        );
        return;
      }
      setIsLocating(false);
      console.warn('Location permission denied or unavailable:', err);
      onLocationUnavailable?.(err.code === 1 ? 'denied' : 'unavailable');
    };

    navigator.geolocation.getCurrentPosition(
      onLocationSuccess,
      onLocationError,
      { timeout: 8000, enableHighAccuracy: true, maximumAge: 0 }
    );
  };

  // Curated prominent Karnataka pills
  const featuredPills: LocationData[] = [
    KARNATAKA_DEFAULT_LOCATION,
    ALL_KARNATAKA_DISTRICTS.find((d) => d.id === 'tumakuru-ka') || ALL_KARNATAKA_DISTRICTS[0],
    ALL_KARNATAKA_DISTRICTS.find((d) => d.id === 'bengaluru-urban-ka') || ALL_KARNATAKA_DISTRICTS[1],
    ALL_KARNATAKA_DISTRICTS.find((d) => d.id === 'mysuru-ka') || ALL_KARNATAKA_DISTRICTS[3],
    ALL_KARNATAKA_DISTRICTS.find((d) => d.id === 'mangaluru-ka') || ALL_KARNATAKA_DISTRICTS[4],
    ALL_KARNATAKA_DISTRICTS.find((d) => d.id === 'shivamogga-ka') || ALL_KARNATAKA_DISTRICTS[7],
    ALL_KARNATAKA_DISTRICTS.find((d) => d.id === 'belagavi-ka') || ALL_KARNATAKA_DISTRICTS[23],
    ALL_KARNATAKA_DISTRICTS.find((d) => d.id === 'dharwad-ka') || ALL_KARNATAKA_DISTRICTS[22],
    ALL_KARNATAKA_DISTRICTS.find((d) => d.id === 'kalaburagi-ka') || ALL_KARNATAKA_DISTRICTS[28],
    ALL_KARNATAKA_DISTRICTS.find((d) => d.id === 'ballari-ka') || ALL_KARNATAKA_DISTRICTS[18],
    ALL_KARNATAKA_DISTRICTS.find((d) => d.id === 'udupi-ka') || ALL_KARNATAKA_DISTRICTS[5],
  ];

  return (
    <>
      {/* Invisible top edge tap sensor when header is collapsed */}
      {!isVisible && !isDropdownOpen && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onReveal?.();
          }}
          className="fixed top-0 inset-x-0 h-5 z-40 cursor-pointer pointer-events-auto"
          title="Tap top edge to reveal header"
          aria-label="Reveal header"
        />
      )}

      <header
        onMouseEnter={() => onHeaderHover?.(true)}
        onMouseLeave={() => onHeaderHover?.(false)}
        className={`fixed top-0 inset-x-0 z-40 w-full pt-[env(safe-area-inset-top)] bg-white/15 dark:bg-[#040c1e]/20 backdrop-blur-md border-b border-white/20 dark:border-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition-all duration-300 ease-out ${
          isVisible || isDropdownOpen
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-2 py-2 sm:py-0 sm:h-20">
          {/* Logo & Branding */}
          <div
            onClick={() => onSelectLocation(DEFAULT_LOCATION)}
            className="order-1 flex items-center gap-3 cursor-pointer group flex-shrink-0"
            title="SkyCast — Reset to Whole State of Karnataka"
          >
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 p-[1px] shadow-lg shadow-cyan-900/30">
              <div className="w-full h-full bg-[#071022] rounded-[11px] flex items-center justify-center relative overflow-hidden">
                <Satellite className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform duration-300" />
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-cyan-400 animate-ping opacity-60"></span>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-lg sm:text-xl font-bold text-[#172B3A] dark:text-white tracking-tight">
                  SkyCast<span className="text-[#00AFCB] dark:text-cyan-400">.</span>IN
                </span>
                <span className="px-1.5 py-0.2 rounded bg-[#E6F8FA] text-[#007A8E] dark:bg-cyan-950 dark:text-cyan-300 text-[10px] font-mono border border-[#00AFCB]/40 dark:border-cyan-500/30 font-bold">
                  {lang === 'kn' ? 'ಕರ್ನಾಟಕ ಲೈವ್' : 'KARNATAKA LIVE'}
                </span>
              </div>
              <p className="text-[10px] text-slate-700 dark:text-slate-300 tracking-wider uppercase font-semibold hidden sm:block">
                {t.appSubtitle}
              </p>
            </div>
          </div>

          {/* Search Bar with Autocomplete Dropdown - Transparent Liquid Glass Surface */}
          <div ref={searchContainerRef} className="relative order-2 w-full sm:w-auto sm:flex-1 sm:max-w-md sm:mx-4">
            <div className="water-droplet-search relative flex items-center px-1">
              <Search className="absolute left-3.5 w-4 h-4 text-[#00AFCB] dark:text-cyan-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setDropdownOpen(true)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-9 pr-16 sm:pr-20 py-2 sm:py-2.5 bg-transparent border-none text-xs sm:text-sm text-[#0F1D2E] dark:text-slate-100 placeholder-slate-600 dark:placeholder-slate-400 font-medium focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="water-droplet-btn absolute right-9 sm:right-10 p-1 rounded-full text-slate-700 dark:text-slate-300 hover:text-[#0F1D2E] dark:hover:text-white cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={handleRequestUserLocation}
                disabled={isLocating}
                className="water-droplet-btn absolute right-2 p-1.5 rounded-full text-[#007A8E] dark:text-cyan-400 hover:text-[#005B6A] dark:hover:text-cyan-200 transition cursor-pointer"
                title={lang === 'kn' ? 'ನನ್ನ ಸ್ಥಳ ಪತ್ತೆಮಾಡಿ' : 'Detect My Location'}
              >
                <Navigation className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Dropdown Menu - Floating Crystal-Clear Water Pool */}
            {isDropdownOpen && (
              <div className="water-droplet-dropdown absolute left-0 right-0 mt-2 max-h-80 overflow-y-auto rounded-2xl p-2 z-50 animate-in fade-in">
                <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#007A8E] dark:text-cyan-400 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
                  <span>{searchQuery ? (lang === 'kn' ? 'ಹುಡುಕಾಟದ ಫಲಿತಾಂಶಗಳು' : 'Search Results (Localities & Districts)') : (lang === 'kn' ? 'ಕರ್ನಾಟಕ 31 ಜಿಲ್ಲೆಗಳು & ಸ್ಥಳೀಯ ಪ್ರದೇಶಗಳು' : 'Karnataka Districts & Localities')}</span>
                  {isSearching && <span className="text-[#00AFCB] dark:text-cyan-400 animate-pulse">{t.syncing}</span>}
                </div>

                {/* 1. Quick One-Click 'My Current Location' GPS Button */}
                <button
                  type="button"
                  onClick={() => {
                    handleRequestUserLocation();
                    setDropdownOpen(false);
                    setSearchQuery('');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl bg-[#00AFCB]/10 hover:bg-[#00AFCB]/20 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 border border-[#00AFCB]/30 text-xs font-bold text-[#007A8E] dark:text-cyan-300 flex items-center justify-between transition cursor-pointer mb-2"
                >
                  <div className="flex items-center gap-2">
                    <Navigation className={`w-3.5 h-3.5 text-[#00AFCB] dark:text-cyan-400 ${isLocating ? 'animate-spin' : ''}`} />
                    <span>{t.myCurrentLocation}</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/70 dark:bg-black/30 font-semibold border border-[#00AFCB]/20">
                    GPS
                  </span>
                </button>

                <div className="mt-1.5 space-y-1">
                  {searchResults.map((loc) => {
                    const isSelected =
                      Math.abs(loc.latitude - currentLocation.latitude) < 0.01 &&
                      Math.abs(loc.longitude - currentLocation.longitude) < 0.01;

                    return (
                      <button
                        key={loc.id}
                        onClick={() => {
                          onSelectLocation(loc);
                          setDropdownOpen(false);
                          setSearchQuery('');
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between text-xs transition cursor-pointer shadow-xs ${
                          isSelected
                            ? 'bg-[#00AFCB]/15 text-[#007A8E] dark:bg-cyan-500/25 dark:text-cyan-200 font-bold border border-[#00AFCB]/40'
                            : 'bg-white hover:bg-slate-100 dark:bg-[#132034] dark:hover:bg-[#192b45] text-[#0F1D2E] dark:text-slate-100 border border-slate-200 dark:border-slate-700/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#00AFCB] dark:text-cyan-400' : 'text-slate-400 dark:text-slate-400'}`} />
                          <div>
                            <span className="font-display font-semibold block text-[#0F1D2E] dark:text-slate-100">{loc.name}</span>
                            <span className="text-[10px] text-slate-700 dark:text-slate-300 font-medium">
                              {loc.district && loc.district !== loc.name ? `${loc.district}, ` : ''}{loc.state}
                            </span>
                          </div>
                        </div>

                        {isSelected && <Check className="w-4 h-4 text-[#00AFCB] dark:text-cyan-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Action Icons: Crystal-Clear Water Droplet Buttons
              On phones these move to the fixed bottom MobileActionBar */}
          <div className="hidden sm:block order-3 flex-none">
          <div className="flex items-center gap-2 p-1">
            {/* Download App for Android / Desktop - Hidden once downloaded */}
            <PWAInstallButton />

            {/* Bilingual AI Assistant Button - Crystal-Clear Water Droplet */}
            <button
              onClick={onOpenAI}
              className="water-droplet-btn flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full text-xs font-bold cursor-pointer transition shadow-md"
              title={t.aiAssistant}
            >
              <div className="relative flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-[#00AFCB] dark:text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.7)] animate-pulse" />
                <span className="absolute -inset-1 rounded-full bg-cyan-400/20 blur-xs animate-ping pointer-events-none" />
              </div>
              <span className="tracking-tight text-[#172B3A] dark:text-white hidden md:inline">{t.askAI}</span>
            </button>

            {/* Refresh Button - Water Droplet */}
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="water-droplet-btn p-2 sm:p-2.5 rounded-full text-[#172B3A] dark:text-slate-200 hover:text-[#007A8E] dark:hover:text-cyan-300 transition cursor-pointer shadow-sm relative"
              title={t.refresh}
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#00AFCB] dark:text-cyan-400' : ''}`} />
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            </button>

            {/* Theme Toggle Button - Water Droplet */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="water-droplet-btn p-2 sm:p-2.5 rounded-full text-[#172B3A] dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-300 transition cursor-pointer shadow-sm"
              title={theme === 'dark' ? t.lightTheme : t.darkTheme}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-[#00AFCB]" />}
            </button>

            {/* Settings Button - Water Droplet */}
            <button
              onClick={onOpenSettings}
              className="water-droplet-btn p-2 sm:p-2.5 rounded-full text-[#172B3A] dark:text-slate-200 hover:text-[#007A8E] dark:hover:text-cyan-300 transition cursor-pointer shadow-sm"
              title={t.settings}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
          </div>
        </div>

        {/* Quick Karnataka District Pills - Water Droplet Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-2 no-scrollbar text-xs border-t border-[#D8E4ED]/60 dark:border-white/10">
          <span className="text-[10px] text-[#007A8E] dark:text-cyan-400 uppercase tracking-wider font-bold mr-1 flex-shrink-0 flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            {t.quickPillsLabel}
          </span>
          {featuredPills.map((loc, idx) => {
            const isCurrent =
              Math.abs(loc.latitude - currentLocation.latitude) < 0.01 &&
              Math.abs(loc.longitude - currentLocation.longitude) < 0.01;
            const isYourLocationActive =
              currentLocation.id.startsWith('detected-locality-') ||
              currentLocation.id.startsWith('gps-loc-') ||
              currentLocation.id.startsWith('custom-coords-');

            return (
              <React.Fragment key={loc.id}>
                <button
                  onClick={() => onSelectLocation(loc)}
                  className={`water-droplet-pill flex-shrink-0 px-3 py-1 rounded-full text-xs cursor-pointer ${
                    isCurrent
                      ? 'water-droplet-pill-active text-[#007A8E] dark:text-cyan-200 font-bold'
                      : 'text-slate-800 dark:text-slate-200 font-semibold'
                  }`}
                >
                  {loc.name}
                </button>
                {idx === 0 && (
                  <button
                    type="button"
                    onClick={handleRequestUserLocation}
                    disabled={isLocating}
                    title={t.detectGPSLocation}
                    className={`water-droplet-pill flex-shrink-0 px-3 py-1 rounded-full text-xs cursor-pointer flex items-center gap-1.5 ${
                      isYourLocationActive
                        ? 'water-droplet-pill-active text-[#007A8E] dark:text-cyan-200 font-bold'
                        : 'text-[#007A8E] dark:text-cyan-300 font-semibold'
                    }`}
                  >
                    <Navigation className={`w-3 h-3 ${isLocating ? 'animate-spin' : ''}`} />
                    <span>{t.yourLocation}</span>
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </header>
    </>
  );
};

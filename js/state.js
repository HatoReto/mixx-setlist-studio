/**
* MIXX SETLIST STUDIO - アプリケーション状態管理基盤
* 制作者管理カタログ（SONGS_DATA）ベース・セトリ重複防止・既存保存データ互換維持
*/
import { SONGS_DATA } from './songs.js';
export const SETLIST_SECTIONS = [
 'OPENING',
 'MAIN STAGE',
 'SPECIAL STAGE',
 'ENCORE'
];
export const POSTER_LAYOUT_OPTIONS = [
 { id: 'standard', name: 'STANDARD（標準）' },
 { id: 'compact', name: 'COMPACT（高密度）' },
 { id: 'festival', name: 'FESTIVAL（フェス仕様）' }
];
const VALID_LAYOUT_IDS = new Set(POSTER_LAYOUT_OPTIONS.map((l) => l.id));
export const DEFAULT_POSTER_LAYOUT = {
 style: 'standard',
 showDuration: true,
 showSections: true,
 showKindBadges: true
};
export const POSTER_FONT_OPTIONS = [
 {
   id: 'modern',
   name: 'モダン・スタイリッシュ',
   cssFamily: 'var(--poster-font-modern)',
   canvasFamily: '"Montserrat", "Noto Sans JP", "Noto Sans KR", sans-serif'
 },
 {
   id: 'gothic',
   name: 'シンプル・ゴシック',
   cssFamily: 'var(--poster-font-gothic)',
   canvasFamily: '"Noto Sans JP", "Noto Sans KR", "Inter", sans-serif'
 },
 {
   id: 'elegant',
   name: 'エレガント',
   cssFamily: 'var(--poster-font-elegant)',
   canvasFamily: '"Cormorant Garamond", "Shippori Mincho", "Noto Serif KR", serif'
 },
 {
   id: 'future',
   name: '近未来的',
   cssFamily: 'var(--poster-font-future)',
   canvasFamily: '"Orbitron", "Zen Kaku Gothic New", "Noto Sans KR", sans-serif'
 },
 {
   id: 'impact',
   name: '太字・インパクト',
   cssFamily: 'var(--poster-font-impact)',
   canvasFamily: '"Anton", "Dela Gothic One", "Black Han Sans", sans-serif'
 },
 {
   id: 'handwriting',
   name: '手書き風',
   cssFamily: 'var(--poster-font-handwriting)',
   canvasFamily: '"Caveat", "Yomogi", "Gaegu", cursive'
 }
];
const VALID_FONT_IDS = new Set(POSTER_FONT_OPTIONS.map((f) => f.id));
export const DEFAULT_POSTER_FONTS = {
 title: 'modern',
 subtitle: 'modern',
 track: 'modern',
 section: 'modern',
 meta: 'modern'
};
export const POSTER_THEME_PRESETS = [
 {
   id: 'ocean-night',
   name: 'OCEAN NIGHT',
   bgColor: '#0D1B2A',
   accentColor: '#8DDAEE',
   textColor: '#FFFFFF'
 },
 {
   id: 'solar-neon',
   name: 'SOLAR NEON',
   bgColor: '#141326',
   accentColor: '#FF4FD8',
   textColor: '#FFF8FC'
 },
 {
   id: 'crimson-stage',
   name: 'CRIMSON STAGE',
   bgColor: '#1E0B14',
   accentColor: '#FF5E7E',
   textColor: '#FFFFFF'
 },
 {
   id: 'violet-mixx',
   name: 'VIOLET MIXX',
   bgColor: '#17102E',
   accentColor: '#B78CFF',
   textColor: '#F8F5FF'
 },
 {
   id: 'pure-white',
   name: 'PURE WHITE',
   bgColor: '#F8FAFC',
   accentColor: '#0F172A',
   textColor: '#0F172A'
 },
 {
   id: 'mint-wave',
   name: 'MINT WAVE',
   bgColor: '#072227',
   accentColor: '#4FD1C5',
   textColor: '#F0FDFA'
 },
 {
   id: 'sunset-mixx',
   name: 'SUNSET MIXX',
   bgColor: '#24101A',
   accentColor: '#FF8A65',
   textColor: '#FFF7F5'
 },
 {
   id: 'midnight-gold',
   name: 'MIDNIGHT GOLD',
   bgColor: '#0B1020',
   accentColor: '#F6C453',
   textColor: '#FFFDF7'
 }
];
const STORAGE_CURRENT_KEY = 'mixx_setlist_studio_current_v1';
const STORAGE_SLOTS_KEY = 'mixx_setlist_studio_slots_v1';
const MAX_SAVED_SLOTS = 8;
const DEFAULT_LIVE_INFO = {
 title: 'MIXXTOPIA : NEW HORIZON',
 subtitle: 'NMIXX LIVE TOUR CONCEPT',
 date: '2026.12.19',
 producer: 'HatoReto'
};
const DEFAULT_POSTER_THEME = {
 preset: 'ocean-night',
 bgColor: '#0D1B2A',
 accentColor: '#8DDAEE',
 textColor: '#FFFFFF'
};
function normalizePosterFonts(rawFonts) {
 const src = rawFonts && typeof rawFonts === 'object' ? rawFonts : {};
 const pick = (key) => (VALID_FONT_IDS.has(src[key]) ? src[key] : DEFAULT_POSTER_FONTS[key]);
 return {
   title: pick('title'),
   subtitle: pick('subtitle'),
   track: pick('track'),
   section: pick('section'),
   meta: pick('meta')
 };
}
export function normalizePosterLayout(rawLayout) {
 const src = rawLayout && typeof rawLayout === 'object' ? rawLayout : {};
 return {
   style: VALID_LAYOUT_IDS.has(src.style) ? src.style : DEFAULT_POSTER_LAYOUT.style,
   showDuration: typeof src.showDuration === 'boolean' ? src.showDuration : DEFAULT_POSTER_LAYOUT.showDuration,
   showSections: typeof src.showSections === 'boolean' ? src.showSections : DEFAULT_POSTER_LAYOUT.showSections,
   showKindBadges: typeof src.showKindBadges === 'boolean' ? src.showKindBadges : DEFAULT_POSTER_LAYOUT.showKindBadges
 };
}
export function getPosterFontOption(fontId) {
 return POSTER_FONT_OPTIONS.find((f) => f.id === fontId) || POSTER_FONT_OPTIONS[0];
}
export const AppState = {
 liveInfo: { ...DEFAULT_LIVE_INFO },
 setlist: [],
 posterTheme: { ...DEFAULT_POSTER_THEME },
 posterFonts: { ...DEFAULT_POSTER_FONTS },
 posterLayout: { ...DEFAULT_POSTER_LAYOUT },
 savedSlots: []
};
export function getAllAvailableSongs(baseCatalog = SONGS_DATA) {
 const list = Array.isArray(baseCatalog) ? baseCatalog : [];
 const seenIds = new Set();
 const uniqueList = [];
 list.forEach((song) => {
   if (!song || !song.id || seenIds.has(song.id)) return;
   seenIds.add(song.id);
   uniqueList.push(song);
 });
 return uniqueList;
}
export function isSongInSetlist(songId, setlist = AppState.setlist) {
 if (!songId || !Array.isArray(setlist)) return false;
 return setlist.some((item) => item?.song?.id === songId);
}
function deduplicateSetlistEntries(entries) {
 if (!Array.isArray(entries)) return [];
 const seenIds = new Set();
 const result = [];
 entries.forEach((entry) => {
   const songId = entry?.song?.id;
   if (!songId || seenIds.has(songId)) return;
   seenIds.add(songId);
   result.push({
     uid: entry.uid || createEntryUid(songId),
     song: entry.song,
     section: SETLIST_SECTIONS.includes(entry.section) ? entry.section : 'MAIN STAGE'
   });
 });
 return result;
}
function createEntryUid(songId) {
 return `${songId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
function inferSectionForIndex(index, totalCount) {
 if (totalCount <= 0) return 'MAIN STAGE';
 if (totalCount === 1) return 'MAIN STAGE';
 const openingCount = Math.max(1, Math.min(2, Math.floor(totalCount * 0.18)));
 const encoreCount = totalCount >= 4 ? Math.max(1, Math.min(3, Math.ceil(totalCount * 0.18))) : 1;
 const specialCount = totalCount >= 6 ? Math.max(1, Math.floor(totalCount * 0.2)) : 0;
 if (index < openingCount) {
   return 'OPENING';
 }
 if (index >= totalCount - encoreCount) {
   return 'ENCORE';
 }
 if (specialCount > 0 && index >= totalCount - encoreCount - specialCount) {
   return 'SPECIAL STAGE';
 }
 return 'MAIN STAGE';
}
export function persistCurrentState() {
 try {
   const compactTracks = (AppState.setlist || []).map((entry) => ({
     uid: entry.uid,
     songId: entry.song?.id || '',
     section: SETLIST_SECTIONS.includes(entry.section) ? entry.section : 'MAIN STAGE'
   }));
   const payload = {
     liveInfo: AppState.liveInfo,
     posterTheme: AppState.posterTheme,
     posterFonts: AppState.posterFonts,
     posterLayout: AppState.posterLayout,
     tracks: compactTracks
   };
   window.localStorage.setItem(STORAGE_CURRENT_KEY, JSON.stringify(payload));
 } catch (err) {
   console.warn('[MIXX SETLIST STUDIO] Failed to persist current state:', err);
 }
}
function persistSavedSlots() {
 try {
   window.localStorage.setItem(STORAGE_SLOTS_KEY, JSON.stringify(AppState.savedSlots));
 } catch (err) {
   console.warn('[MIXX SETLIST STUDIO] Failed to persist saved slots:', err);
 }
}
export function loadSavedSlotsFromStorage(songsCatalog = SONGS_DATA) {
 try {
   const raw = window.localStorage.getItem(STORAGE_SLOTS_KEY);
   if (!raw) {
     AppState.savedSlots = [];
     return AppState.savedSlots;
   }
   const parsed = JSON.parse(raw);
   if (!Array.isArray(parsed)) {
     AppState.savedSlots = [];
     return AppState.savedSlots;
   }
   const songMap = new Map(getAllAvailableSongs(songsCatalog).map((s) => [s.id, s]));
   const hexRegex = /^#[0-9a-fA-F]{6}$/;
   AppState.savedSlots = parsed
     .map((slot, slotIdx) => {
       if (!slot || typeof slot !== 'object') return null;
       const tracks = Array.isArray(slot.tracks) ? slot.tracks : [];
       const rawSetlist = tracks
         .map((t, idx) => {
           const song = songMap.get(t?.songId);
           if (!song) return null;
           return {
             uid: t.uid || `${song.id}-slot-${slotIdx}-${idx}`,
             song,
             section: SETLIST_SECTIONS.includes(t.section) ? t.section : 'MAIN STAGE'
           };
         })
         .filter(Boolean);
       return {
         id: slot.id || `slot-${slotIdx}-${Date.now()}`,
         savedAt: slot.savedAt || '',
         liveInfo: {
           title: typeof slot.liveInfo?.title === 'string' ? slot.liveInfo.title : DEFAULT_LIVE_INFO.title,
           subtitle: typeof slot.liveInfo?.subtitle === 'string' ? slot.liveInfo.subtitle : DEFAULT_LIVE_INFO.subtitle,
           date: typeof slot.liveInfo?.date === 'string' ? slot.liveInfo.date : DEFAULT_LIVE_INFO.date,
           producer: typeof slot.liveInfo?.producer === 'string' ? slot.liveInfo.producer : DEFAULT_LIVE_INFO.producer
         },
         posterTheme: {
           preset: typeof slot.posterTheme?.preset === 'string' ? slot.posterTheme.preset : DEFAULT_POSTER_THEME.preset,
           bgColor: hexRegex.test(slot.posterTheme?.bgColor) ? slot.posterTheme.bgColor : DEFAULT_POSTER_THEME.bgColor,
           accentColor: hexRegex.test(slot.posterTheme?.accentColor) ? slot.posterTheme.accentColor : DEFAULT_POSTER_THEME.accentColor,
           textColor: hexRegex.test(slot.posterTheme?.textColor) ? slot.posterTheme.textColor : DEFAULT_POSTER_THEME.textColor
         },
         posterFonts: normalizePosterFonts(slot.posterFonts),
         posterLayout: normalizePosterLayout(slot.posterLayout),
         setlist: deduplicateSetlistEntries(rawSetlist)
       };
     })
     .filter(Boolean)
     .slice(0, MAX_SAVED_SLOTS);
   return AppState.savedSlots;
 } catch (err) {
   console.warn('[MIXX SETLIST STUDIO] Failed to load saved slots:', err);
   AppState.savedSlots = [];
   return AppState.savedSlots;
 }
}
export function restoreStateFromStorage(songsCatalog = SONGS_DATA) {
 try {
   const raw = window.localStorage.getItem(STORAGE_CURRENT_KEY);
   if (!raw) return false;
   const parsed = JSON.parse(raw);
   if (!parsed || typeof parsed !== 'object') return false;
   const songMap = new Map(getAllAvailableSongs(songsCatalog).map((s) => [s.id, s]));
   const tracks = Array.isArray(parsed.tracks) ? parsed.tracks : [];
   const rawRestored = tracks
     .map((t, idx) => {
       const song = songMap.get(t?.songId);
       if (!song) return null;
       return {
         uid: t.uid || `${song.id}-local-${idx}`,
         song,
         section: SETLIST_SECTIONS.includes(t.section) ? t.section : 'MAIN STAGE'
       };
     })
     .filter(Boolean);
   const hexRegex = /^#[0-9a-fA-F]{6}$/;
   AppState.liveInfo = {
     title: typeof parsed.liveInfo?.title === 'string' ? parsed.liveInfo.title : DEFAULT_LIVE_INFO.title,
     subtitle: typeof parsed.liveInfo?.subtitle === 'string' ? parsed.liveInfo.subtitle : DEFAULT_LIVE_INFO.subtitle,
     date: typeof parsed.liveInfo?.date === 'string' ? parsed.liveInfo.date : DEFAULT_LIVE_INFO.date,
     producer: typeof parsed.liveInfo?.producer === 'string' ? parsed.liveInfo.producer : DEFAULT_LIVE_INFO.producer
   };
   AppState.posterTheme = {
     preset: typeof parsed.posterTheme?.preset === 'string' ? parsed.posterTheme.preset : DEFAULT_POSTER_THEME.preset,
     bgColor: hexRegex.test(parsed.posterTheme?.bgColor) ? parsed.posterTheme.bgColor : DEFAULT_POSTER_THEME.bgColor,
     accentColor: hexRegex.test(parsed.posterTheme?.accentColor) ? parsed.posterTheme.accentColor : DEFAULT_POSTER_THEME.accentColor,
     textColor: hexRegex.test(parsed.posterTheme?.textColor) ? parsed.posterTheme.textColor : DEFAULT_POSTER_THEME.textColor
   };
   AppState.posterFonts = normalizePosterFonts(parsed.posterFonts);
   AppState.posterLayout = normalizePosterLayout(parsed.posterLayout);
   AppState.setlist = deduplicateSetlistEntries(rawRestored);
   return true;
 } catch (err) {
   console.warn('[MIXX SETLIST STUDIO] Failed to restore current state:', err);
   return false;
 }
}
export function saveCurrentToSlot() {
 const now = new Date();
 const mm = String(now.getMonth() + 1).padStart(2, '0');
 const dd = String(now.getDate()).padStart(2, '0');
 const hh = String(now.getHours()).padStart(2, '0');
 const min = String(now.getMinutes()).padStart(2, '0');
 const newSlot = {
   id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
   savedAt: `${mm}/${dd} ${hh}:${min}`,
   liveInfo: { ...AppState.liveInfo },
   posterTheme: { ...AppState.posterTheme },
   posterFonts: { ...AppState.posterFonts },
   posterLayout: { ...AppState.posterLayout },
   setlist: AppState.setlist.map((entry, idx) => ({
     uid: `${entry.song.id}-snap-${idx}-${Math.random().toString(36).slice(2, 5)}`,
     song: entry.song,
     section: entry.section
   })),
   tracks: AppState.setlist.map((entry) => ({
     songId: entry.song.id,
     section: entry.section
   }))
 };
 AppState.savedSlots = [newSlot, ...AppState.savedSlots].slice(0, MAX_SAVED_SLOTS);
 persistSavedSlots();
 return newSlot;
}
export function loadSlotIntoCurrent(slotId) {
 const target = AppState.savedSlots.find((s) => s.id === slotId);
 if (!target) return null;
 AppState.liveInfo = { ...target.liveInfo };
 AppState.posterTheme = { ...target.posterTheme };
 AppState.posterFonts = normalizePosterFonts(target.posterFonts);
 AppState.posterLayout = normalizePosterLayout(target.posterLayout);
 AppState.setlist = deduplicateSetlistEntries(
   (target.setlist || []).map((entry, idx) => ({
     uid: `${entry.song.id}-loaded-${idx}-${Math.random().toString(36).slice(2, 5)}`,
     song: entry.song,
     section: entry.section
   }))
 );
 persistCurrentState();
 return target;
}
export function deleteSavedSlot(slotId) {
 AppState.savedSlots = AppState.savedSlots.filter((s) => s.id !== slotId);
 persistSavedSlots();
 return AppState.savedSlots;
}
export function resetStudioToDefault() {
 AppState.liveInfo = { ...DEFAULT_LIVE_INFO };
 AppState.setlist = [];
 AppState.posterTheme = { ...DEFAULT_POSTER_THEME };
 AppState.posterFonts = { ...DEFAULT_POSTER_FONTS };
 AppState.posterLayout = { ...DEFAULT_POSTER_LAYOUT };
 persistCurrentState();
 return AppState;
}
export function getAppState() {
 return AppState;
}
export function applySharedState(sharedData) {
 if (!sharedData || typeof sharedData !== 'object') return AppState;
 if (sharedData.liveInfo) {
   AppState.liveInfo = {
     ...AppState.liveInfo,
     ...sharedData.liveInfo
   };
 }
 if (sharedData.posterTheme) {
   AppState.posterTheme = {
     ...AppState.posterTheme,
     ...sharedData.posterTheme
   };
 }
 if (sharedData.posterFonts) {
   AppState.posterFonts = normalizePosterFonts({
     ...AppState.posterFonts,
     ...sharedData.posterFonts
   });
 }
 if (sharedData.posterLayout) {
   AppState.posterLayout = normalizePosterLayout({
     ...AppState.posterLayout,
     ...sharedData.posterLayout
   });
 }
 if (Array.isArray(sharedData.setlist)) {
   AppState.setlist = deduplicateSetlistEntries(sharedData.setlist);
 }
 persistCurrentState();
 return AppState;
}
export function updateLiveInfo(patch) {
 AppState.liveInfo = {
   ...AppState.liveInfo,
   ...patch
 };
 persistCurrentState();
 return AppState.liveInfo;
}
export function applyPosterPreset(presetId) {
 const found = POSTER_THEME_PRESETS.find((p) => p.id === presetId);
 if (!found) return AppState.posterTheme;
 AppState.posterTheme = {
   preset: found.id,
   bgColor: found.bgColor,
   accentColor: found.accentColor,
   textColor: found.textColor
 };
 persistCurrentState();
 return AppState.posterTheme;
}
export function updateCustomPosterColors(colorPatch) {
 AppState.posterTheme = {
   ...AppState.posterTheme,
   preset: 'custom',
   ...colorPatch
 };
 persistCurrentState();
 return AppState.posterTheme;
}
export function updatePosterFonts(fontPatch) {
 AppState.posterFonts = normalizePosterFonts({
   ...AppState.posterFonts,
   ...fontPatch
 });
 persistCurrentState();
 return AppState.posterFonts;
}
export function applyAllPosterFonts(fontId) {
 if (!VALID_FONT_IDS.has(fontId)) return AppState.posterFonts;
 AppState.posterFonts = {
   title: fontId,
   subtitle: fontId,
   track: fontId,
   section: fontId,
   meta: fontId
 };
 persistCurrentState();
 return AppState.posterFonts;
}
export function updatePosterLayout(layoutPatch) {
 AppState.posterLayout = normalizePosterLayout({
   ...AppState.posterLayout,
   ...layoutPatch
 });
 persistCurrentState();
 return AppState.posterLayout;
}
export function addSongToSetlist(song, section = 'MAIN STAGE') {
 if (!song || !song.id) {
   return { added: false, reason: 'invalid', setlist: AppState.setlist };
 }
 if (isSongInSetlist(song.id, AppState.setlist)) {
   return { added: false, reason: 'duplicate', setlist: AppState.setlist };
 }
 AppState.setlist.push({
   uid: createEntryUid(song.id),
   song,
   section: SETLIST_SECTIONS.includes(section) ? section : 'MAIN STAGE'
 });
 persistCurrentState();
 return { added: true, reason: 'ok', setlist: AppState.setlist };
}
export function updateSongSection(uid, nextSection) {
 if (!SETLIST_SECTIONS.includes(nextSection)) return AppState.setlist;
 AppState.setlist = AppState.setlist.map((item) =>
   item.uid === uid ? { ...item, section: nextSection } : item
 );
 persistCurrentState();
 return AppState.setlist;
}
export function removeSongFromSetlist(uid) {
 AppState.setlist = AppState.setlist.filter((item) => item.uid !== uid);
 persistCurrentState();
 return AppState.setlist;
}
export function clearSetlist() {
 AppState.setlist = [];
 persistCurrentState();
 return AppState.setlist;
}
export function moveSongInSetlist(index, direction) {
 const targetIndex = index + direction;
 if (index < 0 || index >= AppState.setlist.length) return AppState.setlist;
 if (targetIndex < 0 || targetIndex >= AppState.setlist.length) return AppState.setlist;
 const updated = [...AppState.setlist];
 const [movedItem] = updated.splice(index, 1);
 updated.splice(targetIndex, 0, movedItem);
 AppState.setlist = updated;
 persistCurrentState();
 return AppState.setlist;
}
export function reorderSetlist(fromIndex, toIndex) {
 if (
   fromIndex === toIndex ||
   fromIndex < 0 ||
   toIndex < 0 ||
   fromIndex >= AppState.setlist.length ||
   toIndex >= AppState.setlist.length
 ) {
   return AppState.setlist;
 }
 const updated = [...AppState.setlist];
 const [movedItem] = updated.splice(fromIndex, 1);
 updated.splice(toIndex, 0, movedItem);
 AppState.setlist = updated;
 persistCurrentState();
 return AppState.setlist;
}
export function generateRandomSetlist(songPool, requestedCount = 10) {
 const uniquePool = getAllAvailableSongs(songPool);
 if (uniquePool.length === 0) {
   AppState.setlist = [];
   persistCurrentState();
   return AppState.setlist;
 }
 const safeCount = Math.max(1, Math.min(Number(requestedCount) || 10, uniquePool.length));
 const shuffled = [...uniquePool];
 for (let i = shuffled.length - 1; i > 0; i -= 1) {
   const j = Math.floor(Math.random() * (i + 1));
   [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
 }
 const picked = shuffled.slice(0, safeCount);
 AppState.setlist = picked.map((song, index) => ({
   uid: createEntryUid(song.id),
   song,
   section: inferSectionForIndex(index, picked.length)
 }));
 persistCurrentState();
 return AppState.setlist;
}
export function getSetlistStats(setlist = AppState.setlist) {
 const count = setlist.length;
 const totalSeconds = setlist.reduce((sum, item) => sum + (item.song.durationSec || 0), 0);
 return { count, totalSeconds };
}
export function getSectionBreakdown(setlist = AppState.setlist) {
 return SETLIST_SECTIONS.map((section) => {
   const items = setlist.filter((item) => item.section === section);
   const count = items.length;
   const totalSeconds = items.reduce((sum, item) => sum + (item.song.durationSec || 0), 0);
   return { section, count, totalSeconds };
 });
}
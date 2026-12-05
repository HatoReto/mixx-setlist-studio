/**
* MIXX SETLIST STUDIO - セットリスト共有・シェアモジュール
* 共有URLの生成・復元（ライブ情報・テーマ・フォント・レイアウト・セットリスト）およびXシェア文面作成
*/
import {
 SETLIST_SECTIONS,
 DEFAULT_POSTER_FONTS,
 DEFAULT_POSTER_LAYOUT,
 getAllAvailableSongs,
 getSetlistStats
} from './state.js';
import { SONGS_DATA, formatDuration } from './songs.js';
const SHARE_HASH_PREFIX = '#mixx-setlist=';
function encodeBase64Url(str) {
 const utf8Bytes = new TextEncoder().encode(String(str));
 let binary = '';
 for (let i = 0; i < utf8Bytes.length; i += 1) {
   binary += String.fromCharCode(utf8Bytes[i]);
 }
 return btoa(binary)
   .replaceAll('+', '-')
   .replaceAll('/', '_')
   .replaceAll('=', '');
}
function decodeBase64Url(base64UrlStr) {
 const normalized = String(base64UrlStr || '')
   .replaceAll('-', '+')
   .replaceAll('_', '/');
 const padLen = (4 - (normalized.length % 4)) % 4;
 const padded = normalized + '='.repeat(padLen);
 const binary = atob(padded);
 const bytes = new Uint8Array(binary.length);
 for (let i = 0; i < binary.length; i += 1) {
   bytes[i] = binary.charCodeAt(i);
 }
 return new TextDecoder().decode(bytes);
}
export function buildShareUrl(state) {
 const payload = {
   v: 5,
   liveInfo: {
     title: state.liveInfo?.title || '',
     subtitle: state.liveInfo?.subtitle || '',
     date: state.liveInfo?.date || '',
     producer: state.liveInfo?.producer || 'HatoReto'
   },
   posterTheme: {
     preset: state.posterTheme?.preset || 'ocean-night',
     bgColor: state.posterTheme?.bgColor || '#0D1B2A',
     accentColor: state.posterTheme?.accentColor || '#8DDAEE',
     textColor: state.posterTheme?.textColor || '#FFFFFF'
   },
   posterFonts: {
     ...DEFAULT_POSTER_FONTS,
     ...(state.posterFonts || {})
   },
   posterLayout: {
     ...DEFAULT_POSTER_LAYOUT,
     ...(state.posterLayout || {})
   },
   tracks: (state.setlist || []).map((entry) => [
     entry.song?.id || '',
     SETLIST_SECTIONS.includes(entry.section) ? entry.section : 'MAIN STAGE'
   ])
 };
 const encoded = encodeBase64Url(JSON.stringify(payload));
 const baseUrl = `${window.location.origin}${window.location.pathname}`;
 return `${baseUrl}${SHARE_HASH_PREFIX}${encoded}`;
}
export function parseShareUrlFromLocation(songsCatalog = SONGS_DATA) {
 const hash = window.location.hash || '';
 if (!hash.startsWith(SHARE_HASH_PREFIX)) {
   return null;
 }
 const encoded = hash.slice(SHARE_HASH_PREFIX.length).trim();
 if (!encoded) return null;
 try {
   const jsonStr = decodeBase64Url(encoded);
   const parsed = JSON.parse(jsonStr);
   if (!parsed || typeof parsed !== 'object') return null;
   const songMap = new Map(getAllAvailableSongs(songsCatalog).map((song) => [song.id, song]));
   const rawTracks = Array.isArray(parsed.tracks) ? parsed.tracks : [];
   const seenIds = new Set();
   const restoredSetlist = rawTracks
     .map((item, idx) => {
       const songId = Array.isArray(item) ? item[0] : item?.songId;
       const sectionRaw = Array.isArray(item) ? item[1] : item?.section;
       if (!songId || seenIds.has(songId)) return null;
       const song = songMap.get(songId);
       if (!song) return null;
       seenIds.add(song.id);
       const section = SETLIST_SECTIONS.includes(sectionRaw) ? sectionRaw : 'MAIN STAGE';
       return {
         uid: `${song.id}-shared-${idx}-${Math.random().toString(36).slice(2, 6)}`,
         song,
         section
       };
     })
     .filter(Boolean);
   const liveInfo = {
     title: typeof parsed.liveInfo?.title === 'string' ? parsed.liveInfo.title : 'MIXXTOPIA : NEW HORIZON',
     subtitle: typeof parsed.liveInfo?.subtitle === 'string' ? parsed.liveInfo.subtitle : 'NMIXX LIVE TOUR CONCEPT',
     date: typeof parsed.liveInfo?.date === 'string' ? parsed.liveInfo.date : '2026.12.19',
     producer: typeof parsed.liveInfo?.producer === 'string' ? parsed.liveInfo.producer : 'HatoReto'
   };
   const hexRegex = /^#[0-9a-fA-F]{6}$/;
   const posterTheme = {
     preset: typeof parsed.posterTheme?.preset === 'string' ? parsed.posterTheme.preset : 'ocean-night',
     bgColor: hexRegex.test(parsed.posterTheme?.bgColor) ? parsed.posterTheme.bgColor : '#0D1B2A',
     accentColor: hexRegex.test(parsed.posterTheme?.accentColor) ? parsed.posterTheme.accentColor : '#8DDAEE',
     textColor: hexRegex.test(parsed.posterTheme?.textColor) ? parsed.posterTheme.textColor : '#FFFFFF'
   };
   const posterFonts = {
     ...DEFAULT_POSTER_FONTS,
     ...(parsed.posterFonts && typeof parsed.posterFonts === 'object' ? parsed.posterFonts : {})
   };
   const posterLayout = {
     ...DEFAULT_POSTER_LAYOUT,
     ...(parsed.posterLayout && typeof parsed.posterLayout === 'object' ? parsed.posterLayout : {})
   };
   return {
     liveInfo,
     posterTheme,
     posterFonts,
     posterLayout,
     setlist: restoredSetlist
   };
 } catch (err) {
   console.warn('[MIXX SETLIST STUDIO] Failed to parse share hash:', err);
   return null;
 }
}
export function buildShareText(state, shareUrl = '') {
 const title = (state.liveInfo?.title || 'MIXXTOPIA : NEW HORIZON').trim();
 const date = (state.liveInfo?.date || '').trim();
 const producer = (state.liveInfo?.producer || 'HatoReto').trim();
 const setlist = state.setlist || [];
 const { count, totalSeconds } = getSetlistStats(setlist);
 const showSections = state.posterLayout?.showSections !== false;
 const lines = [];
 lines.push(`🎤 ${title}`);
 if (date || producer) {
   const metaParts = [];
   if (date) metaParts.push(date);
   if (producer) metaParts.push(`Produced by ${producer}`);
   lines.push(metaParts.join(' / '));
 }
 lines.push(`🎵 ${count}曲 (${formatDuration(totalSeconds)})`);
 if (setlist.length > 0) {
   lines.push('');
   setlist.forEach((entry, index) => {
     const num = String(index + 1).padStart(2, '0');
     const sec = entry.section || 'MAIN STAGE';
     lines.push(showSections ? `${num}. [${sec}] ${entry.song.title}` : `${num}. ${entry.song.title}`);
   });
 }
 lines.push('');
 lines.push('#NMIXX #MIXXSETLISTSTUDIO');
 if (shareUrl) {
   lines.push(shareUrl);
 }
 return lines.join('\n');
}
export function buildXIntentUrl(shareText) {
 const encodedText = encodeURIComponent(String(shareText || ''));
 return `https://twitter.com/intent/tweet?text=${encodedText}`;
}
export async function copyTextToClipboard(text) {
 const value = String(text || '');
 if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
   await navigator.clipboard.writeText(value);
   return true;
 }
 const tempArea = document.createElement('textarea');
 tempArea.value = value;
 tempArea.setAttribute('readonly', '');
 tempArea.style.position = 'fixed';
 tempArea.style.opacity = '0';
 document.body.appendChild(tempArea);
 tempArea.select();
 const ok = document.execCommand('copy');
 document.body.removeChild(tempArea);
 if (!ok) {
   throw new Error('Clipboard copy failed');
 }
 return true;
}
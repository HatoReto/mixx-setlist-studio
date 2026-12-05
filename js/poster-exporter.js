/**
* MIXX SETLIST STUDIO - ポスター画像（PNG）書き出しモジュール
* 要素別フォント・テーマカラー・レイアウトスタイル・表示オプションのCanvas描画
*/
import { formatDuration, getSongKindMeta } from './songs.js';
import {
 getPosterFontOption,
 DEFAULT_POSTER_FONTS,
 DEFAULT_POSTER_LAYOUT,
 getSetlistStats
} from './state.js';
const CANVAS_WIDTH = 1200;
const MIN_CANVAS_HEIGHT = 1680;
function groupSetlistBySection(setlist, showSections) {
 if (!Array.isArray(setlist) || setlist.length === 0) return [];
 if (!showSections) {
   return [
     {
       section: '',
       tracks: setlist.map((entry, idx) => ({
         trackNumber: idx + 1,
         song: entry.song
       }))
     }
   ];
 }
 const blocks = [];
 setlist.forEach((entry, idx) => {
   const sectionName = entry.section || 'MAIN STAGE';
   const trackInfo = {
     trackNumber: idx + 1,
     song: entry.song
   };
   const lastBlock = blocks[blocks.length - 1];
   if (lastBlock && lastBlock.section === sectionName) {
     lastBlock.tracks.push(trackInfo);
   } else {
     blocks.push({
       section: sectionName,
       tracks: [trackInfo]
     });
   }
 });
 return blocks;
}
function wrapTextLines(ctx, text, maxWidth) {
 const str = String(text || '');
 if (!str) return [];
 const words = str.split(' ');
 const lines = [];
 let current = '';
 for (let i = 0; i < words.length; i += 1) {
   const candidate = current ? `${current} ${words[i]}` : words[i];
   if (ctx.measureText(candidate).width <= maxWidth) {
     current = candidate;
   } else {
     if (current) lines.push(current);
     if (ctx.measureText(words[i]).width <= maxWidth) {
       current = words[i];
     } else {
       let charLine = '';
       for (const ch of words[i]) {
         const nextCharLine = charLine + ch;
         if (ctx.measureText(nextCharLine).width <= maxWidth) {
           charLine = nextCharLine;
         } else {
           if (charLine) lines.push(charLine);
           charLine = ch;
         }
       }
       current = charLine;
     }
   }
 }
 if (current) lines.push(current);
 return lines;
}
function drawRoundedRect(ctx, x, y, w, h, r) {
 const radius = Math.min(r, w / 2, h / 2);
 ctx.beginPath();
 ctx.moveTo(x + radius, y);
 ctx.arcTo(x + w, y, x + w, y + h, radius);
 ctx.arcTo(x + w, y + h, x, y + h, radius);
 ctx.arcTo(x, y + h, x, y, radius);
 ctx.arcTo(x, y, x + w, y, radius);
 ctx.closePath();
}
function estimatePosterHeight(state, layout) {
 const setlist = state.setlist || [];
 const grouped = groupSetlistBySection(setlist, layout.showSections);
 const isCompact = layout.style === 'compact';
 const isFestival = layout.style === 'festival';
 const sectionGap = isCompact ? 24 : isFestival ? 44 : 36;
 const trackHeight = isCompact ? 42 : isFestival ? 56 : 50;
 let tracksCost = 120;
 grouped.forEach((group) => {
   if (group.section) {
     tracksCost += 54;
   }
   tracksCost += group.tracks.length * trackHeight + sectionGap;
 });
 const baseHeight = isFestival ? 680 : 620;
 return Math.max(MIN_CANVAS_HEIGHT, baseHeight + tracksCost);
}
export function renderPosterToCanvas(state) {
 const liveInfo = state.liveInfo || {};
 const theme = state.posterTheme || {
   bgColor: '#0D1B2A',
   accentColor: '#8DDAEE',
   textColor: '#FFFFFF'
 };
 const fonts = {
   ...DEFAULT_POSTER_FONTS,
   ...(state.posterFonts || {})
 };
 const layout = {
   ...DEFAULT_POSTER_LAYOUT,
   ...(state.posterLayout || {})
 };
 const setlist = state.setlist || [];
 const { count, totalSeconds } = getSetlistStats(setlist);
 const fontTitle = getPosterFontOption(fonts.title).canvasFamily;
 const fontSubtitle = getPosterFontOption(fonts.subtitle).canvasFamily;
 const fontTrack = getPosterFontOption(fonts.track).canvasFamily;
 const fontSection = getPosterFontOption(fonts.section).canvasFamily;
 const fontMeta = getPosterFontOption(fonts.meta).canvasFamily;
 const isCompact = layout.style === 'compact';
 const isFestival = layout.style === 'festival';
 const bgColor = theme.bgColor || '#0D1B2A';
 const accentColor = theme.accentColor || '#8DDAEE';
 const textColor = theme.textColor || '#FFFFFF';
 const height = estimatePosterHeight(state, layout);
 const canvas = document.createElement('canvas');
 canvas.width = CANVAS_WIDTH;
 canvas.height = height;
 const ctx = canvas.getContext('2d');
 if (!ctx) {
   throw new Error('2D canvas context is unavailable');
 }
 ctx.fillStyle = bgColor;
 ctx.fillRect(0, 0, CANVAS_WIDTH, height);
 const glowGrad = ctx.createRadialGradient(
   CANVAS_WIDTH * 0.82,
   height * 0.14,
   40,
   CANVAS_WIDTH * 0.82,
   height * 0.14,
   680
 );
 glowGrad.addColorStop(0, `${accentColor}33`);
 glowGrad.addColorStop(1, 'transparent');
 ctx.fillStyle = glowGrad;
 ctx.fillRect(0, 0, CANVAS_WIDTH, height);
 const padX = isFestival ? 76 : 84;
 const innerWidth = CANVAS_WIDTH - padX * 2;
 ctx.strokeStyle = `${accentColor}88`;
 ctx.lineWidth = isFestival ? 5 : 3;
 drawRoundedRect(ctx, 36, 36, CANVAS_WIDTH - 72, height - 72, isFestival ? 12 : 28);
 ctx.stroke();
 let cursorY = isFestival ? 116 : 108;
 ctx.fillStyle = accentColor;
 ctx.font = `700 22px ${fontMeta}`;
 ctx.textBaseline = 'top';
 const eyebrowText = isFestival
   ? 'MIXX SETLIST STUDIO // LIVE FESTIVAL LINEUP'
   : 'MIXX SETLIST STUDIO // CONCEPT SETLIST';
 ctx.fillText(eyebrowText, padX, cursorY);
 cursorY += 40;
 const titleText = (liveInfo.title || 'UNTITLED NMIXX LIVE').trim();
 ctx.fillStyle = textColor;
 ctx.font = `900 ${isFestival ? 72 : 64}px ${fontTitle}`;
 const titleLines = wrapTextLines(ctx, titleText, innerWidth).slice(0, 2);
 titleLines.forEach((line) => {
   ctx.fillText(line, padX, cursorY);
   cursorY += isFestival ? 84 : 76;
 });
 const subtitleText = (liveInfo.subtitle || '').trim();
 if (subtitleText) {
   ctx.fillStyle = `${textColor}CC`;
   ctx.font = `500 30px ${fontSubtitle}`;
   const subLines = wrapTextLines(ctx, subtitleText, innerWidth).slice(0, 2);
   subLines.forEach((line) => {
     ctx.fillText(line, padX, cursorY);
     cursorY += 40;
   });
 }
 cursorY += 10;
 const dateText = (liveInfo.date || 'TBA').trim();
 const producerText = (liveInfo.producer || 'HatoReto').trim();
 ctx.fillStyle = accentColor;
 ctx.font = `700 24px ${fontMeta}`;
 ctx.fillText(`${dateText}   •   PRODUCED BY ${producerText}`, padX, cursorY);
 cursorY += 48;
 ctx.strokeStyle = `${textColor}33`;
 ctx.lineWidth = 2;
 ctx.beginPath();
 ctx.moveTo(padX, cursorY);
 ctx.lineTo(CANVAS_WIDTH - padX, cursorY);
 ctx.stroke();
 cursorY += isCompact ? 30 : 42;
 const grouped = groupSetlistBySection(setlist, layout.showSections);
 if (grouped.length === 0) {
   ctx.fillStyle = `${textColor}88`;
   ctx.font = `500 30px ${fontTrack}`;
   ctx.fillText('NO TRACKS IN SETLIST', padX, cursorY + 40);
 } else {
   grouped.forEach((group) => {
     if (group.section) {
       ctx.font = `900 22px ${fontSection}`;
       const badgeText = ` ${group.section} `;
       const badgeWidth = Math.max(150, ctx.measureText(badgeText).width + 28);
       ctx.fillStyle = accentColor;
       drawRoundedRect(ctx, padX, cursorY, badgeWidth, 38, 6);
       ctx.fill();
       ctx.fillStyle = bgColor;
       ctx.fillText(group.section, padX + 14, cursorY + 8);
       cursorY += 56;
     }
     group.tracks.forEach((item) => {
       const numStr = String(item.trackNumber).padStart(2, '0');
       const durationStr = layout.showDuration ? formatDuration(item.song.durationSec) : '';
       const kindMeta = getSongKindMeta(item.song.kind);
       const showBadge =
         layout.showKindBadges &&
         Boolean(kindMeta.shortLabel) &&
         kindMeta.value !== 'OFFICIAL RELEASE';
       const badgeLabel = showBadge ? `[${kindMeta.shortLabel}] ` : '';
       const trackTitle = `${badgeLabel}${item.song.title}`;
       ctx.fillStyle = accentColor;
       ctx.font = `700 26px ${fontMeta}`;
       ctx.fillText(numStr, padX, cursorY + 4);
       let rightTimeWidth = 0;
       if (durationStr) {
         ctx.fillStyle = `${textColor}AA`;
         ctx.font = `700 24px ${fontMeta}`;
         rightTimeWidth = ctx.measureText(durationStr).width + 24;
         ctx.fillText(durationStr, CANVAS_WIDTH - padX - ctx.measureText(durationStr).width, cursorY + 6);
       }
       const trackMaxWidth = innerWidth - 68 - rightTimeWidth;
       ctx.fillStyle = textColor;
       ctx.font = `700 ${isCompact ? 28 : 32}px ${fontTrack}`;
       const clippedTitle = wrapTextLines(ctx, trackTitle, trackMaxWidth)[0] || trackTitle;
       ctx.fillText(clippedTitle, padX + 64, cursorY);
       cursorY += isCompact ? 42 : isFestival ? 56 : 50;
     });
     cursorY += isCompact ? 22 : isFestival ? 40 : 32;
   });
 }
 const footerY = height - 112;
 ctx.strokeStyle = `${textColor}33`;
 ctx.setLineDash([8, 8]);
 ctx.beginPath();
 ctx.moveTo(padX, footerY - 22);
 ctx.lineTo(CANVAS_WIDTH - padX, footerY - 22);
 ctx.stroke();
 ctx.setLineDash([]);
 ctx.fillStyle = accentColor;
 ctx.font = `700 24px ${fontMeta}`;
 ctx.fillText(`${count} SONGS`, padX, footerY);
 const runtimeLabel = `TOTAL ${formatDuration(totalSeconds)}`;
 const runtimeWidth = ctx.measureText(runtimeLabel).width;
 ctx.fillText(runtimeLabel, CANVAS_WIDTH - padX - runtimeWidth, footerY);
 return canvas;
}
export function buildPosterFilename(liveInfo) {
 const rawTitle = (liveInfo?.title || 'mixx-setlist').trim().toLowerCase();
 const slug = rawTitle
   .replaceAll(/[^a-z0-9]+/g, '-')
   .replaceAll(/^-+|-+$/g, '')
   .slice(0, 36);
 return `${slug || 'mixx-setlist'}-poster.png`;
}
export function downloadPosterPng(state) {
 const canvas = renderPosterToCanvas(state);
 const dataUrl = canvas.toDataURL('image/png');
 const filename = buildPosterFilename(state.liveInfo);
 const link = document.createElement('a');
 link.href = dataUrl;
 link.download = filename;
 document.body.appendChild(link);
 link.click();
 document.body.removeChild(link);
 return { filename, dataUrl };
}
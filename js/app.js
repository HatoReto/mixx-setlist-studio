/**

 * MIXX SETLIST STUDIO - メインアプリケーションエントリーポイント

 * 制作者管理カタログ対応・9カテゴリー検索・YouTubeリンク・セトリ重複防止・ポスター＆共有＆PNG出力

 */

import {

  SONGS_DATA,

  SONG_CATEGORIES,

  getSongKindMeta,

  getSongCategories,

  songBelongsToCategory,

  formatDuration,

  buildYouTubeWatchOrSearchUrl

} from './songs.js';

import {

  SETLIST_SECTIONS,

  POSTER_THEME_PRESETS,

  POSTER_FONT_OPTIONS,

  POSTER_LAYOUT_OPTIONS,

  getPosterFontOption,

  getAppState,

  getAllAvailableSongs,

  isSongInSetlist,

  loadSavedSlotsFromStorage,

  restoreStateFromStorage,

  applySharedState,

  saveCurrentToSlot,

  loadSlotIntoCurrent,

  deleteSavedSlot,

  resetStudioToDefault,

  updateLiveInfo,

  applyPosterPreset,

  updateCustomPosterColors,

  updatePosterFonts,

  applyAllPosterFonts,

  updatePosterLayout,

  addSongToSetlist,

  updateSongSection,

  removeSongFromSetlist,

  clearSetlist,

  moveSongInSetlist,

  reorderSetlist,

  generateRandomSetlist,

  getSetlistStats,

  getSectionBreakdown

} from './state.js';

import { renderPosterToCanvas, downloadPosterPng } from './poster-exporter.js';

import {

  buildShareUrl,

  parseShareUrlFromLocation,

  buildShareText,

  buildXIntentUrl,

  copyTextToClipboard

} from './share.js';

const uiState = {

  searchQuery: '',

  selectedCategory: 'ALL',

  randomSongCount: 10,

  draggedIndex: null,

  exportPreviewUrl: '',

  generatedShareUrl: ''

};

let toastTimer = null;

document.addEventListener('DOMContentLoaded', () => {

  initApp();

});

function initApp() {

  loadSavedSlotsFromStorage(SONGS_DATA);

  const sharedData = parseShareUrlFromLocation(SONGS_DATA);

  let toastMessage = '';

  if (sharedData) {

    applySharedState(sharedData);

    uiState.generatedShareUrl = window.location.href;

    toastMessage = '共有URLからセットリストを復元しました';

  } else if (restoreStateFromStorage(SONGS_DATA)) {

    toastMessage = '前回の作業内容を自動復元しました';

  }

  const state = getAppState();
console.info('[MIXX SETLIST STUDIO] Initialized (CATALOG & STUDIO READY)', state);

  updateVersionBadge('CATALOG READY');

  setupNavigationEvents();

  setupGlobalKeyboardShortcuts();

  renderAllPanels();

  if (toastMessage) {

    showToast(toastMessage);

  }

}

function setupGlobalKeyboardShortcuts() {

  document.addEventListener('keydown', (e) => {

    if (e.key === 'Escape' && uiState.exportPreviewUrl) {

      uiState.exportPreviewUrl = '';

      renderPosterPreviewPanel();

      showToast('PNGプレビューを閉じました');

    }

  });

}

function renderAllPanels() {

  renderSongLibraryPanel();

  renderSetlistEditorPanel();

  renderPosterPreviewPanel();

}

function updateVersionBadge(text) {

  const badgeEl = document.getElementById('studio-version-label');

  if (badgeEl) {

    badgeEl.textContent = text;

  }

}

function getSectionSlug(section) {

  return String(section || 'MAIN STAGE')

    .toLowerCase()

    .replaceAll(/[^a-z0-9]+/g, '-');

}

function getKindSlug(kind) {

  return String(kind || 'OFFICIAL RELEASE')

    .toLowerCase()

    .replaceAll(/[^a-z0-9]+/g, '-');

}

function showToast(message) {

  let toastEl = document.getElementById('studio-toast');

  if (!toastEl) {

    toastEl = document.createElement('div');
toastEl.id = 'studio-toast';

    toastEl.className = 'studio-toast';

    toastEl.setAttribute('role', 'status');

    toastEl.setAttribute('aria-live', 'polite');

    document.body.appendChild(toastEl);

  }

  toastEl.textContent = message;

  toastEl.classList.add('is-visible');

  if (toastTimer) {

    clearTimeout(toastTimer);

  }

  toastTimer = setTimeout(() => {

    toastEl.classList.remove('is-visible');

  }, 2400);

}

function setupNavigationEvents() {

  const startBtn = document.getElementById('start-studio-btn');

  const workspaceSection = document.getElementById('studio-workspace');

  if (startBtn && workspaceSection) {

    startBtn.addEventListener('click', () => {

      workspaceSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

    });

  }

}

function getFilteredSongs() {

  const query = uiState.searchQuery.trim().toLowerCase();

  const catalog = getAllAvailableSongs(SONGS_DATA);

  const seenIds = new Set();

  return catalog.filter((song) => {

    if (!song || !song.id || seenIds.has(song.id)) return false;

    seenIds.add(song.id);

    if (!songBelongsToCategory(song, uiState.selectedCategory)) {

      return false;

    }

    if (!query) return true;

    const catsText = getSongCategories(song).join(' ');

    const unitText = Array.isArray(song.unitMembers) ? song.unitMembers.join(' ') : '';

    const yearText = song.year ? String(song.year) : '';

    const targetText = `${song.title} ${song.artist || 'NMIXX'} ${song.release || ''} ${catsText} ${unitText} ${yearText} ${song.kind || ''} ${song.note || ''}`.toLowerCase();

    return targetText.includes(query);

  });

}

function renderSongLibraryPanel() {

  const panelBody = document.querySelector('#panel-song-library .panel-body');

  if (!panelBody) return;

  panelBody.classList.remove('placeholder-body');

  const categories = ['ALL', ...SONG_CATEGORIES];

  const allCatalog = getAllAvailableSongs(SONGS_DATA);

  const filteredSongs = getFilteredSongs();

  const currentState = getAppState();

  panelBody.innerHTML = `
<div class="library-controls">
<div class="search-box">
<input

          type="search"

          id="song-search-input"

          class="search-input"

          placeholder="曲名・年・メンバー・バージョン・カテゴリーで検索"

          value="${escapeHtml(uiState.searchQuery)}"

          aria-label="楽曲を検索"
>

        ${

          uiState.searchQuery

            ? '<button type="button" id="clear-search-btn" class="clear-search-btn" aria-label="検索をクリア">×</button>'

            : ''

        }
</div>
<div class="category-tabs" role="tablist" aria-label="楽曲カテゴリーフィルター">

        ${categories

          .map((cat) => {

            const label = cat === 'ALL' ? 'ALL' : cat;

            const isActive = uiState.selectedCategory === cat;

            const activeClass = isActive ? 'is-active' : '';

            return `<button type="button" role="tab" aria-selected="${isActive ? 'true' : 'false'}" class="category-chip ${activeClass}" data-category="${escapeHtml(cat)}">${escapeHtml(label)}</button>`;

          })

          .join('')}
</div>
<div class="library-meta">
<span>表示中: <strong>${filteredSongs.length}</strong> 曲（収録全${allCatalog.length}曲）</span>
</div>
</div>
<ul class="song-list" id="song-library-list" aria-label="楽曲一覧">

      ${

        filteredSongs.length > 0

          ? filteredSongs

              .map((song) => {

                const isAdded = isSongInSetlist(song.id, currentState.setlist);

                const ytUrl = buildYouTubeWatchOrSearchUrl(song);

                const kindMeta = getSongKindMeta(song.kind);

                const artistName = song.artist || 'NMIXX';

                const songCats = getSongCategories(song);

                const primaryCat = songCats[0] || song.category || '';

                const yearLabel = song.year ? `${song.year}` : '';

                return `
<li class="song-item ${isAdded ? 'is-selected' : ''}">
<div class="song-info">
<div class="song-title-row">
<span class="kind-badge kind-badge--${getKindSlug(kindMeta.value)}">${escapeHtml(kindMeta.shortLabel)}</span>
<span class="song-title">${escapeHtml(song.title)}</span>

                        ${

                          isAdded

                            ? '<span class="added-count-badge">セトリ登録済</span>'

                            : ''

                        }
</div>
<div class="song-meta">
<span class="song-artist">${escapeHtml(artistName)}</span>

                        ${

                          primaryCat

                            ? `<span class="song-dot">•</span><span class="song-category-label">${escapeHtml(primaryCat)}</span>`

                            : ''

                        }

                        ${

                          yearLabel

                            ? `<span class="song-dot">•</span><span class="song-year">${escapeHtml(yearLabel)}</span>`

                            : ''

                        }

                        ${

                          song.release

                            ? `<span class="song-dot">•</span><span class="song-release">${escapeHtml(song.release)}</span>`

                            : ''

                        }
<span class="song-dot">•</span>
<span class="song-duration">${formatDuration(song.durationSec)}</span>
</div>
<div class="song-action-row">
<a

                          href="${escapeHtml(ytUrl)}"

                          target="_blank"

                          rel="noopener noreferrer"

                          class="btn-song-youtube"

                          aria-label="${escapeHtml(song.title)} をYouTubeで開く"
>

                          YouTubeで開く ↗
</a>
</div>
</div>
<button

                      type="button"

                      class="btn-add-song ${isAdded ? 'is-added' : ''}"

                      data-song-id="${escapeHtml(song.id)}"

                      ${isAdded ? 'disabled' : ''}

                      aria-label="${escapeHtml(song.title)} をセトリに追加"
>

                      ${isAdded ? '追加済' : 'セトリに追加'}
</button>
</li>

                `;

              })

              .join('')

          : `
<li class="empty-library-message">

              一致する楽曲が見つかりませんでした。検索ワードやカテゴリーを変更してください。
</li>

          `

      }
</ul>

  `;

  bindLibraryEvents();

}

function bindLibraryEvents() {

  const searchInput = document.getElementById('song-search-input');

  const clearBtn = document.getElementById('clear-search-btn');

  const categoryButtons = document.querySelectorAll('.category-chip');

  const addButtons = document.querySelectorAll('.btn-add-song');

  if (searchInput) {

    searchInput.addEventListener('input', (e) => {

      uiState.searchQuery = e.target.value;

      renderSongLibraryPanel();

      const nextInput = document.getElementById('song-search-input');

      if (nextInput) {

        nextInput.focus();

        const len = nextInput.value.length;

        nextInput.setSelectionRange(len, len);

      }

    });

  }

  if (clearBtn) {

    clearBtn.addEventListener('click', () => {

      uiState.searchQuery = '';

      renderSongLibraryPanel();

      const nextInput = document.getElementById('song-search-input');

      if (nextInput) nextInput.focus();

    });

  }

  categoryButtons.forEach((btn) => {

    btn.addEventListener('click', () => {

      const cat = btn.getAttribute('data-category');

      if (cat) {

        uiState.selectedCategory = cat;

        renderSongLibraryPanel();

      }

    });

  });

  addButtons.forEach((btn) => {

    btn.addEventListener('click', () => {

      const songId = btn.getAttribute('data-song-id');

      const targetSong = getAllAvailableSongs(SONGS_DATA).find((s) => s.id === songId);

      if (!targetSong) return;

      const result = addSongToSetlist(targetSong, 'MAIN STAGE');

      if (!result.added) {

        showToast(`「${targetSong.title}」はすでにセトリに追加されています`);

        return;

      }

      uiState.generatedShareUrl = '';

      renderSongLibraryPanel();

      renderSetlistEditorPanel();

      renderPosterPreviewPanel();

      showToast(`「${targetSong.title}」をセトリに追加しました`);

    });

  });

}

function renderSetlistEditorPanel() {

  const panelBody = document.querySelector('#panel-setlist-editor .panel-body');

  if (!panelBody) return;

  panelBody.classList.remove('placeholder-body');

  const state = getAppState();

  const { count, totalSeconds } = getSetlistStats(state.setlist);

  const breakdown = getSectionBreakdown(state.setlist);

  const totalItems = state.setlist.length;

  const maxSelectable = Math.max(1, getAllAvailableSongs(SONGS_DATA).length);

  const countOptions = [6, 8, 10, 12, 15, 20].filter((n) => n <= maxSelectable);

  panelBody.innerHTML = `
<div class="setlist-summary-bar">
<div class="summary-stat">
<span class="summary-label">TOTAL SONGS</span>
<strong class="summary-value" id="total-song-count">${count} <small>曲</small></strong>
</div>
<div class="summary-divider"></div>
<div class="summary-stat">
<span class="summary-label">TOTAL RUNTIME</span>
<strong class="summary-value" id="total-runtime">${formatDuration(totalSeconds)}</strong>
</div>
</div>
<div class="random-generator-box">
<label class="random-count-label" for="random-count-select">
<span>ランダム生成</span>
<select id="random-count-select" class="random-count-select" aria-label="ランダム生成する曲数">

          ${countOptions

            .map(

              (num) =>

                `<option value="${num}" ${uiState.randomSongCount === num ? 'selected' : ''}>${num}曲</option>`

            )

            .join('')}
</select>
</label>
<button type="button" id="generate-random-btn" class="btn-random-generate">

        🎲 ランダムセトリ生成
</button>
</div>

    ${

      totalItems > 0

        ? `
<div class="section-breakdown-bar" aria-label="セクション別内訳">

            ${breakdown

              .map(

                (sec) => `
<span class="breakdown-chip section-badge--${getSectionSlug(sec.section)}">

                    ${escapeHtml(sec.section)}: <strong>${sec.count}</strong>曲
</span>

                `

              )

              .join('')}
</div>
<div class="setlist-toolbar">
<span class="toolbar-hint">ドラッグ または ↑↓ で曲順変更</span>
<button type="button" id="clear-setlist-btn" class="btn-clear-setlist" aria-label="セットリストをすべて削除">

              すべて削除
</button>
</div>
<ol class="setlist-items" id="setlist-items-list" aria-label="セットリスト曲順">

            ${state.setlist

              .map((entry, index) => {

                const isFirst = index === 0;

                const isLast = index === totalItems - 1;

                const currentSection = entry.section || 'MAIN STAGE';

                const sectionSlug = getSectionSlug(currentSection);

                const kindMeta = getSongKindMeta(entry.song.kind);

                return `
<li

                    class="setlist-row"

                    draggable="true"

                    data-index="${index}"

                    data-uid="${escapeHtml(entry.uid)}"
>
<span class="drag-handle" title="ドラッグして並べ替え" aria-hidden="true">⋮⋮</span>
<span class="setlist-order">${String(index + 1).padStart(2, '0')}</span>
<div class="setlist-song-info">
<div class="setlist-title-line">
<span class="setlist-song-title">${escapeHtml(entry.song.title)}</span>
<span class="kind-badge kind-badge--${getKindSlug(kindMeta.value)}">${escapeHtml(kindMeta.shortLabel)}</span>
<select

                          class="section-select section-badge--${sectionSlug}"

                          data-uid="${escapeHtml(entry.uid)}"

                          aria-label="${escapeHtml(entry.song.title)} のステージセクション"
>

                          ${SETLIST_SECTIONS.map(

                            (sec) =>

                              `<option value="${escapeHtml(sec)}" ${currentSection === sec ? 'selected' : ''}>${escapeHtml(sec)}</option>`

                          ).join('')}
</select>
</div>
<span class="setlist-song-sub">${escapeHtml(entry.song.artist || 'NMIXX')}${entry.song.year ? ` • ${escapeHtml(String(entry.song.year))}` : ''}${entry.song.release ? ` • ${escapeHtml(entry.song.release)}` : ''} • ${formatDuration(entry.song.durationSec)}</span>
</div>
<div class="setlist-row-actions">
<button

                        type="button"

                        class="btn-row-icon btn-move-up"

                        data-index="${index}"

                        ${isFirst ? 'disabled' : ''}

                        aria-label="${escapeHtml(entry.song.title)} を1つ上へ移動"

                        title="上へ移動"
>

                        ↑
</button>
<button

                        type="button"

                        class="btn-row-icon btn-move-down"

                        data-index="${index}"

                        ${isLast ? 'disabled' : ''}

                        aria-label="${escapeHtml(entry.song.title)} を1つ下へ移動"

                        title="下へ移動"
>

                        ↓
</button>
<button

                        type="button"

                        class="btn-row-icon btn-remove-song"

                        data-uid="${escapeHtml(entry.uid)}"

                        data-title="${escapeHtml(entry.song.title)}"

                        aria-label="${escapeHtml(entry.song.title)} を削除"

                        title="削除"
>

                        ×
</button>
</div>
</li>

                `;

              })

              .join('')}
</ol>

        `

        : `
<div class="setlist-empty-state">
<p class="setlist-empty-title">まだ曲が選択されていません</p>
<p class="setlist-empty-desc">左の「楽曲ライブラリ」から追加するか、「ランダムセトリ生成」を押して作成しましょう。</p>
</div>

        `

    }

  `;

  bindSetlistEvents();

}

function bindSetlistEvents() {

  const randomCountSelect = document.getElementById('random-count-select');

  const generateRandomBtn = document.getElementById('generate-random-btn');

  const sectionSelects = document.querySelectorAll('.section-select');

  const clearAllBtn = document.getElementById('clear-setlist-btn');

  const moveUpButtons = document.querySelectorAll('.btn-move-up');

  const moveDownButtons = document.querySelectorAll('.btn-move-down');

  const removeButtons = document.querySelectorAll('.btn-remove-song');

  const setlistRows = document.querySelectorAll('.setlist-row');

  if (randomCountSelect) {

    randomCountSelect.addEventListener('change', (e) => {

      uiState.randomSongCount = Number(e.target.value) || 10;

    });

  }

  if (generateRandomBtn) {

    generateRandomBtn.addEventListener('click', () => {

      const pool = getAllAvailableSongs(SONGS_DATA);

      const generated = generateRandomSetlist(pool, uiState.randomSongCount);

      uiState.generatedShareUrl = '';

      renderSongLibraryPanel();

      renderSetlistEditorPanel();

      renderPosterPreviewPanel();

      showToast(`${generated.length}曲のランダムセトリを生成しました`);

    });

  }

  sectionSelects.forEach((selectEl) => {

    selectEl.addEventListener('mousedown', (e) => {

      e.stopPropagation();

      const row = selectEl.closest('.setlist-row');

      if (row) row.setAttribute('draggable', 'false');

    });

    const restoreDraggable = () => {

      const row = selectEl.closest('.setlist-row');

      if (row) row.setAttribute('draggable', 'true');

    };

    selectEl.addEventListener('mouseup', restoreDraggable);

    selectEl.addEventListener('blur', restoreDraggable);

    selectEl.addEventListener('change', (e) => {

      const uid = selectEl.getAttribute('data-uid');

      const nextSection = e.target.value;

      if (uid) {

        updateSongSection(uid, nextSection);

        uiState.generatedShareUrl = '';

        renderSetlistEditorPanel();

        renderPosterPreviewPanel();

        showToast(`「${nextSection}」に変更しました`);

      }

    });

  });

  if (clearAllBtn) {

    clearAllBtn.addEventListener('click', () => {

      clearSetlist();

      uiState.generatedShareUrl = '';

      renderSongLibraryPanel();

      renderSetlistEditorPanel();

      renderPosterPreviewPanel();

      showToast('セットリストをクリアしました');

    });

  }

  moveUpButtons.forEach((btn) => {

    btn.addEventListener('click', () => {

      const index = Number(btn.getAttribute('data-index'));

      moveSongInSetlist(index, -1);

      uiState.generatedShareUrl = '';

      renderSetlistEditorPanel();

      renderPosterPreviewPanel();

    });

  });

  moveDownButtons.forEach((btn) => {

    btn.addEventListener('click', () => {

      const index = Number(btn.getAttribute('data-index'));

      moveSongInSetlist(index, 1);

      uiState.generatedShareUrl = '';

      renderSetlistEditorPanel();

      renderPosterPreviewPanel();

    });

  });

  removeButtons.forEach((btn) => {

    btn.addEventListener('click', () => {

      const uid = btn.getAttribute('data-uid');

      const title = btn.getAttribute('data-title') || '';

      if (uid) {

        removeSongFromSetlist(uid);

        uiState.generatedShareUrl = '';

        renderSongLibraryPanel();

        renderSetlistEditorPanel();

        renderPosterPreviewPanel();

        showToast(`「${title}」を削除しました`);

      }

    });

  });

  setlistRows.forEach((row) => {

    row.addEventListener('dragstart', (e) => {

      const index = Number(row.getAttribute('data-index'));

      uiState.draggedIndex = index;

      row.classList.add('is-dragging');

      if (e.dataTransfer) {

        e.dataTransfer.effectAllowed = 'move';

        e.dataTransfer.setData('text/plain', String(index));

      }

    });

    row.addEventListener('dragover', (e) => {

      e.preventDefault();

      if (e.dataTransfer) {

        e.dataTransfer.dropEffect = 'move';

      }

      const targetIndex = Number(row.getAttribute('data-index'));

      if (uiState.draggedIndex !== null && uiState.draggedIndex !== targetIndex) {

        row.classList.add('is-drag-over');

      }

    });

    row.addEventListener('dragleave', () => {

      row.classList.remove('is-drag-over');

    });

    row.addEventListener('drop', (e) => {

      e.preventDefault();

      row.classList.remove('is-drag-over');

      const targetIndex = Number(row.getAttribute('data-index'));

      if (uiState.draggedIndex !== null && uiState.draggedIndex !== targetIndex) {

        reorderSetlist(uiState.draggedIndex, targetIndex);

        uiState.draggedIndex = null;

        uiState.generatedShareUrl = '';

        renderSetlistEditorPanel();

        renderPosterPreviewPanel();

        showToast('曲順を変更しました');

      }

    });

    row.addEventListener('dragend', () => {

      uiState.draggedIndex = null;

      document.querySelectorAll('.setlist-row').forEach((item) => {

        item.classList.remove('is-dragging', 'is-drag-over');

      });

    });

  });

}

function buildFontSelectHtml(targetKey, labelText, selectedFontId) {

  return `
<label class="font-select-item">
<span>${escapeHtml(labelText)}</span>
<select

        class="poster-font-select"

        data-font-target="${escapeHtml(targetKey)}"

        aria-label="${escapeHtml(labelText)} のフォント"
>

        ${POSTER_FONT_OPTIONS.map(

          (opt) =>

            `<option value="${escapeHtml(opt.id)}" ${selectedFontId === opt.id ? 'selected' : ''}>${escapeHtml(opt.name)}</option>`

        ).join('')}
</select>
</label>

  `;

}

function buildGroupedPosterSections(setlist, showSections) {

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

function renderPosterPreviewPanel() {

  const panelBody = document.querySelector('#panel-poster-preview .panel-body');

  if (!panelBody) return;

  panelBody.classList.remove('placeholder-body');

  const state = getAppState();

  const { liveInfo, posterTheme, posterFonts, posterLayout, setlist, savedSlots } = state;

  const layoutOpts = posterLayout || {

    style: 'standard',

    showDuration: true,

    showSections: true,

    showKindBadges: true

  };

  const { count, totalSeconds } = getSetlistStats(setlist);

  const groupedSections = buildGroupedPosterSections(setlist, layoutOpts.showSections);

  const activeShareUrl = uiState.generatedShareUrl || buildShareUrl(state);

  const shareText = buildShareText(state, activeShareUrl);

  const xIntentHref = buildXIntentUrl(shareText);

  const fontTitleCss = getPosterFontOption(posterFonts.title).cssFamily;

  const fontSubtitleCss = getPosterFontOption(posterFonts.subtitle).cssFamily;

  const fontTrackCss = getPosterFontOption(posterFonts.track).cssFamily;

  const fontSectionCss = getPosterFontOption(posterFonts.section).cssFamily;

  const fontMetaCss = getPosterFontOption(posterFonts.meta).cssFamily;

  panelBody.innerHTML = `
<div class="poster-studio-scroll">
<div class="poster-export-bar">
<button type="button" id="download-poster-png-btn" class="btn-export-png">

          🖼 PNGポスターを保存
</button>
<button type="button" id="toggle-export-preview-btn" class="btn-export-check" aria-expanded="${uiState.exportPreviewUrl ? 'true' : 'false'}">

          ${uiState.exportPreviewUrl ? '画像を閉じる' : 'PNG画像を確認'}
</button>
</div>

      ${

        uiState.exportPreviewUrl

          ? `
<div class="exported-image-box" id="exported-image-box">
<div class="exported-image-head">
<span>GENERATED PNG (1200×${renderPosterToCanvas(state).height})</span>
<button type="button" id="close-export-preview-btn" class="btn-close-export" aria-label="書き出し画像を閉じる">×</button>
</div>
<img

                src="${uiState.exportPreviewUrl}"

                alt="生成されたライブポスターPNGプレビュー"

                class="exported-poster-img"
>
</div>

          `

          : ''

      }
<fieldset class="poster-control-group share-control-group">
<legend class="poster-group-label">SHARE SETLIST</legend>
<div class="share-url-row">
<input

            type="text"

            id="share-url-input"

            class="share-url-input"

            readonly

            value="${escapeHtml(activeShareUrl)}"

            aria-label="共有用URL"
>
<button type="button" id="copy-share-url-btn" class="btn-share-action">

            URLコピー
</button>
</div>
<div class="share-buttons-row">
<button type="button" id="copy-setlist-text-btn" class="btn-share-secondary">

            📋 セトリ文面コピー
</button>
<a

            id="share-on-x-link"

            href="${escapeHtml(xIntentHref)}"

            target="_blank"

            rel="noopener noreferrer"

            class="btn-share-x"
>

            𝕏 でシェア
</a>
</div>
</fieldset>
<fieldset class="poster-control-group storage-control-group">
<legend class="poster-group-label">SAVED SNAPSHOTS (AUTO-SAVED)</legend>
<div class="storage-actions-row">
<button type="button" id="save-snapshot-btn" class="btn-save-slot">

            💾 現在のセトリを保存
</button>
<button type="button" id="reset-studio-btn" class="btn-reset-studio">

            ↺ 初期リセット
</button>
</div>

        ${

          Array.isArray(savedSlots) && savedSlots.length > 0

            ? `
<ul class="saved-slots-list" id="saved-slots-list" aria-label="保存済みセットリスト一覧">

                ${savedSlots

                  .map(

                    (slot) => `
<li class="saved-slot-item">
<div class="saved-slot-meta">
<span class="saved-slot-title">${escapeHtml(slot.liveInfo?.title || 'UNTITLED')}</span>
<span class="saved-slot-sub">${escapeHtml(slot.savedAt || '')} • ${slot.setlist?.length || 0}曲</span>
</div>
<div class="saved-slot-btns">
<button

                            type="button"

                            class="btn-load-slot"

                            data-slot-id="${escapeHtml(slot.id)}"
>

                            読込
</button>
<button

                            type="button"

                            class="btn-delete-slot"

                            data-slot-id="${escapeHtml(slot.id)}"

                            aria-label="${escapeHtml(slot.liveInfo?.title || '保存枠')} を削除"
>

                            ×
</button>
</div>
</li>

                    `

                  )

                  .join('')}
</ul>

            `

            : `
<p class="saved-slots-empty">自動保存に加えて、任意のセトリを最大8件まで保存できます。</p>

            `

        }
</fieldset>
<fieldset class="poster-control-group">
<legend class="poster-group-label">LIVE DETAILS</legend>
<div class="poster-form-grid">
<label class="poster-field poster-field--full">
<span>ライブタイトル</span>
<input

              type="text"

              id="poster-title-input"

              class="poster-input"

              maxlength="60"

              value="${escapeHtml(liveInfo.title)}"

              placeholder="例: MIXXTOPIA : NEW HORIZON"
>
</label>
<label class="poster-field poster-field--full">
<span>サブタイトル</span>
<input

              type="text"

              id="poster-subtitle-input"

              class="poster-input"

              maxlength="60"

              value="${escapeHtml(liveInfo.subtitle)}"

              placeholder="例: NMIXX LIVE TOUR CONCEPT"
>
</label>
<label class="poster-field">
<span>公演日</span>
<input

              type="text"

              id="poster-date-input"

              class="poster-input"

              maxlength="24"

              value="${escapeHtml(liveInfo.date)}"

              placeholder="2026.12.19"
>
</label>
<label class="poster-field">
<span>作成者名（PRODUCER）</span>
<input

              type="text"

              id="poster-producer-input"

              class="poster-input"

              maxlength="24"

              value="${escapeHtml(liveInfo.producer)}"

              placeholder="HatoReto"
>
</label>
</div>
</fieldset>
<fieldset class="poster-control-group">
<legend class="poster-group-label">POSTER FONTS (5 ELEMENTS)</legend>
<div class="font-quick-all-row">
<label class="font-all-label" for="apply-all-font-select">
<span>全要素一括変更</span>
<select id="apply-all-font-select" class="poster-font-select" aria-label="全要素に一括適用するフォント">
<option value="">-- 選択して一括適用 --</option>

              ${POSTER_FONT_OPTIONS.map(

                (opt) => `<option value="${escapeHtml(opt.id)}">${escapeHtml(opt.name)}</option>`

              ).join('')}
</select>
</label>
</div>
<div class="font-grid">

          ${buildFontSelectHtml('title', 'ライブタイトル', posterFonts.title)}

          ${buildFontSelectHtml('subtitle', 'サブタイトル', posterFonts.subtitle)}

          ${buildFontSelectHtml('track', '楽曲名', posterFonts.track)}

          ${buildFontSelectHtml('section', 'セクション名', posterFonts.section)}

          ${buildFontSelectHtml('meta', 'その他テキスト', posterFonts.meta)}
</div>
</fieldset>
<fieldset class="poster-control-group">
<legend class="poster-group-label">POSTER THEME &amp; CUSTOM COLOR (8 PRESETS)</legend>
<div class="theme-preset-list" role="group" aria-label="ポスターテーマプリセット">

          ${POSTER_THEME_PRESETS.map((preset) => {

            const isActive = posterTheme.preset === preset.id;

            return `
<button

                type="button"

                class="theme-preset-chip ${isActive ? 'is-active' : ''}"

                aria-pressed="${isActive ? 'true' : 'false'}"

                data-preset-id="${escapeHtml(preset.id)}"
>
<span class="preset-swatch" style="background: ${escapeHtml(preset.bgColor)}; border-color: ${escapeHtml(preset.accentColor)};"></span>
<span>${escapeHtml(preset.name)}</span>
</button>

            `;

          }).join('')}
</div>
<div class="custom-color-row">
<label class="color-picker-item">
<span>背景色</span>
<input type="color" id="custom-bg-color" value="${escapeHtml(posterTheme.bgColor)}" aria-label="ポスター背景色">
</label>
<label class="color-picker-item">
<span>アクセント</span>
<input type="color" id="custom-accent-color" value="${escapeHtml(posterTheme.accentColor)}" aria-label="ポスターアクセントカラー">
</label>
<label class="color-picker-item">
<span>文字色</span>
<input type="color" id="custom-text-color" value="${escapeHtml(posterTheme.textColor)}" aria-label="ポスター文字色">
</label>
</div>
<div class="color-hex-adjust-row">
<input

            type="text"

            id="hex-bg-input"

            class="hex-code-input"

            maxlength="7"

            value="${escapeHtml(posterTheme.bgColor.toUpperCase())}"

            aria-label="背景HEXコード"
>
<input

            type="text"

            id="hex-accent-input"

            class="hex-code-input"

            maxlength="7"

            value="${escapeHtml(posterTheme.accentColor.toUpperCase())}"

            aria-label="アクセントHEXコード"
>
<input

            type="text"

            id="hex-text-input"

            class="hex-code-input"

            maxlength="7"

            value="${escapeHtml(posterTheme.textColor.toUpperCase())}"

            aria-label="文字HEXコード"
>
</div>
<div class="color-quick-tools">
<button type="button" id="swap-bg-text-btn" class="btn-color-tool">⇄ 背景・文字反転</button>
<button type="button" id="high-contrast-text-btn" class="btn-color-tool">◐ 文字色自動最適化</button>
</div>
</fieldset>
<fieldset class="poster-control-group">
<legend class="poster-group-label">LAYOUT &amp; DISPLAY OPTIONS</legend>
<div class="layout-style-row">
<span class="layout-style-label">レイアウト</span>
<div class="layout-chip-group" role="group" aria-label="ポスターレイアウトスタイル">

            ${POSTER_LAYOUT_OPTIONS.map((opt) => {

              const active = layoutOpts.style === opt.id;

              return `
<button

                  type="button"

                  class="layout-chip ${active ? 'is-active' : ''}"

                  aria-pressed="${active ? 'true' : 'false'}"

                  data-layout-style="${escapeHtml(opt.id)}"
>

                  ${escapeHtml(opt.name)}
</button>

              `;

            }).join('')}
</div>
</div>
<div class="display-toggles-grid">
<label class="toggle-option-label">
<input type="checkbox" id="toggle-show-duration" ${layoutOpts.showDuration ? 'checked' : ''}>
<span>再生時間を表示</span>
</label>
<label class="toggle-option-label">
<input type="checkbox" id="toggle-show-sections" ${layoutOpts.showSections ? 'checked' : ''}>
<span>セクション見出しを表示</span>
</label>
<label class="toggle-option-label toggle-option-label--full">
<input type="checkbox" id="toggle-show-kind-badges" ${layoutOpts.showKindBadges ? 'checked' : ''}>
<span>種別バッジを表示</span>
</label>
</div>
</fieldset>
<div class="poster-preview-wrapper">
<div class="preview-header-row">
<span class="poster-group-label">LIVE PREVIEW</span>
<span class="preview-mode-badge">

            ${posterTheme.preset === 'custom' ? 'CUSTOM' : escapeHtml(posterTheme.preset.toUpperCase())} / ${escapeHtml(layoutOpts.style.toUpperCase())}
</span>
</div>
<article

          id="live-poster-preview"

          class="live-poster-canvas layout-style--${escapeHtml(layoutOpts.style)}"

          aria-label="ライブポスタープレビュー"

          style="

            --poster-bg: ${escapeHtml(posterTheme.bgColor)};

            --poster-accent: ${escapeHtml(posterTheme.accentColor)};

            --poster-text: ${escapeHtml(posterTheme.textColor)};

            --pf-title: ${escapeHtml(fontTitleCss)};

            --pf-subtitle: ${escapeHtml(fontSubtitleCss)};

            --pf-track: ${escapeHtml(fontTrackCss)};

            --pf-section: ${escapeHtml(fontSectionCss)};

            --pf-meta: ${escapeHtml(fontMetaCss)};

          "
>
<header class="poster-head">
<span class="poster-eyebrow">MIXX SETLIST STUDIO</span>
<h3 class="poster-main-title" id="preview-poster-title">${escapeHtml(liveInfo.title || 'UNTITLED NMIXX LIVE')}</h3>
<p class="poster-sub-title" id="preview-poster-subtitle">${escapeHtml(liveInfo.subtitle || '')}</p>
<div class="poster-meta-strip">
<span id="preview-poster-date">${escapeHtml(liveInfo.date || 'TBA')}</span>
<span>•</span>
<span>PRODUCED BY <strong id="preview-poster-producer">${escapeHtml(liveInfo.producer || 'HatoReto')}</strong></span>
</div>
</header>
<div class="poster-setlist-body" id="preview-poster-setlist">

            ${

              groupedSections.length > 0

                ? groupedSections

                    .map(

                      (group) => `
<div class="poster-section-block">

                          ${

                            group.section

                              ? `<div class="poster-section-heading">${escapeHtml(group.section)}</div>`

                              : ''

                          }
<ul class="poster-track-list">

                            ${group.tracks

                              .map((t) => {

                                const kindMeta = getSongKindMeta(t.song.kind);

                                const showBadge =

                                  layoutOpts.showKindBadges &&

                                  Boolean(kindMeta.shortLabel) &&

                                  kindMeta.value !== 'OFFICIAL RELEASE';

                                return `
<li class="poster-track-item">
<span class="poster-track-num">${String(t.trackNumber).padStart(2, '0')}</span>
<span class="poster-track-name">

                                      ${

                                        showBadge

                                          ? `<span class="poster-inline-kind">[${escapeHtml(kindMeta.shortLabel)}]</span> `

                                          : ''

                                      }${escapeHtml(t.song.title)}
</span>

                                    ${

                                      layoutOpts.showDuration

                                        ? `<span class="poster-track-time">${formatDuration(t.song.durationSec)}</span>`

                                        : ''

                                    }
</li>

                                `;

                              })

                              .join('')}
</ul>
</div>

                      `

                    )

                    .join('')

                : `
<div class="poster-empty-tracks">
<p>セットリストに曲を追加すると、ここにプレビューが表示されます。</p>
</div>

                `

            }
</div>
<footer class="poster-foot">
<span>${count} SONGS</span>
<span>TOTAL ${formatDuration(totalSeconds)}</span>
</footer>
</article>
</div>
</div>

  `;

  bindPosterPreviewEvents();

}

function applyFontsToPreviewDom(fontsObj) {

  const canvasEl = document.getElementById('live-poster-preview');

  if (!canvasEl) return;

  canvasEl.style.setProperty('--pf-title', getPosterFontOption(fontsObj.title).cssFamily);

  canvasEl.style.setProperty('--pf-subtitle', getPosterFontOption(fontsObj.subtitle).cssFamily);

  canvasEl.style.setProperty('--pf-track', getPosterFontOption(fontsObj.track).cssFamily);

  canvasEl.style.setProperty('--pf-section', getPosterFontOption(fontsObj.section).cssFamily);

  canvasEl.style.setProperty('--pf-meta', getPosterFontOption(fontsObj.meta).cssFamily);

}

function refreshShareControls() {

  const state = getAppState();

  const shareUrl = buildShareUrl(state);

  uiState.generatedShareUrl = shareUrl;

  const urlInput = document.getElementById('share-url-input');

  if (urlInput) {

    urlInput.value = shareUrl;

  }

  const xLink = document.getElementById('share-on-x-link');

  if (xLink) {

    xLink.href = buildXIntentUrl(buildShareText(state, shareUrl));

  }

}

function getRelativeLuminance(hexColor) {

  const clean = String(hexColor || '#000000').replace('#', '');

  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 0;

  const toChannel = (pair) => {

    const v = parseInt(pair, 16) / 255;

    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;

  };

  const r = toChannel(clean.slice(0, 2));

  const g = toChannel(clean.slice(2, 4));

  const b = toChannel(clean.slice(4, 6));

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;

}

function bindPosterPreviewEvents() {

  const downloadBtn = document.getElementById('download-poster-png-btn');

  const togglePreviewBtn = document.getElementById('toggle-export-preview-btn');

  const closePreviewBtn = document.getElementById('close-export-preview-btn');

  const copyShareUrlBtn = document.getElementById('copy-share-url-btn');

  const copySetlistTextBtn = document.getElementById('copy-setlist-text-btn');

  const saveSnapshotBtn = document.getElementById('save-snapshot-btn');

  const resetStudioBtn = document.getElementById('reset-studio-btn');

  const loadSlotButtons = document.querySelectorAll('.btn-load-slot');

  const deleteSlotButtons = document.querySelectorAll('.btn-delete-slot');

  const titleInput = document.getElementById('poster-title-input');

  const subtitleInput = document.getElementById('poster-subtitle-input');

  const dateInput = document.getElementById('poster-date-input');

  const producerInput = document.getElementById('poster-producer-input');

  const fontSelects = document.querySelectorAll('.poster-font-select[data-font-target]');

  const applyAllFontSelect = document.getElementById('apply-all-font-select');

  const presetButtons = document.querySelectorAll('.theme-preset-chip');

  const bgPicker = document.getElementById('custom-bg-color');

  const accentPicker = document.getElementById('custom-accent-color');

  const textPicker = document.getElementById('custom-text-color');

  const hexBgInput = document.getElementById('hex-bg-input');

  const hexAccentInput = document.getElementById('hex-accent-input');

  const hexTextInput = document.getElementById('hex-text-input');

  const swapBgTextBtn = document.getElementById('swap-bg-text-btn');

  const highContrastBtn = document.getElementById('high-contrast-text-btn');

  const layoutChips = document.querySelectorAll('.layout-chip');

  const showDurationCb = document.getElementById('toggle-show-duration');

  const showSectionsCb = document.getElementById('toggle-show-sections');

  const showKindBadgesCb = document.getElementById('toggle-show-kind-badges');

  if (downloadBtn) {

    downloadBtn.addEventListener('click', () => {

      try {

        const currentState = getAppState();

        const { filename, dataUrl } = downloadPosterPng(currentState);

        uiState.exportPreviewUrl = dataUrl;

        renderPosterPreviewPanel();

        showToast(`「${filename}」を保存しました`);

      } catch (err) {

        console.error('[MIXX SETLIST STUDIO] PNG export failed:', err);

        showToast('PNGの生成に失敗しました');

      }

    });

  }

  if (togglePreviewBtn) {

    togglePreviewBtn.addEventListener('click', () => {

      if (uiState.exportPreviewUrl) {

        uiState.exportPreviewUrl = '';

      } else {

        const canvas = renderPosterToCanvas(getAppState());

        uiState.exportPreviewUrl = canvas.toDataURL('image/png');

      }

      renderPosterPreviewPanel();

    });

  }

  if (closePreviewBtn) {

    closePreviewBtn.addEventListener('click', () => {

      uiState.exportPreviewUrl = '';

      renderPosterPreviewPanel();

    });

  }

  if (copyShareUrlBtn) {

    copyShareUrlBtn.addEventListener('click', async () => {

      try {

        const state = getAppState();

        const shareUrl = buildShareUrl(state);

        uiState.generatedShareUrl = shareUrl;

        const urlInput = document.getElementById('share-url-input');

        if (urlInput) {

          urlInput.value = shareUrl;

          urlInput.select();

        }

        await copyTextToClipboard(shareUrl);

        showToast('共有URLをコピーしました');

      } catch (err) {

        console.error('[MIXX SETLIST STUDIO] Share URL copy failed:', err);

        showToast('URLのコピーに失敗しました');

      }

    });

  }

  if (copySetlistTextBtn) {

    copySetlistTextBtn.addEventListener('click', async () => {

      try {

        const state = getAppState();

        const shareUrl = uiState.generatedShareUrl || buildShareUrl(state);

        const text = buildShareText(state, shareUrl);

        await copyTextToClipboard(text);

        showToast('セットリスト文面をコピーしました');

      } catch (err) {

        console.error('[MIXX SETLIST STUDIO] Setlist text copy failed:', err);

        showToast('文面のコピーに失敗しました');

      }

    });

  }

  if (saveSnapshotBtn) {

    saveSnapshotBtn.addEventListener('click', () => {

      const saved = saveCurrentToSlot();

      renderPosterPreviewPanel();

      showToast(`「${saved.liveInfo.title || 'UNTITLED'}」を保存しました`);

    });

  }

  if (resetStudioBtn) {

    resetStudioBtn.addEventListener('click', () => {

      resetStudioToDefault();

      uiState.exportPreviewUrl = '';

      uiState.generatedShareUrl = '';

      if (window.location.hash && window.location.hash.startsWith('#mixx-setlist=')) {

        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);

      }

      renderAllPanels();

      showToast('初期状態にリセットしました');

    });

  }
 
loadSlotButtons.forEach((btn) => {

    btn.addEventListener('click', () => {

      const slotId = btn.getAttribute('data-slot-id');

      if (!slotId) return;

      const loaded = loadSlotIntoCurrent(slotId);

      if (loaded) {

        uiState.exportPreviewUrl = '';

        uiState.generatedShareUrl = '';

        renderAllPanels();

        showToast(`「${loaded.liveInfo.title || 'UNTITLED'}」を読み込みました`);

      }

    });

  });

  deleteSlotButtons.forEach((btn) => {

    btn.addEventListener('click', () => {

      const slotId = btn.getAttribute('data-slot-id');

      if (!slotId) return;

      deleteSavedSlot(slotId);

      renderPosterPreviewPanel();

      showToast('保存枠を削除しました');

    });

  });

  if (titleInput) {

    titleInput.addEventListener('input', (e) => {

      updateLiveInfo({ title: e.target.value });

      const previewTitle = document.getElementById('preview-poster-title');

      if (previewTitle) {

        previewTitle.textContent = e.target.value || 'UNTITLED NMIXX LIVE';

      }

      refreshShareControls();

    });

  }

  if (subtitleInput) {

    subtitleInput.addEventListener('input', (e) => {

      updateLiveInfo({ subtitle: e.target.value });

      const previewSub = document.getElementById('preview-poster-subtitle');

      if (previewSub) {

        previewSub.textContent = e.target.value || '';

      }

      refreshShareControls();

    });

  }

  if (dateInput) {

    dateInput.addEventListener('input', (e) => {

      updateLiveInfo({ date: e.target.value });

      const previewDate = document.getElementById('preview-poster-date');

      if (previewDate) {

        previewDate.textContent = e.target.value || 'TBA';

      }

      refreshShareControls();

    });

  }

  if (producerInput) {

    producerInput.addEventListener('input', (e) => {

      updateLiveInfo({ producer: e.target.value });

      const previewProducer = document.getElementById('preview-poster-producer');

      if (previewProducer) {

        previewProducer.textContent = e.target.value || 'HatoReto';

      }

      refreshShareControls();

    });

  }

  fontSelects.forEach((selectEl) => {

    selectEl.addEventListener('change', (e) => {

      const targetKey = selectEl.getAttribute('data-font-target');

      if (!targetKey) return;

      const updatedFonts = updatePosterFonts({ [targetKey]: e.target.value });

      uiState.exportPreviewUrl = '';

      uiState.generatedShareUrl = '';

      applyFontsToPreviewDom(updatedFonts);

      refreshShareControls();

      const chosenOption = getPosterFontOption(e.target.value);

      showToast(`フォントを「${chosenOption.name}」に変更しました`);

    });

  });

  if (applyAllFontSelect) {

    applyAllFontSelect.addEventListener('change', (e) => {

      const fontId = e.target.value;

      if (!fontId) return;

      applyAllPosterFonts(fontId);

      uiState.exportPreviewUrl = '';

      uiState.generatedShareUrl = '';

      renderPosterPreviewPanel();

      const chosenOption = getPosterFontOption(fontId);

      showToast(`全要素に「${chosenOption.name}」を適用しました`);

    });

  }

  presetButtons.forEach((btn) => {

    btn.addEventListener('click', () => {

      const presetId = btn.getAttribute('data-preset-id');

      if (presetId) {

        const applied = applyPosterPreset(presetId);

        uiState.exportPreviewUrl = '';

        uiState.generatedShareUrl = '';

        renderPosterPreviewPanel();

        showToast(`テーマ「${applied.preset.toUpperCase()}」を適用しました`);

      }

    });

  });

  const syncCustomColor = (patch, shouldRerender = false) => {

    const theme = updateCustomPosterColors(patch);

    uiState.exportPreviewUrl = '';

    uiState.generatedShareUrl = '';

    if (shouldRerender) {

      renderPosterPreviewPanel();

      return;

    }

    const canvasEl = document.getElementById('live-poster-preview');

    if (canvasEl) {

      canvasEl.style.setProperty('--poster-bg', theme.bgColor);

      canvasEl.style.setProperty('--poster-accent', theme.accentColor);

      canvasEl.style.setProperty('--poster-text', theme.textColor);

    }

    if (bgPicker) bgPicker.value = theme.bgColor;

    if (accentPicker) accentPicker.value = theme.accentColor;

    if (textPicker) textPicker.value = theme.textColor;

    if (hexBgInput) hexBgInput.value = theme.bgColor.toUpperCase();

    if (hexAccentInput) hexAccentInput.value = theme.accentColor.toUpperCase();

    if (hexTextInput) hexTextInput.value = theme.textColor.toUpperCase();

    const modeBadge = document.querySelector('.preview-mode-badge');

    if (modeBadge) {

      const curLayout = getAppState().posterLayout?.style || 'standard';

      modeBadge.textContent = `CUSTOM / ${curLayout.toUpperCase()}`;

    }

    document.querySelectorAll('.theme-preset-chip').forEach((chip) => {

      chip.classList.remove('is-active');

      chip.setAttribute('aria-pressed', 'false');

    });

    refreshShareControls();

  };

  if (bgPicker) {

    bgPicker.addEventListener('input', (e) => syncCustomColor({ bgColor: e.target.value }));

  }

  if (accentPicker) {

    accentPicker.addEventListener('input', (e) => syncCustomColor({ accentColor: e.target.value }));

  }

  if (textPicker) {

    textPicker.addEventListener('input', (e) => syncCustomColor({ textColor: e.target.value }));

  }

  const bindHexInput = (inputEl, key) => {

    if (!inputEl) return;

    inputEl.addEventListener('change', (e) => {

      let raw = String(e.target.value || '').trim();

      if (!raw.startsWith('#')) raw = `#${raw}`;

      if (/^#[0-9a-fA-F]{6}$/.test(raw)) {

        syncCustomColor({ [key]: raw.toUpperCase() });

      } else {

        inputEl.value = getAppState().posterTheme[key].toUpperCase();

      }

    });

  };

  bindHexInput(hexBgInput, 'bgColor');

  bindHexInput(hexAccentInput, 'accentColor');

  bindHexInput(hexTextInput, 'textColor');

  if (swapBgTextBtn) {

    swapBgTextBtn.addEventListener('click', () => {

      const cur = getAppState().posterTheme;

      syncCustomColor({

        bgColor: cur.textColor,

        textColor: cur.bgColor

      });

      showToast('背景色と文字色を入れ替えました');

    });

  }

  if (highContrastBtn) {

    highContrastBtn.addEventListener('click', () => {

      const cur = getAppState().posterTheme;

      const lum = getRelativeLuminance(cur.bgColor);

      const bestText = lum > 0.42 ? '#0F172A' : '#FFFFFF';

      syncCustomColor({ textColor: bestText });

      showToast(`背景に合わせて文字色を ${bestText} に最適化しました`);

    });

  }

  layoutChips.forEach((chip) => {

    chip.addEventListener('click', () => {

      const nextStyle = chip.getAttribute('data-layout-style');

      if (!nextStyle) return;

      updatePosterLayout({ style: nextStyle });

      uiState.exportPreviewUrl = '';

      uiState.generatedShareUrl = '';

      renderPosterPreviewPanel();

      showToast(`レイアウトを「${nextStyle.toUpperCase()}」に変更しました`);

    });

  });

  if (showDurationCb) {

    showDurationCb.addEventListener('change', (e) => {

      updatePosterLayout({ showDuration: e.target.checked });

      uiState.exportPreviewUrl = '';

      uiState.generatedShareUrl = '';

      renderPosterPreviewPanel();

    });

  }

  if (showSectionsCb) {

    showSectionsCb.addEventListener('change', (e) => {

      updatePosterLayout({ showSections: e.target.checked });

      uiState.exportPreviewUrl = '';

      uiState.generatedShareUrl = '';

      renderPosterPreviewPanel();

    });

  }

  if (showKindBadgesCb) {

    showKindBadgesCb.addEventListener('change', (e) => {

      updatePosterLayout({ showKindBadges: e.target.checked });

      uiState.exportPreviewUrl = '';

      uiState.generatedShareUrl = '';

      renderPosterPreviewPanel();

    });

  }

}

function escapeHtml(str) {

  return String(str)

    .replaceAll('&', '&amp;')

    .replaceAll('<', '&lt;')

    .replaceAll('>', '&gt;')

    .replaceAll('"', '&quot;')

    .replaceAll("'", '&#39;');

}
 
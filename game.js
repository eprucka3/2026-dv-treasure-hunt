/**
 * Deer Valley Christmas Pixel Quest — Game Engine & Custom Pixel VFX
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'dv_pixel_quest_v1';
  const CONFIG = window.QUEST_CONFIG;
  const STOPS = window.QUEST_STOPS;
  const SFX = window.RetroSFX;

  // ---------------------------------------------------------------------------
  // State Persistence (Offline-safe localStorage)
  // ---------------------------------------------------------------------------
  function defaultState() {
    return {
      hasStarted: false,
      startedAt: null,
      finishedAt: null,
      currentNextId: 1,
      defeatedIds: [],
      goldPoles: false,
      muted: false,
      stats: {
        totalDamage: 0,
        dodges: 0,
        cocoas: 0,
        hits: 0,
        damageTakenByBoss: {},
      },
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        ...defaultState(),
        ...parsed,
        stats: {
          ...defaultState().stats,
          ...(parsed.stats || {}),
          damageTakenByBoss: {
            ...((parsed.stats && parsed.stats.damageTakenByBoss) || {}),
          },
        },
      };
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  SFX.setMuted(Boolean(state.muted));

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore private browsing storage quota errors
    }
  }

  // ---------------------------------------------------------------------------
  // DOM References
  // ---------------------------------------------------------------------------
  const els = {
    hudProgressText: document.getElementById('hud-progress-text'),
    btnHomeHud: document.getElementById('btn-home-hud'),
    btnTrophyCase: document.getElementById('btn-trophy-case'),
    btnMute: document.getElementById('btn-mute'),

    screenTitle: document.getElementById('screen-title'),
    screenNext: document.getElementById('screen-next'),
    screenBattle: document.getElementById('screen-battle'),
    screenFinale: document.getElementById('screen-finale'),

    titleHeading: document.getElementById('title-heading'),
    startIntroTitle: document.getElementById('start-intro-title'),
    startIntroText: document.getElementById('start-intro-text'),
    btnStartQuest: document.getElementById('btn-start-quest'),

    nextStepLabel: document.getElementById('next-step-label'),
    nextBannerSub: document.getElementById('next-banner-sub'),
    nextMonsterTag: document.getElementById('next-monster-tag'),
    nextMonsterImg: document.getElementById('next-monster-img'),
    nextMonsterName: document.getElementById('next-monster-name'),
    nextMonsterClue: document.getElementById('next-monster-clue'),
    btnOpenCodeModal: document.getElementById('btn-open-code-modal'),

    battleLocBadge: document.getElementById('battle-loc-badge'),
    battleArena: document.getElementById('battle-arena'),
    bossNameHud: document.getElementById('boss-name-hud'),
    bossHpText: document.getElementById('boss-hp-text'),
    bossHpBar: document.getElementById('boss-hp-bar'),
    playerNameHud: document.getElementById('player-name-hud'),
    playerHpText: document.getElementById('player-hp-text'),
    playerHpBar: document.getElementById('player-hp-bar'),
    chargePips: document.getElementById('charge-pips'),
    fighterPlayer: document.getElementById('fighter-player'),
    fighterBoss: document.getElementById('fighter-boss'),
    battleBossImg: document.getElementById('battle-boss-img'),
    fighterAlly: document.getElementById('fighter-ally'),
    battleAllyImg: document.getElementById('battle-ally-img'),
    fxCanvas: document.getElementById('fx-canvas'),
    damageLayer: document.getElementById('damage-layer'),
    battleDialog: document.getElementById('battle-dialog'),
    battleLog: document.getElementById('battle-log'),
    battleControls: document.getElementById('battle-controls'),
    btnAttack: document.getElementById('btn-attack'),
    btnAttackIcon: document.getElementById('btn-attack-icon'),
    btnAttackLabel: document.getElementById('btn-attack-label'),
    btnPower: document.getElementById('btn-power'),
    btnPowerIcon: document.getElementById('btn-power-icon'),
    btnPowerLabel: document.getElementById('btn-power-label'),
    btnPowerSub: document.getElementById('btn-power-sub'),
    btnSpecial: document.getElementById('btn-special'),
    btnSpecialIcon: document.getElementById('btn-special-icon'),
    btnSpecialLabel: document.getElementById('btn-special-label'),
    battleEndActions: document.getElementById('battle-end-actions'),
    btnDiscoverNext: document.getElementById('btn-discover-next'),
    btnRetryBattle: document.getElementById('btn-retry-battle'),

    wrappedDots: document.getElementById('wrapped-dots'),
    finaleHeadline: document.getElementById('finale-headline'),
    finaleTrophyGrid: document.getElementById('finale-trophy-grid'),
    treasureTitle: document.getElementById('treasure-title'),
    treasureMessage: document.getElementById('treasure-message'),
    btnReplayOrion: document.getElementById('btn-replay-orion'),
    btnSlidePrev: document.getElementById('btn-slide-prev'),
    btnSlideNext: document.getElementById('btn-slide-next'),

    modalTrophies: document.getElementById('modal-trophies'),
    trophyGrid: document.getElementById('trophy-grid'),
    btnCloseTrophies: document.getElementById('btn-close-trophies'),
    btnResetQuest: document.getElementById('btn-reset-quest'),

    modalCode: document.getElementById('modal-code'),
    btnCloseCode: document.getElementById('btn-close-code'),
    codeForm: document.getElementById('code-form'),
    codeInput: document.getElementById('code-input'),
    codeError: document.getElementById('code-error'),

    modalDebug: document.getElementById('modal-debug'),
    btnCloseDebug: document.getElementById('btn-close-debug'),
    debugList: document.getElementById('debug-list'),
  };

  // ---------------------------------------------------------------------------
  // Custom Pixel-Art Attack VFX Renderer (Canvas)
  // ---------------------------------------------------------------------------
  const fxCtx = els.fxCanvas.getContext('2d');
  let fxFrameId = null;

  function clearFx() {
    if (fxFrameId) {
      cancelAnimationFrame(fxFrameId);
      fxFrameId = null;
    }
    fxCtx.clearRect(0, 0, els.fxCanvas.width, els.fxCanvas.height);
  }

  function pxRect(x, y, w, h, color) {
    fxCtx.fillStyle = color;
    fxCtx.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, Math.round(w / 4) * 4, Math.round(h / 4) * 4);
  }

  function runVfx(vfxName, durationMs = 560) {
    clearFx();
    const W = els.fxCanvas.width;
    const H = els.fxCanvas.height;
    const start = performance.now();

    return new Promise((resolve) => {
      function frame(now) {
        const t = Math.min(1, (now - start) / durationMs);
        fxCtx.clearRect(0, 0, W, H);
        drawEffect(vfxName, t, W, H);
        if (t < 1) {
          fxFrameId = requestAnimationFrame(frame);
        } else {
          fxCtx.clearRect(0, 0, W, H);
          fxFrameId = null;
          resolve();
        }
      }
      fxFrameId = requestAnimationFrame(frame);
    });
  }

  function drawEffect(name, t, W, H) {
    const px = 84; // Skier center X
    const py = 152; // Skier center Y
    const bx = 276; // Boss center X
    const by = 140; // Boss center Y

    switch (name) {
      case 'bark_wave': {
        // Cheerful retro sonic WOOF bark rings flying from Domino toward the boss!
        for (let r = 0; r < 3; r++) {
          const prog = Math.max(0, t - r * 0.12);
          const x = px + 36 + prog * (bx - px - 40);
          const h = 24 + prog * 30;
          pxRect(x, by - h / 2, 10, h, r % 2 === 0 ? '#ffca28' : '#ffffff');
          pxRect(x + 8, by - (h - 10) / 2, 6, Math.max(8, h - 10), '#7fd0ff');
        }
        if (t > 0.65) {
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const rad = (t - 0.65) * 90;
            pxRect(bx + Math.cos(ang) * rad, by + Math.sin(ang) * rad, 8, 8, i % 2 ? '#ffca28' : '#ffffff');
          }
        }
        break;
      }

      case 'powder_blast': {
        const x = px + 24 + t * (bx - px - 24);
        const r = 14 + Math.sin(t * Math.PI) * 26;
        pxRect(x - r, by - r, r * 2, r * 2, '#99e6ff');
        pxRect(x - r * 0.6, by - r * 0.6, r * 1.2, r * 1.2, '#ffffff');
        for (let i = 0; i < 10; i++) {
          const ang = t * 8 + i * 0.63;
          pxRect(x + Math.cos(ang) * (r + 12), by + Math.sin(ang) * (r + 12), 8, 8, i % 2 ? '#ffffff' : '#ffca28');
        }
        break;
      }

      case 'doggy_nap': {
        // Cute floating retro pixel Zzz bubbles rising above Domino!
        for (let i = 0; i < 3; i++) {
          const prog = Math.max(0, t - i * 0.16);
          const zx = px - 12 + i * 18 + Math.sin(prog * 8) * 6;
          const zy = py - 20 - prog * 64;
          const col = i % 2 === 0 ? '#7dff9b' : '#fff59d';
          pxRect(zx, zy, 16, 4, col);
          pxRect(zx + 8, zy + 4, 4, 4, col);
          pxRect(zx + 4, zy + 8, 4, 4, col);
          pxRect(zx, zy + 12, 16, 4, col);
        }
        break;
      }

      case 'cats_playing': {
        // Playful golden pixel motion-sparks & snow puffs around Orion and Astrid!
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + t * 5;
          const rad = 22 + Math.sin(t * Math.PI) * 24;
          const ox = bx + Math.cos(ang) * rad;
          const oy = by - 8 + Math.sin(ang) * (rad * 0.7);
          pxRect(ox, oy, 6, 6, i % 2 === 0 ? '#ffca28' : '#ffffff');
        }
        break;
      }

      case 'red_snow': {
        for (let i = 0; i < 16; i++) {
          const x = W - ((t * 380 + i * 32) % (W + 40));
          const y = 60 + ((i * 29) % 140) + Math.sin(t * 10 + i) * 10;
          pxRect(x, y, 8, 8, i % 2 ? '#ff4d4d' : '#ff9e9e');
        }
        break;
      }

      case 'red_lightning': {
        let lx = px;
        let ly = 36;
        for (let seg = 0; seg < 7; seg++) {
          const nx = lx + (seg % 2 === 0 ? 18 : -18);
          const ny = ly + 22;
          const color = (t * 10) % 2 < 1 ? '#ffeb3b' : '#ff3b3b';
          pxRect(Math.min(lx, nx), ly, 12, 24, color);
          pxRect(lx - 4, ly + 8, 20, 8, '#ffffff');
          lx = nx;
          ly = ny;
        }
        break;
      }

      case 'mega_lightning': {
        // Low ground-crackling crimson lightning wave skimming along the snow (jumpable!)
        const headX = bx - t * 290;
        for (let seg = 0; seg < 7; seg++) {
          const sx = headX + seg * 20;
          const sy = 188 + (seg % 2 === 0 ? -10 : 8);
          const color = ((t * 14 + seg) % 2) < 1 ? '#ffeb3b' : '#ff3b3b';
          pxRect(sx, sy, 22, 10, color);
          pxRect(sx + 4, sy + 2, 14, 4, '#ffffff');
        }
        // Sparks kicking up on the snow
        pxRect(headX - 8, 184, 12, 16, '#ffeb3b');
        pxRect(headX - 12, 192, 10, 10, '#ff3b3b');
        break;
      }

      case 'tail_whip':
      case 'mega_tail_whip': {
        // Low sweeping pixelated emerald-and-gold spiked dragon tail along the snow (jumpable!)
        const thick = name === 'mega_tail_whip' ? 20 : 14;
        const reach = Math.sin(t * Math.PI) * 285;
        const startX = bx + 16;
        const yBase = 194;
        const segments = 14;
        for (let i = 0; i < segments; i++) {
          const frac = i / segments;
          const sx = startX - frac * reach;
          const sy = yBase - Math.sin(frac * Math.PI * 1.4 + t * 5) * (name === 'mega_tail_whip' ? 10 : 8);
          const segH = Math.max(8, thick * (1 - frac * 0.4));
          pxRect(sx, sy - segH / 2, 22, segH, '#1b8a49');
          pxRect(sx + 4, sy - segH / 2 + 4, 14, segH * 0.45, '#4ee47a');
          if (i % 2 === 1) {
            pxRect(sx + 4, sy - segH / 2 - 8, 8, 8, '#ffca28');
          }
        }
        if (reach > 120) {
          pxRect(startX - reach - 8, yBase - 10, 16, 20, '#e53935');
          pxRect(startX - reach - 14, yBase - 6, 12, 10, '#ffca28');
        }
        break;
      }

      case 'tiny_spark': {
        const x = bx - 40 - t * 68;
        const y = by + 10 + t * 18;
        if (t < 0.75) {
          pxRect(x, y, 8, 8, '#ff9800');
          pxRect(x + 4, y - 4, 4, 4, '#ffeb3b');
        } else {
          pxRect(x, y, 8, 8, '#bbbbbb');
        }
        break;
      }

      case 'orion_zoomies': {
        // Low starry golden-rainbow speed streaks along the snow (jumpable!)
        const colors = ['#ffca28', '#7fd0ff', '#ffffff', '#ff7b78'];
        for (let i = 0; i < 4; i++) {
          const stripeY = 176 + i * 8;
          const stripeX = W - ((t * 700 + i * 55) % (W + 140));
          pxRect(stripeX, stripeY, 92, 6, colors[i % colors.length]);
        }
        break;
      }

      case 'ankle_bite': {
        // Cute tiny pixel cat fangs snapping right at the skier's boots/ankles!
        const snap = Math.sin(t * Math.PI);
        const topY = 172 + snap * 14;
        const botY = 208 - snap * 12;
        pxRect(px - 18, topY, 8, 12, '#ffffff');
        pxRect(px + 10, topY, 8, 12, '#ffffff');
        pxRect(px - 14, botY, 6, 8, '#ffffff');
        pxRect(px + 8, botY, 6, 8, '#ffffff');
        if (snap > 0.6) {
          pxRect(px - 28, 188, 10, 8, '#ffca28');
          pxRect(px + 20, 188, 10, 8, '#ffca28');
          pxRect(px - 4, 174, 8, 8, '#ff7b78');
        }
        break;
      }

      case 'cat_paws': {
        // 3 diagonal pixel claw swipes over skier
        for (let s = 0; s < 3; s++) {
          const len = Math.floor(t * 10);
          for (let k = 0; k < len; k++) {
            pxRect(px - 24 + k * 6 + s * 14, py - 34 + k * 6, 8, 8, '#ffffff');
            pxRect(px - 28 + k * 6 + s * 14, py - 30 + k * 6, 4, 4, '#ffca28');
          }
        }
        break;
      }

      case 'star_beam': {
        // 3 Orion's Belt stars firing a glowing beam!
        const belt = [
          [bx - 28, 70],
          [bx - 12, 80],
          [bx + 4, 90],
        ];
        belt.forEach(([sx, sy]) => {
          pxRect(sx - 6, sy - 6, 12, 12, '#ffeb3b');
          pxRect(sx - 2, sy - 10, 4, 20, '#ffffff');
          pxRect(sx - 10, sy - 2, 20, 4, '#ffffff');
        });
        const beamEndX = bx - 12 - t * (bx - px);
        const beamEndY = 80 + t * (py - 80);
        for (let k = 0; k < 12; k++) {
          const f = k / 12;
          const x = bx - 12 + (beamEndX - (bx - 12)) * f;
          const y = 80 + (beamEndY - 80) * f;
          pxRect(x - 6, y - 6, 12, 12, k % 2 ? '#ffca28' : '#7fd0ff');
        }
        break;
      }

      case 'gavel_slam': {
        const drop = Math.min(1, t * 1.7);
        const gy = 26 + drop * (py - 36);
        pxRect(px + 8, gy - 12, 46, 10, '#b5651d');
        pxRect(px - 24, gy - 26, 40, 28, '#7c3f0d');
        pxRect(px - 24, gy - 26, 40, 6, '#ffca28');
        pxRect(px - 24, gy - 4, 40, 6, '#ffca28');
        if (drop >= 1) {
          const shock = (t - 0.58) * 160;
          pxRect(px - 20 - shock, py + 24, 16, 10, '#ffffff');
          pxRect(px + 20 + shock, py + 24, 16, 10, '#ffffff');
        }
        break;
      }

      case 'mega_gavel': {
        // Judge slams giant gavel on the right, sending a low ground shockwave + sliding gavel along the snow (jumpable!)
        const waveX = bx - 24 - t * 280;
        pxRect(waveX, 180, 32, 24, '#7c3f0d');
        pxRect(waveX, 180, 32, 6, '#ffca28');
        pxRect(waveX, 198, 32, 6, '#ffca28');
        pxRect(waveX + 32, 188, 28, 8, '#b5651d');
        // Low snow shockwave trail
        pxRect(waveX - 16, 192, 18, 12, '#ffffff');
        pxRect(waveX + 58, 196, 20, 8, '#dceeff');
        break;
      }

      case 'scroll_toss': {
        for (let i = 0; i < 3; i++) {
          const x = bx - 20 - Math.max(0, t - i * 0.14) * 260;
          const y = by - 24 + i * 24 + Math.sin(t * 14 + i) * 10;
          pxRect(x, y, 24, 14, '#fffdf5');
          pxRect(x + 4, y + 4, 16, 4, '#2b2d42');
          pxRect(x, y, 4, 14, '#e53935');
        }
        break;
      }

      case 'magic_orbs': {
        for (let i = 0; i < 3; i++) {
          const prog = Math.max(0, t - i * 0.1);
          const x = bx - 24 - prog * 240;
          const y = by - 36 + i * 18 + Math.sin(prog * 12 + i) * 18;
          pxRect(x - 10, y - 10, 20, 20, '#00e5ff');
          pxRect(x - 6, y - 6, 12, 12, '#ffffff');
          pxRect(x - 14, y - 2, 28, 4, '#ffeb3b');
        }
        break;
      }

      case 'mega_magic': {
        // Low skimming blizzard frost-orb wave along the snow (jumpable!)
        for (let i = 0; i < 4; i++) {
          const prog = Math.max(0, t - i * 0.08);
          const x = bx - 16 - prog * 285;
          const y = 192 - Math.abs(Math.sin(prog * 10 + i)) * 12;
          pxRect(x - 10, y - 10, 20, 20, '#00e5ff');
          pxRect(x - 6, y - 6, 12, 12, '#ffffff');
          pxRect(x - 14, y - 2, 28, 4, '#ffeb3b');
        }
        break;
      }

      case 'magic_wave': {
        for (let k = 0; k < 20; k++) {
          const x = bx - 16 - k * 10;
          const y = py + Math.sin(k * 0.7 + t * 18) * 24;
          pxRect(x, y, 10, 10, k % 2 ? '#00e5ff' : '#ffca28');
        }
        break;
      }

      case 'sword_slash': {
        const x = bx - 20 - t * 240;
        for (let i = -3; i <= 3; i++) {
          const cy = py - 8 + i * 9;
          const cx = x + Math.abs(i) * 8;
          pxRect(cx, cy, 16, 12, '#7fd0ff');
          pxRect(cx - 6, cy + 2, 12, 8, '#ffffff');
        }
        break;
      }

      case 'mega_sword': {
        // Low horizontal Excalibur blade beam skimming right across the icy lake (jumpable!)
        const x = bx - 12 - t * 290;
        pxRect(x - 12, 186, 60, 14, '#7fd0ff');
        pxRect(x - 20, 190, 68, 6, '#ffffff');
        pxRect(x + 12, 180, 32, 6, '#ffca28');
        pxRect(x + 12, 200, 32, 6, '#ffca28');
        break;
      }

      case 'water_wave': {
        const waveX = bx - t * 260;
        for (let i = 0; i < 6; i++) {
          const wx = waveX + i * 18;
          const wh = 44 - i * 5;
          pxRect(wx, H - 36 - wh, 18, wh, '#29b6f6');
          pxRect(wx, H - 36 - wh, 18, 10, '#e1f5fe');
        }
        break;
      }

      case 'fries_rain': {
        // Hearty turkey chili droplets & golden cheddar shreds!
        for (let i = 0; i < 14; i++) {
          const x = 40 + (i * 22) % 160;
          const y = 30 + ((t * 240 + i * 24) % 180);
          pxRect(x, y, 10, 10, i % 3 === 0 ? '#ffca28' : '#c84b1f');
          pxRect(x + 2, y + 2, 4, 4, i % 3 === 0 ? '#fff59d' : '#f28c38');
        }
        break;
      }

      case 'cocoa_splash': {
        const x = bx - 20 - t * 220;
        const y = by - Math.sin(t * Math.PI) * 56;
        for (let i = 0; i < 8; i++) {
          pxRect(x + (i % 4) * 14 - 20, y + Math.floor(i / 4) * 16, 12, 12, i % 3 === 0 ? '#ffffff' : '#6d3b1e');
        }
        break;
      }

      case 'mega_food': {
        // Low rolling wave of steaming spiced Deer Valley turkey chili & cheddar (jumpable!)
        const x = bx - 16 - t * 285;
        for (let i = 0; i < 5; i++) {
          const wx = x + i * 16;
          const wh = 22 - i * 3;
          pxRect(wx, 206 - wh, 16, wh, i % 2 === 0 ? '#b8421b' : '#9c3214');
          pxRect(wx + 2, 206 - wh, 12, 6, i % 2 === 0 ? '#f2c14e' : '#fbf8f1');
        }
        break;
      }

      case 'green_slime': {
        const x = bx - 20 - t * 210;
        const y = by - Math.sin(t * Math.PI) * 48;
        pxRect(x - 16, y - 12, 32, 24, '#2ecc71');
        pxRect(x - 10, y - 8, 14, 10, '#a3ffbe');
        break;
      }

      case 'green_roar': {
        for (let r = 0; r < 3; r++) {
          const dist = ((t * 220 + r * 60) % 240);
          const rx = bx - 24 - dist;
          const rh = 30 + dist * 0.35;
          pxRect(rx, by - rh / 2, 10, rh, r % 2 ? '#2ecc71' : '#ffeb3b');
        }
        break;
      }

      case 'mega_stomp': {
        // Low emerald ground shockwave racing along the snow (jumpable!)
        const wave = t * 285;
        pxRect(bx - wave, 182, 28, 22, '#2ecc71');
        pxRect(bx - wave + 4, 176, 20, 10, '#ffffff');
        pxRect(bx - wave + 34, 188, 22, 16, '#82f5b1');
        break;
      }

      case 'rattle_waves': {
        for (let i = 0; i < 4; i++) {
          const x = bx - 30 - t * 200 + i * 24;
          const y = by + Math.sin(t * 26 + i) * 18;
          pxRect(x, y - 20, 8, 40, '#ffca28');
          pxRect(x + 8, y - 12, 6, 24, '#ffffff');
        }
        break;
      }

      case 'fang_strike': {
        const snap = Math.sin(t * Math.PI);
        const topY = py - 44 + snap * 30;
        const botY = py + 34 - snap * 24;
        pxRect(px - 22, topY, 10, 22, '#ffffff');
        pxRect(px + 12, topY, 10, 22, '#ffffff');
        pxRect(px - 16, botY, 8, 14, '#ffffff');
        pxRect(px + 8, botY, 8, 14, '#ffffff');
        break;
      }

      case 'mega_fang': {
        // Low slithering venom-fang strike darting along the snow (jumpable!)
        const x = bx - 16 - t * 285;
        for (let i = 0; i < 5; i++) {
          const sx = x + i * 18;
          const sy = 192 + Math.sin(t * 20 + i * 1.4) * 6;
          pxRect(sx, sy, 18, 12, i % 2 ? '#c49048' : '#7c4d1a');
        }
        // Glowing white-and-green fangs leading the low lunge
        pxRect(x - 10, 182, 10, 14, '#ffffff');
        pxRect(x - 10, 194, 10, 8, '#7dff9b');
        pxRect(x - 20, 190, 10, 6, '#e53935');
        break;
      }

      case 'gold_coins': {
        for (let i = 0; i < 7; i++) {
          const prog = (t * 1.4 + i * 0.08) % 1;
          const x = bx - 10 - prog * 230;
          const y = by - Math.sin(prog * Math.PI) * (54 + (i % 3) * 18) + (i % 2) * 16;
          pxRect(x, y, 12, 16, '#ffca28');
          pxRect(x + 4, y + 4, 4, 8, '#fff8c4');
        }
        break;
      }

      case 'mega_coins': {
        // Low rolling river of spinning gold coins & gems skimming along the snow (jumpable!)
        for (let i = 0; i < 10; i++) {
          const prog = Math.max(0, t - i * 0.05);
          const x = bx - prog * 290;
          const y = 186 + (i % 2) * 8 - Math.abs(Math.sin(prog * 14 + i)) * 8;
          pxRect(x, y, 12, 14, i % 4 === 0 ? '#29b6f6' : '#ffca28');
          pxRect(x + 4, y + 4, 4, 6, '#ffffff');
        }
        break;
      }

      case 'mimic_chomp': {
        const snap = Math.sin(t * Math.PI);
        const topY = py - 46 + snap * 30;
        const botY = py + 32 - snap * 24;
        for (let i = 0; i < 4; i++) {
          pxRect(px - 32 + i * 18, topY, 12, 16, '#ffffff');
          pxRect(px - 26 + i * 18, botY, 12, 14, '#ffffff');
        }
        pxRect(px - 36, topY - 10, 76, 10, '#ffca28');
        pxRect(px - 36, botY + 14, 76, 10, '#ffca28');
        break;
      }

      default:
        break;
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  function showScreen(screenEl) {
    [els.screenTitle, els.screenNext, els.screenBattle, els.screenFinale].forEach((s) => {
      s.hidden = s !== screenEl;
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function updateHud() {
    els.hudProgressText.textContent = `${state.defeatedIds.length} / ${STOPS.length}`;
    els.btnMute.textContent = SFX.isMuted() ? '🔇' : '🔊';
  }

  function getNextUndefeatedStop() {
    return STOPS.find((s) => !state.defeatedIds.includes(s.id)) || null;
  }

  function formatDuration(ms) {
    if (!ms || ms < 0) return '1m';
    const totalMin = Math.max(1, Math.round(ms / 60000));
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }

  function triggerAnim(el, cls, ms = 420) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    window.setTimeout(() => el.classList.remove(cls), ms);
  }

  function spawnPopup(text, side = 'boss', kind = '') {
    const pop = document.createElement('div');
    pop.className = `dmg-pop ${kind}`.trim();
    pop.textContent = text;
    pop.style.left = side === 'boss' ? '64%' : '18%';
    pop.style.top = side === 'boss' ? '36%' : '42%';
    els.damageLayer.appendChild(pop);
    window.setTimeout(() => pop.remove(), 900);
  }

  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  // ---------------------------------------------------------------------------
  // Screen 1: Title / Christmas Tree
  // ---------------------------------------------------------------------------
  function renderTitleScreen() {
    clearFx();
    els.startIntroTitle.textContent = CONFIG.startStop.introTitle;
    els.startIntroText.textContent = CONFIG.startStop.introText;
    els.btnStartQuest.textContent = '▶ OPEN FIRST CLUE!';
    showScreen(els.screenTitle);
    updateHud();
  }

  // ---------------------------------------------------------------------------
  // Screen 2: Next Monster Clue Hub
  // ---------------------------------------------------------------------------
  function renderNextMonsterScreen(explicitNextId = null) {
    clearFx();

    const targetId =
      typeof explicitNextId === 'number'
        ? explicitNextId
        : (state.currentNextId || 1);
    const nextStop = STOPS.find((s) => s.id === targetId) || null;

    if (!nextStop) {
      // Past Stop 10 -> always point them Home!
      els.nextStepLabel.textContent = 'FINAL STOP — HOME!';
      els.nextBannerSub.textContent = 'HEAD HOME FOR YOUR REWARD!';
      els.nextMonsterTag.textContent = '🏠 HEAD HOME FOR YOUR REWARD!';
      els.nextMonsterImg.src = CONFIG.cabinSprite;
      els.nextMonsterImg.alt = 'Cozy snowy pixel home';
      els.nextMonsterName.textContent = 'HOME SWEET HOME';
      els.nextMonsterClue.textContent =
        'A trail of pawprints leads back home!';
      showScreen(els.screenNext);
      updateHud();
      return;
    }

    els.nextStepLabel.textContent = `NEXT MONSTER: #${nextStop.id} OF ${STOPS.length}`;
    els.nextBannerSub.textContent = 'FIND ITS LAIR & SCAN THE QR CODE!';
    els.nextMonsterTag.textContent =
      nextStop.id === 1 ? '🎄 FIRST CLUE FROM THE TREE!' : '★ NEW MONSTER SPOTTED!';
    els.nextMonsterImg.src = nextStop.teaserSprite || nextStop.sprite;
    els.nextMonsterImg.alt = nextStop.teaserName;
    els.nextMonsterName.textContent = nextStop.teaserName;
    els.nextMonsterClue.textContent = nextStop.teaserClue;

    showScreen(els.screenNext);
    updateHud();
  }

  // ---------------------------------------------------------------------------
  // Screen 3: Custom Retro RPG Boss Battle
  // ---------------------------------------------------------------------------
  let battle = null;

  function startBattle(stop) {
    clearFx();
    if (!state.hasStarted) {
      state.hasStarted = true;
      state.startedAt = state.startedAt || Date.now();
      saveState();
    }

    battle = {
      stop,
      playerHp: 100,
      playerMaxHp: 100,
      bossHp: stop.maxHp,
      bossMaxHp: stop.maxHp,
      charge: 0,
      bossActionCount: 0,
      normalAttackIdx: 0,
      orionGroomed: false,
      busy: false,
      telegraphedAttack: null,
      over: false,
    };

    els.battleLocBadge.textContent = `STOP ${stop.id} • ${stop.locationName.toUpperCase()}`;
    els.battleArena.setAttribute('data-theme', stop.theme);
    els.bossNameHud.textContent = stop.mimicReveal ? 'TREASURE CHEST?' : stop.bossName;
    els.playerNameHud.textContent = 'DOMINO';
    els.battleBossImg.src = stop.mimicReveal && stop.teaserSprite ? stop.teaserSprite : stop.sprite;
    els.battleBossImg.alt = stop.bossName;

    els.fighterBoss.classList.remove('anim-defeated', 'anim-telegraph', 'anim-cats-play');
    els.bossHpBar.style.background = '';
    els.fighterAlly.hidden = true;
    els.fighterAlly.classList.remove('anim-astrid-pounce');
    els.battleDialog.classList.remove('warning-state');
    els.battleControls.hidden = false;
    els.battleEndActions.hidden = true;
    els.btnDiscoverNext.hidden = false;
    els.btnRetryBattle.hidden = true;

    // Fun food-stop button customization for East Village Lodge!
    if (stop.isFoodStop) {
      els.btnAttackIcon.textContent = '🍖';
      els.btnAttackLabel.textContent = 'BIG CHOMP';
      els.btnPowerIcon.textContent = '🍲';
      els.btnPowerLabel.textContent = 'CHILI SLURP';
    } else {
      els.btnAttackIcon.textContent = '🐾';
      els.btnAttackLabel.textContent = 'BARK!';
      els.btnPowerIcon.textContent = '❄️';
      els.btnPowerLabel.textContent = 'POWDER BLAST';
    }

    if (stop.mimicReveal && stop.teaserSprite) {
      battle.busy = true;
      els.battleLog.textContent = stop.preRevealLine || 'Domino approaches the treasure chest...';
      refreshBattleHud();
      showScreen(els.screenBattle);
      updateHud();
      SFX.coin();

      const activeBattle = battle;
      window.setTimeout(() => {
        if (battle !== activeBattle) return;
        els.battleBossImg.src = stop.sprite;
        els.bossNameHud.textContent = stop.bossName;
        els.battleLog.textContent = stop.introLine;
        triggerAnim(els.fighterBoss, 'anim-hit-flash', 360);
        triggerAnim(els.battleArena, 'arena-shake', 320);
        spawnPopup('CHOMP!!', 'boss', 'crit');
        SFX.warning();
        battle.busy = false;
        refreshBattleHud();
      }, 2200);
      return;
    }

    els.battleLog.textContent = stop.introLine;
    refreshBattleHud();
    showScreen(els.screenBattle);
    updateHud();
    SFX.coin();
  }

  function refreshBattleHud() {
    if (!battle) return;
    const pPct = Math.max(0, (battle.playerHp / battle.playerMaxHp) * 100);
    const bPct = Math.max(0, (battle.bossHp / battle.bossMaxHp) * 100);

    els.playerHpText.textContent = `EN ${battle.playerHp}/${battle.playerMaxHp}`;
    els.bossHpText.textContent = `${battle.bossHp}/${battle.bossMaxHp}`;
    els.playerHpBar.style.width = `${pPct}%`;
    els.bossHpBar.style.width = `${bPct}%`;

    const pips = els.chargePips.querySelectorAll('.pip');
    pips.forEach((pip, idx) => pip.classList.toggle('filled', idx < battle.charge));

    const controlsLocked = battle.busy || battle.over;
    els.btnAttack.disabled = controlsLocked;
    els.btnPower.disabled = controlsLocked || battle.charge < 2;
    els.btnPowerSub.textContent = battle.charge >= 2 ? 'READY!!' : `CHARGE ${battle.charge}/2`;

    els.btnSpecial.disabled = controlsLocked;
    if (battle.telegraphedAttack) {
      els.btnSpecial.classList.remove('btn-green');
      els.btnSpecial.classList.add('btn-gold', 'jump-urgent');
      els.btnSpecialIcon.textContent = '⬆️';
      els.btnSpecialLabel.textContent = 'JUMP!';
    } else {
      els.btnSpecial.classList.remove('btn-gold', 'jump-urgent');
      els.btnSpecial.classList.add('btn-green');
      els.btnSpecialIcon.textContent = '💤';
      els.btnSpecialLabel.textContent = 'DOGGY NAP (+35 EN)';
    }
  }

  async function handlePlayerAction(actionType) {
    if (!battle || battle.busy || battle.over) return;
    battle.busy = true;
    refreshBattleHud();

    const stop = battle.stop;
    const bonus = state.goldPoles ? 5 : 0;

    // Case 1: Jump / Dodge against a telegraphed signature attack!
    if (actionType === 'special' && battle.telegraphedAttack) {
      const atk = battle.telegraphedAttack;
      battle.telegraphedAttack = null;
      els.fighterBoss.classList.remove('anim-telegraph');
      els.battleDialog.classList.remove('warning-state');

      SFX.jump();
      triggerAnim(els.fighterPlayer, 'anim-mario-jump', 660);
      if (atk.vfx === 'orion_zoomies') {
        triggerAnim(els.fighterBoss, 'anim-zoomies', 650);
      } else {
        triggerAnim(els.fighterBoss, 'anim-lunge-left', 360);
      }
      await runVfx(atk.vfx, 600);

      SFX.dodge();
      spawnPopup('DODGED!!', 'player', 'dodge');
      state.stats.dodges += 1;
      battle.charge = Math.min(2, battle.charge + 1);
      els.battleLog.textContent = `${atk.dodgeText} (+1 SUPER CHARGE!)`;
      saveState();

      battle.busy = false;
      refreshBattleHud();
      return;
    }

    // Case 2: Doggy Nap (restores Domino's Energy!)
    if (actionType === 'special') {
      const healAmt = 35;
      battle.playerHp = Math.min(battle.playerMaxHp, battle.playerHp + healAmt);
      state.stats.cocoas += 1;
      saveState();

      SFX.heal();
      spawnPopup(`+${healAmt} EN`, 'player', 'heal');
      els.battleLog.textContent = 'Zzz... Domino curls up for a cozy doggy nap in the snow! Energy restored!';
      await runVfx('doggy_nap', 540);
      refreshBattleHud();
      await wait(900);
      await executeBossTurn();
      return;
    }

    // Case 3: Bark / Chomp or Powder Blast / Chili Slurp Super Move
    const isPower = actionType === 'power';
    const baseDmg = isPower ? 30 + bonus : 17 + bonus;
    const dmg = baseDmg + Math.floor(Math.random() * 6);

    if (isPower) {
      battle.charge = 0;
      SFX.powerHit();
    } else {
      battle.charge = Math.min(2, battle.charge + 1);
      if (stop.isFoodStop) {
        SFX.hit();
      } else {
        SFX.bark();
      }
    }

    state.stats.hits += 1;
    state.stats.totalDamage += dmg;
    saveState();

    triggerAnim(els.fighterPlayer, 'anim-lunge-right', 320);
    await runVfx(isPower ? 'powder_blast' : 'bark_wave', 420);

    // Orion is subtly tough to finish off — slows down at low HP & never drops to 0!
    let actualDmg = dmg;
    if (stop.astridRescue && battle.bossHp <= 60) {
      actualDmg = Math.max(4, Math.round(dmg * 0.45));
    }
    const minBossHp = stop.astridRescue ? 18 : 0;
    const prevBossHp = battle.bossHp;
    battle.bossHp = Math.max(minBossHp, battle.bossHp - actualDmg);
    const shownDmg = prevBossHp - battle.bossHp;

    triggerAnim(els.fighterBoss, 'anim-hit-flash', 360);
    if (isPower) triggerAnim(els.battleArena, 'arena-shake', 320);
    spawnPopup(shownDmg > 0 ? `-${shownDmg}` : 'MEH!', 'boss', isPower ? 'crit' : '');

    if (stop.isFoodStop) {
      els.battleLog.textContent = isPower
        ? `CHILI SLURP!! Domino gobbles up ${shownDmg} HP of legendary Deer Valley turkey chili!`
        : `CHOMP! Domino happily eats ${shownDmg} HP of the Turkey Chili Boss!`;
    } else if (stop.astridRescue && shownDmg < dmg) {
      els.battleLog.textContent =
        shownDmg === 0
          ? 'Orion blinks slowly with total royal cat indifference! He seems unbeatable!'
          : `Orion barely flinches! Only ${shownDmg} damage — this cat is way tougher than he looks!`;
    } else {
      els.battleLog.textContent = isPower
        ? `POWDER BLAST!! Domino shreds a massive snowstorm wave for ${shownDmg} damage!`
        : `WOOF!! Domino lets out a snow-shaking BARK for ${shownDmg} damage!`;
    }

    refreshBattleHud();
    await wait(1450);

    if (battle.bossHp <= 0) {
      await finishBattleVictory();
      return;
    }

    await executeBossTurn();
  }

  async function executeBossTurn() {
    if (!battle || battle.over) return;
    const stop = battle.stop;

    // If boss already telegraphed last turn and player didn't jump, unleash it now!
    if (battle.telegraphedAttack) {
      const superAtk = battle.telegraphedAttack;
      battle.telegraphedAttack = null;
      els.fighterBoss.classList.remove('anim-telegraph');
      els.battleDialog.classList.remove('warning-state');
      await performBossAttack(superAtk);
      return;
    }

    battle.bossActionCount += 1;
    const normalAttacks = stop.attacks.filter((a) => !a.telegraph);
    const superAttack = stop.attacks.find((a) => a.telegraph);

    // Orion's sneaky smug self-heal once he gets chipped down!
    if (stop.astridRescue && !battle.orionGroomed && battle.bossHp <= 58) {
      battle.orionGroomed = true;
      const heal = 45;
      battle.bossHp = Math.min(battle.bossMaxHp, battle.bossHp + heal);
      SFX.heal();
      spawnPopup(`+${heal} HP`, 'boss', 'heal');
      els.battleLog.textContent =
        'Orion yawns and casually grooms a paw... +45 HP! He looks completely unbothered!';
      refreshBattleHud();
      await wait(900);
      battle.busy = false;
      refreshBattleHud();
      return;
    }

    // If a player keeps Doggy-Napping through Orion, unleash an overwhelming cat flurry to trigger Astrid's save!
    if (stop.astridRescue && battle.bossActionCount >= 5) {
      await performBossAttack({
        name: 'Royal Cat Flurry',
        damage: Math.max(36, battle.playerHp - 8),
        vfx: 'orion_zoomies',
        telegraph: true,
        text: 'NYOOOOM!! Orion goes into UNSTOPPABLE ROYAL CAT OVERDRIVE!',
      });
      return;
    }

    // Alternate: Normal #1 -> Telegraphed Super -> Normal #2 -> Telegraphed Super!
    if (superAttack && battle.bossActionCount % 2 === 0 && battle.bossHp > 12) {
      battle.telegraphedAttack = superAttack;
      els.fighterBoss.classList.add('anim-telegraph');
      els.battleDialog.classList.add('warning-state');
      els.battleLog.textContent = superAttack.warningText;
      SFX.warning();
      battle.busy = false;
      refreshBattleHud();
      return;
    }

    const chosen = normalAttacks[battle.normalAttackIdx % normalAttacks.length];
    battle.normalAttackIdx += 1;
    await performBossAttack(chosen);
  }

  async function performBossAttack(atk) {
    els.battleLog.textContent = atk.text;
    if (atk.vfx === 'orion_zoomies') {
      triggerAnim(els.fighterBoss, 'anim-zoomies', 650);
    } else {
      triggerAnim(els.fighterBoss, 'anim-lunge-left', 360);
    }

    await runVfx(atk.vfx, 560);

    SFX.playerHurt();
    triggerAnim(els.fighterPlayer, 'anim-hit-flash', 360);
    if (atk.telegraph || atk.damage >= 16) {
      triggerAnim(els.battleArena, 'arena-shake', 320);
    }

    const rawRemaining = battle.playerHp - atk.damage;
    if (battle.stop.astridRescue && rawRemaining <= 20) {
      // Domino is right on the brink of being beaten -> Astrid leaps in!
      const clamped = Math.max(6, rawRemaining);
      const shownLoss = Math.max(1, battle.playerHp - clamped);
      battle.playerHp = clamped;
      spawnPopup(`-${shownLoss} EN`, 'player');
      refreshBattleHud();
      await wait(1100);
      await triggerAstridRescue();
      return;
    }

    battle.playerHp = Math.max(0, rawRemaining);
    spawnPopup(`-${atk.damage} EN`, 'player');

    const bId = String(battle.stop.id);
    state.stats.damageTakenByBoss[bId] = (state.stats.damageTakenByBoss[bId] || 0) + atk.damage;
    saveState();

    refreshBattleHud();
    await wait(420);

    if (battle.playerHp <= 0) {
      battle.over = true;
      battle.busy = false;
      SFX.yardSale();
      els.battleLog.textContent = 'ZZZ... Domino ran out of energy and curled up for a snow nap! Try again!';
      els.battleControls.hidden = true;
      els.battleEndActions.hidden = false;
      els.btnDiscoverNext.hidden = true;
      els.btnRetryBattle.hidden = false;
      return;
    }

    battle.busy = false;
    refreshBattleHud();
  }

  async function triggerAstridRescue() {
    if (!battle) return;
    battle.over = true;
    battle.busy = true;
    const stop = battle.stop;

    els.fighterBoss.classList.remove('anim-telegraph');
    els.battleDialog.classList.remove('warning-state');
    els.battleControls.hidden = true;

    els.battleLog.textContent = 'Uh oh... Domino is almost out of energy! Orion is too strong!!';
    await wait(1800);

    // Astrid leaps into the arena!
    els.battleAllyImg.src = stop.astridSprite;
    els.fighterAlly.hidden = false;
    els.fighterAlly.classList.remove('anim-astrid-pounce');
    void els.fighterAlly.offsetWidth;
    els.fighterAlly.classList.add('anim-astrid-pounce');
    SFX.jump();
    els.battleLog.textContent = 'WAIT A SECOND!! ASTRID leaps out of a snowdrift!!';
    await wait(1800);

    // Both cats start playing together!
    els.fighterAlly.hidden = true;
    els.battleBossImg.src = stop.playTogetherSprite;
    els.battleBossImg.alt = 'Astrid and Orion playing together';
    els.bossNameHud.textContent = 'ORION & ASTRID';
    els.bossHpText.textContent = 'PLAYING!';
    els.bossHpBar.style.width = '100%';
    els.bossHpBar.style.background = '#d4a642';
    els.fighterBoss.classList.add('anim-cats-play');
    SFX.coin();
    spawnPopup('POUNCE!!', 'boss', 'crit');
    els.battleLog.textContent =
      'ASTRID pounces on ORION! They immediately start play-wrestling in the snow!';
    await runVfx('cats_playing', 1200);
    await wait(1200);

    // Distracted -> Domino sneaks past and wins Stop #3!
    if (!state.defeatedIds.includes(stop.id)) {
      state.defeatedIds.push(stop.id);
      state.defeatedIds.sort((a, b) => a - b);
    }
    state.currentNextId = stop.id + 1;
    saveState();
    updateHud();

    battle.busy = false;
    SFX.victory();
    els.battleLog.textContent = stop.victoryLine;
    els.battleEndActions.hidden = false;
    els.btnRetryBattle.hidden = true;
    els.btnDiscoverNext.hidden = false;
    els.btnDiscoverNext.textContent = `★ DISCOVER MONSTER #${stop.id + 1}!`;
  }

  async function finishBattleVictory() {
    battle.over = true;
    battle.busy = false;
    const stop = battle.stop;

    els.fighterBoss.classList.remove('anim-telegraph');
    els.fighterBoss.classList.add('anim-defeated');
    els.battleDialog.classList.remove('warning-state');

    if (!state.defeatedIds.includes(stop.id)) {
      state.defeatedIds.push(stop.id);
      state.defeatedIds.sort((a, b) => a - b);
    }
    state.currentNextId = stop.id + 1;
    if (stop.isFoodStop) {
      state.goldPoles = true;
    }
    saveState();
    updateHud();

    SFX.victory();
    els.battleLog.textContent = stop.victoryLine;
    els.battleControls.hidden = true;
    els.battleEndActions.hidden = false;
    els.btnRetryBattle.hidden = true;
    els.btnDiscoverNext.hidden = false;

    const nextStop = STOPS.find((s) => s.id === stop.id + 1) || null;
    els.btnDiscoverNext.textContent = nextStop
      ? `★ DISCOVER MONSTER #${nextStop.id}!`
      : '🏠 DISCOVER FINAL CLUE!';
  }

  // ---------------------------------------------------------------------------
  // Screen 4: Home — Wrapped Finale
  // ---------------------------------------------------------------------------
  let currentSlide = 0;
  const TOTAL_SLIDES = 2;

  function renderFinaleScreen() {
    clearFx();
    if (!state.finishedAt) {
      state.finishedAt = Date.now();
      saveState();
    }
    SFX.grandFinale();

    els.finaleHeadline.textContent = CONFIG.finale.headline;
    els.treasureTitle.textContent = CONFIG.finale.treasureTitle;
    els.treasureMessage.textContent = CONFIG.finale.treasureMessage;

    // Build Finale Trophy Grid
    els.finaleTrophyGrid.innerHTML = '';
    STOPS.forEach((stop) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'trophy-card';
      card.innerHTML = `
        <img class="pixel-sprite" src="${stop.sprite}" alt="${stop.bossName}" />
        <span class="trophy-title">${stop.bossName}</span>
        <span class="trophy-loc">#${stop.id} ${stop.shortLocation}</span>
      `;
      card.addEventListener('click', () => {
        SFX.click();
        startBattle(stop);
      });
      els.finaleTrophyGrid.appendChild(card);
    });

    currentSlide = 0;
    updateWrappedSlide();
    showScreen(els.screenFinale);
    updateHud();
  }

  function updateWrappedSlide() {
    const slides = els.screenFinale.querySelectorAll('.wrapped-slide');
    slides.forEach((slide, idx) => {
      slide.hidden = idx !== currentSlide;
    });

    els.wrappedDots.innerHTML = '';
    for (let i = 0; i < TOTAL_SLIDES; i++) {
      const dot = document.createElement('span');
      dot.className = `wrapped-dot ${i <= currentSlide ? 'active' : ''}`.trim();
      els.wrappedDots.appendChild(dot);
    }

    els.btnSlidePrev.disabled = currentSlide === 0;
    els.btnSlideNext.textContent = currentSlide === TOTAL_SLIDES - 1 ? 'REPLAY ↻' : 'NEXT ▶';
  }

  // ---------------------------------------------------------------------------
  // Modals: Trophy Case, Backup Code & Quest Master Preview
  // ---------------------------------------------------------------------------
  function openTrophyModal() {
    SFX.click();
    els.trophyGrid.innerHTML = '';
    STOPS.forEach((stop) => {
      const defeated = state.defeatedIds.includes(stop.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `trophy-card ${defeated ? '' : 'locked'}`.trim();
      card.innerHTML = `
        <img class="pixel-sprite" src="${stop.sprite}" alt="${defeated ? stop.bossName : 'Locked monster'}" />
        <span class="trophy-title">${defeated ? stop.bossName : `STOP #${stop.id} ???`}</span>
        <span class="trophy-loc">${defeated ? stop.shortLocation : 'Not beaten yet'}</span>
      `;
      if (defeated) {
        card.addEventListener('click', () => {
          els.modalTrophies.hidden = true;
          startBattle(stop);
        });
      }
      els.trophyGrid.appendChild(card);
    });
    els.modalTrophies.hidden = false;
  }

  function openCodeModal() {
    SFX.click();
    els.codeInput.value = '';
    els.codeError.hidden = true;
    els.modalCode.hidden = false;
    window.setTimeout(() => els.codeInput.focus(), 60);
  }

  function submitBackupCode(rawCode) {
    const code = rawCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!code) return;

    if (code === CONFIG.finale.backupCode.toUpperCase()) {
      els.modalCode.hidden = true;
      window.location.hash = `#stop=${CONFIG.finale.slug}`;
      return;
    }

    const match = STOPS.find((s) => s.backupCode.toUpperCase() === code);
    if (match) {
      els.modalCode.hidden = true;
      window.location.hash = `#stop=${match.slug}`;
      return;
    }

    SFX.yardSale();
    els.codeError.textContent = 'Hmm, unknown code! Check spelling & try again.';
    els.codeError.hidden = false;
  }

  function openDebugModal() {
    els.debugList.innerHTML = '';

    const navigateToHash = (targetHash) => {
      els.modalDebug.hidden = true;
      if (window.location.hash === targetHash) {
        routeFromHash();
      } else {
        window.location.hash = targetHash;
      }
    };

    const addRow = (title, subtitle, actions) => {
      const row = document.createElement('div');
      row.className = 'debug-row';

      const info = document.createElement('div');
      info.className = 'debug-row-info';
      const titleEl = document.createElement('span');
      titleEl.className = 'debug-row-title';
      titleEl.textContent = title;
      info.appendChild(titleEl);
      if (subtitle) {
        const subEl = document.createElement('span');
        subEl.className = 'debug-row-code';
        subEl.textContent = subtitle;
        info.appendChild(subEl);
      }

      const actionsWrap = document.createElement('div');
      actionsWrap.className = 'debug-row-actions';
      actions.forEach(({ label, btnClass, hash }) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pixel-btn ${btnClass} debug-action-btn`;
        btn.textContent = label;
        btn.addEventListener('click', () => {
          SFX.click();
          navigateToHash(hash);
        });
        actionsWrap.appendChild(btn);
      });

      row.append(info, actionsWrap);
      els.debugList.appendChild(row);
    };

    addRow('0. Christmas Tree', 'Title Screen', [
      { label: 'START', btnClass: 'btn-green', hash: `#stop=${CONFIG.startStop.slug}` },
    ]);

    STOPS.forEach((stop) => {
      addRow(`${stop.id}. ${stop.locationName}`, `Code: ${stop.backupCode}`, [
        { label: 'CLUE', btnClass: 'btn-gold', hash: `#clue=${stop.id}` },
        { label: 'BATTLE', btnClass: 'btn-red', hash: `#stop=${stop.slug}` },
      ]);
    });

    addRow('11. Home (Finale)', `Code: ${CONFIG.finale.backupCode}`, [
      { label: 'CLUE', btnClass: 'btn-gold', hash: `#clue=${STOPS.length + 1}` },
      { label: 'FINALE', btnClass: 'btn-green', hash: `#stop=${CONFIG.finale.slug}` },
    ]);

    els.modalDebug.hidden = false;
  }

  // ---------------------------------------------------------------------------
  // Hash / QR Routing
  // ---------------------------------------------------------------------------
  function routeFromHash() {
    els.modalDebug.hidden = true;
    const hash = window.location.hash || '';
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const stopSlug = params.get('stop');
    const clueParam = params.get('clue');

    if (hash === '#test' || params.has('test')) {
      renderTitleScreen();
      openDebugModal();
      return;
    }

    if (clueParam !== null) {
      const clueId = Number(clueParam);
      if (Number.isInteger(clueId) && clueId >= 1) {
        renderNextMonsterScreen(clueId);
        return;
      }
    }

    if (stopSlug) {
      if (stopSlug === CONFIG.startStop.slug) {
        renderTitleScreen();
        return;
      }
      if (stopSlug === CONFIG.finale.slug) {
        renderFinaleScreen();
        return;
      }
      const stop = STOPS.find((s) => s.slug === stopSlug);
      if (stop) {
        startBattle(stop);
        return;
      }
    }

    // Default route (no hash)
    if (!state.hasStarted) {
      renderTitleScreen();
    } else if (state.finishedAt) {
      renderFinaleScreen();
    } else {
      renderNextMonsterScreen();
    }
  }

  // ---------------------------------------------------------------------------
  // Event Wiring
  // ---------------------------------------------------------------------------
  els.btnStartQuest.addEventListener('click', () => {
    SFX.coin();
    if (!state.hasStarted) {
      state.hasStarted = true;
      state.startedAt = Date.now();
    }
    state.currentNextId = 1;
    saveState();
    history.replaceState(null, '', window.location.pathname);
    // The Christmas tree clue always opens Stop #1 (Top of Red Cloud)!
    renderNextMonsterScreen(1);
  });

  els.btnOpenCodeModal.addEventListener('click', openCodeModal);
  els.btnCloseCode.addEventListener('click', () => {
    SFX.click();
    els.modalCode.hidden = true;
  });

  els.codeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    submitBackupCode(els.codeInput.value);
  });

  els.btnHomeHud.addEventListener('click', () => {
    SFX.click();
    history.replaceState(null, '', window.location.pathname);
    if (!state.hasStarted) {
      renderTitleScreen();
    } else {
      renderNextMonsterScreen();
    }
  });

  els.btnTrophyCase.addEventListener('click', openTrophyModal);
  els.btnCloseTrophies.addEventListener('click', () => {
    SFX.click();
    els.modalTrophies.hidden = true;
  });

  els.btnResetQuest.addEventListener('click', () => {
    if (window.confirm('Reset all defeated monsters and stats back to Stop 0?')) {
      state = defaultState();
      saveState();
      els.modalTrophies.hidden = true;
      history.replaceState(null, '', window.location.pathname);
      renderTitleScreen();
    }
  });

  els.btnMute.addEventListener('click', () => {
    state.muted = SFX.toggleMute();
    saveState();
    updateHud();
  });

  els.btnAttack.addEventListener('click', () => handlePlayerAction('attack'));
  els.btnPower.addEventListener('click', () => handlePlayerAction('power'));
  els.btnSpecial.addEventListener('click', () => handlePlayerAction('special'));

  els.btnDiscoverNext.addEventListener('click', () => {
    SFX.coin();
    const nextId = battle ? battle.stop.id + 1 : (state.currentNextId || 1);
    state.currentNextId = nextId;
    saveState();
    history.replaceState(null, '', window.location.pathname);
    renderNextMonsterScreen(nextId);
  });

  els.btnRetryBattle.addEventListener('click', () => {
    if (battle) startBattle(battle.stop);
  });

  els.btnSlidePrev.addEventListener('click', () => {
    if (currentSlide > 0) {
      SFX.click();
      currentSlide -= 1;
      updateWrappedSlide();
    }
  });

  els.btnSlideNext.addEventListener('click', () => {
    SFX.click();
    currentSlide = (currentSlide + 1) % TOTAL_SLIDES;
    updateWrappedSlide();
  });

  els.btnReplayOrion.addEventListener('click', () => {
    const orion = STOPS.find((s) => s.id === 3);
    if (orion) startBattle(orion);
  });

  // Secret 5-tap on the title heading opens Quest Master Preview drawer!
  let titleTapCount = 0;
  let titleTapTimer = null;
  els.titleHeading.addEventListener('click', () => {
    titleTapCount += 1;
    clearTimeout(titleTapTimer);
    titleTapTimer = setTimeout(() => {
      titleTapCount = 0;
    }, 1500);
    if (titleTapCount >= 5) {
      titleTapCount = 0;
      SFX.coin();
      openDebugModal();
    }
  });

  els.btnCloseDebug.addEventListener('click', () => {
    SFX.click();
    els.modalDebug.hidden = true;
  });

  window.addEventListener('hashchange', routeFromHash);

  // Register offline Service Worker (gracefully skipped on file://)
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  }

  updateHud();
  routeFromHash();
})();

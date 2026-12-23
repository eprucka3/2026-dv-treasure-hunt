/**
 * MiniQR — Zero-dependency ISO/IEC 18004 QR Code Generator (Byte Mode, EC Level M, Versions 1–10).
 * Supports UTF-8 URLs up to ~213 bytes completely offline with crisp pixelated canvas output.
 */
window.MiniQR = (() => {
  'use strict';

  // GF(256) log/exp tables with primitive polynomial 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  }

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeRemainder(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const result = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ result[0];
      result.copyWithin(0, 1);
      result[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j++) {
          result[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return result;
  }

  // ISO/IEC 18004 Table 9 — EC Level M (Versions 1..10)
  // blocks: array of [count, dataCodewordsPerBlock], ecPerBlock: EC codewords per block
  const VERSION_M = [
    null,
    { ecPerBlock: 10, blocks: [[1, 16]], align: [] },
    { ecPerBlock: 16, blocks: [[1, 28]], align: [6, 18] },
    { ecPerBlock: 26, blocks: [[1, 44]], align: [6, 22] },
    { ecPerBlock: 18, blocks: [[2, 32]], align: [6, 26] },
    { ecPerBlock: 24, blocks: [[2, 43]], align: [6, 30] },
    { ecPerBlock: 16, blocks: [[4, 27]], align: [6, 34] },
    { ecPerBlock: 18, blocks: [[4, 31]], align: [6, 22, 38] },
    { ecPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
    { ecPerBlock: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] },
    { ecPerBlock: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50] },
  ];

  function totalDataCapacity(version) {
    return VERSION_M[version].blocks.reduce((sum, [cnt, dc]) => sum + cnt * dc, 0);
  }

  function pickVersion(byteLen) {
    for (let v = 1; v <= 10; v++) {
      const charCountBits = v < 10 ? 8 : 16;
      const neededBits = 4 + charCountBits + byteLen * 8;
      if (neededBits <= totalDataCapacity(v) * 8) return v;
    }
    throw new Error('URL too long for MiniQR (max ~213 bytes).');
  }

  function encodeDataBytes(bytes, version) {
    const cap = totalDataCapacity(version);
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    // Byte mode indicator (0100)
    pushBits(0b0100, 4);
    pushBits(bytes.length, version < 10 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    // Terminator (up to 4 zero bits)
    const maxBits = cap * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);

    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);

    const out = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      out.push(b);
    }

    // Pad codewords 0xEC, 0x11
    const pads = [0xec, 0x11];
    let p = 0;
    while (out.length < cap) {
      out.push(pads[p]);
      p ^= 1;
    }
    return new Uint8Array(out);
  }

  function interleaveBlocks(dataBytes, version) {
    const spec = VERSION_M[version];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (const [count, dc] of spec.blocks) {
      for (let i = 0; i < count; i++) {
        const slice = dataBytes.subarray(offset, offset + dc);
        offset += dc;
        dataBlocks.push(slice);
        ecBlocks.push(rsComputeRemainder(slice, spec.ecPerBlock));
      }
    }

    const result = [];
    const maxDc = Math.max(...dataBlocks.map((b) => b.length));
    for (let i = 0; i < maxDc; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) result.push(blk[i]);
      }
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (const blk of ecBlocks) {
        result.push(blk[i]);
      }
    }
    return result;
  }

  function bchFormatBits(mask) {
    // EC Level M = 0b00
    const data = (0b00 << 3) | (mask & 7);
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function bchVersionBits(version) {
    let rem = version << 12;
    for (let i = 17; i >= 12; i--) {
      if ((rem >>> i) & 1) rem ^= 0x1f25 << (i - 12);
    }
    return (version << 12) | rem;
  }

  function buildBaseMatrix(version) {
    const size = 17 + version * 4;
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      modules[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    };

    // Finder patterns + separators
    const drawFinder = (tr, tc) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = tr + dr;
          const c = tc + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (onBorder || inInner));
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    const coords = VERSION_M[version].align;
    for (const r of coords) {
      for (const c of coords) {
        const overlapsFinder =
          (r <= 8 && c <= 8) ||
          (r <= 8 && c >= size - 9) ||
          (r >= size - 9 && c <= 8);
        if (overlapsFinder) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(r + dr, c + dc, dist !== 1);
          }
        }
      }
    }

    // Reserve format info areas + fixed dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i++) setFunc(8, size - 1 - i, false);
    for (let i = 0; i < 7; i++) setFunc(size - 1 - i, 8, false);
    setFunc(size - 8, 8, true); // Dark module

    // Version info for V7+
    if (version >= 7) {
      const vBits = bchVersionBits(version);
      for (let i = 0; i < 18; i++) {
        const dark = ((vBits >>> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = size - 11 + (i % 3);
        setFunc(a, b, dark);
        setFunc(b, a, dark);
      }
    }

    return { size, modules, isFunc };
  }

  function applyFormatInfo(modules, size, mask) {
    const bits = bchFormatBits(mask);
    // Bit 0 is LSB, bit 14 is MSB
    const getBit = (i) => (bits >>> i) & 1;

    // Copy 1: around top-left finder
    const tlCoords = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    ];
    for (let i = 0; i < 15; i++) {
      const [r, c] = tlCoords[i];
      modules[r][c] = getBit(14 - i);
    }

    // Copy 2: split across bottom-left & top-right
    for (let i = 0; i < 7; i++) {
      modules[size - 1 - i][8] = getBit(14 - i);
    }
    for (let i = 7; i < 15; i++) {
      modules[8][size - 15 + i] = getBit(14 - i);
    }
  }

  function maskCondition(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function placeCodewords(base, codewords, mask) {
    const { size, isFunc } = base;
    const modules = base.modules.map((row) => new Uint8Array(row));
    let bitIndex = 0;
    const totalBits = codewords.length * 8;

    let goingUp = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5; // Skip vertical timing column
      for (let step = 0; step < size; step++) {
        const r = goingUp ? size - 1 - step : step;
        for (let colOff = 0; colOff < 2; colOff++) {
          const c = right - colOff;
          if (isFunc[r][c]) continue;
          let dark = 0;
          if (bitIndex < totalBits) {
            const byteVal = codewords[bitIndex >>> 3];
            dark = (byteVal >>> (7 - (bitIndex & 7))) & 1;
            bitIndex++;
          }
          if (maskCondition(mask, r, c)) dark ^= 1;
          modules[r][c] = dark;
        }
      }
      goingUp = !goingUp;
    }

    applyFormatInfo(modules, size, mask);
    return modules;
  }

  function penaltyScore(modules, size) {
    let score = 0;
    // Rule 1: consecutive modules in rows/cols
    for (let r = 0; r < size; r++) {
      let runColor = modules[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (let c = 0; c < size; c++) {
      let runColor = modules[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          score += 3;
        }
      }
    }
    return score;
  }

  function generateMatrix(text) {
    const bytes = new TextEncoder().encode(text);
    const version = pickVersion(bytes.length);
    const dataBytes = encodeDataBytes(bytes, version);
    const codewords = interleaveBlocks(dataBytes, version);
    const base = buildBaseMatrix(version);

    let bestModules = null;
    let bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const candidate = placeCodewords(base, codewords, mask);
      const score = penaltyScore(candidate, base.size);
      if (score < bestScore) {
        bestScore = score;
        bestModules = candidate;
      }
    }
    return { size: base.size, version, modules: bestModules };
  }

  function renderToCanvas(text, scale = 6, quietZone = 4) {
    const qr = generateMatrix(text);
    const total = (qr.size + quietZone * 2) * scale;
    const canvas = document.createElement('canvas');
    canvas.width = total;
    canvas.height = total;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, total, total);
    ctx.fillStyle = '#000000';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect((c + quietZone) * scale, (r + quietZone) * scale, scale, scale);
        }
      }
    }
    return canvas;
  }

  return { generateMatrix, renderToCanvas };
})();

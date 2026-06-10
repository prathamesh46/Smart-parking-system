// src/utils/qrcode.js
// Pure SVG QR-code matrix generator — no external libraries

const QR_VERSION = 1; // 21×21 modules

// Minimal QR encoding for alphanumeric (for token display)
// We use a simplified visual hash approach that produces deterministic 21×21 grids
export function generateQRMatrix(text) {
  const SIZE = 21;
  const grid = Array.from({ length: SIZE }, () => new Array(SIZE).fill(0));

  // Finder patterns (top-left, top-right, bottom-left)
  function finder(row, col) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const onInner  = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[row + r][col + c] = (onBorder || onInner) ? 1 : 0;
      }
    }
  }
  finder(0, 0);
  finder(0, 14);
  finder(14, 0);

  // Timing patterns
  for (let i = 8; i < 13; i++) {
    grid[6][i] = i % 2 === 0 ? 1 : 0;
    grid[i][6] = i % 2 === 0 ? 1 : 0;
  }

  // Dark module
  grid[13][8] = 1;

  // Data region — fill with deterministic hash of text
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  }

  const dataPositions = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      // Skip finder/timing/format regions
      const inFinder = (r < 9 && c < 9) ||
                       (r < 9 && c >= 13) ||
                       (r >= 13 && c < 9);
      const isTiming = r === 6 || c === 6;
      if (!inFinder && !isTiming) dataPositions.push([r, c]);
    }
  }

  // Fill data cells with hash-derived bits
  let seed = Math.abs(hash);
  for (const [r, c] of dataPositions) {
    seed = (seed * 1664525 + 1013904223) & 0xffffffff;
    grid[r][c] = (seed >>> 16) & 1;
  }

  return grid;
}

export function QRCodeSVG({ token, size = 160 }) {
  const matrix = generateQRMatrix(token || 'SPOTFLOW');
  const N      = matrix.length;
  const cell   = size / N;

  const rects = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (matrix[r][c]) {
        rects.push(
          `<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="currentColor"/>`
        );
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
    <rect width="${size}" height="${size}" fill="white"/>
    <g fill="#0a0a0a">${rects.join('')}</g>
  </svg>`;
}

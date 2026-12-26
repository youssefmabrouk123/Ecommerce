import { BRAND } from '@/config/shop';
import { sectionName, SECTIONS_PER_SIDE } from '@/engine/guide';
import { GRID, SECTION, type Kit } from '@/engine/kits';
import { countColors } from '@/engine/mosaic';
import { drawMosaic, inkOn, rgb } from '@/engine/render';

/** The whole plan on three A4 pages, to build away from the screen. */
export async function planPdf(grid: Uint8Array, kit: Kit): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const ink: [number, number, number] = [24, 24, 28];
  const letter = (i: number) => sectionName(i)[0];

  // cover
  const picture = document.createElement('canvas');
  drawMosaic(picture, grid, kit, 1200);
  doc.setTextColor(...ink).setFont('helvetica', 'bold').setFontSize(26).text('Votre plan de montage', 20, 24);
  doc
    .setFont('helvetica', 'normal')
    .setFontSize(11)
    .text(`${BRAND.name}, coffret ${kit.name}. Commencez par le carré A1, en haut à gauche.`, 20, 32);
  const [left, top, side] = [30, 46, 150];
  doc.addImage(picture.toDataURL('image/jpeg', 0.9), 'JPEG', left, top, side, side);
  const step = side / SECTIONS_PER_SIDE;
  doc.setDrawColor(255).setLineWidth(0.35).setFontSize(11);
  for (let i = 0; i < SECTIONS_PER_SIDE; i++) {
    if (i) doc.line(left + i * step, top, left + i * step, top + side).line(left, top + i * step, left + side, top + i * step);
    doc.text(letter(i), left + (i + 0.5) * step, top - 3, { align: 'center' });
    doc.text(String(i + 1), left - 6, top + (i + 0.5) * step + 1.4, { align: 'center' });
  }
  const counts = countColors(grid);
  kit.colors.forEach((color, i) => {
    const x = 30 + (i % 3) * 52;
    const y = 212 + Math.floor(i / 3) * 20;
    doc.setDrawColor(90).setLineWidth(0.2).setFillColor(...rgb(color.hex)).rect(x, y, 11, 11, 'FD');
    doc.setTextColor(...rgb(inkOn(color.hex, kit))).setFont('helvetica', 'bold').setFontSize(13).text(String(i + 1), x + 5.5, y + 7.3, { align: 'center' });
    doc.setTextColor(...ink).setFontSize(11).text(`${counts[i]} briques`, x + 15, y + 5);
    doc.setFont('helvetica', 'normal').text(color.name, x + 15, y + 9.8);
  });

  // plan: three columns of sections, then two
  const u = 5.2;
  const [ox, oy] = [18, 26];
  for (const [from, width] of [[0, 30], [30, 20]]) {
    doc.addPage();
    doc.setTextColor(...ink).setFont('helvetica', 'bold').setFontSize(14);
    doc.text(`Colonnes ${letter(from / SECTION)} à ${letter((from + width) / SECTION - 1)}`, ox, 14);
    doc.setFontSize(8).setLineWidth(0.1).setDrawColor(110);
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < width; x++) {
        const color = grid[y * GRID + from + x];
        const hex = kit.colors[color].hex;
        doc.setFillColor(...rgb(hex)).rect(ox + x * u, oy + y * u, u, u, 'FD');
        doc.setTextColor(...rgb(inkOn(hex, kit))).text(String(color + 1), ox + (x + 0.5) * u, oy + (y + 0.5) * u + 1, { align: 'center' });
      }
    }
    doc.setDrawColor(0).setLineWidth(0.7).setTextColor(...ink).setFontSize(11);
    for (let x = 0; x <= width; x += SECTION) {
      doc.line(ox + x * u, oy, ox + x * u, oy + GRID * u);
      if (x < width) doc.text(letter((from + x) / SECTION), ox + (x + SECTION / 2) * u, oy - 2.6, { align: 'center' });
    }
    for (let y = 0; y <= GRID; y += SECTION) {
      doc.line(ox, oy + y * u, ox + width * u, oy + y * u);
      if (y < GRID) doc.text(String(y / SECTION + 1), ox - 5, oy + (y + SECTION / 2) * u + 1.4, { align: 'center' });
    }
  }
  return doc.output('blob');
}

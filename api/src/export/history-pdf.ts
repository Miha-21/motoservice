import PDFDocument from 'pdfkit';
import type { MotorcycleDto } from '../motorcycles/dto/motorcycle.dto';
import type { ServiceDto } from '../services/dto/service.dto';
import { formatDate, formatPrice, formatState } from './format';

export interface HistoryPdfInput {
  motorcycle: MotorcycleDto;
  /** Najnovejši servis je prvi. */
  services: ServiceDto[];
  code: string;
  /** Današnji datum (polnoč po UTC). */
  exportedOn: Date;
}

// Vgrajene pisave PDF nimajo črke č, zato uporabimo DejaVu.
const REGULAR = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf');
const BOLD = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf');

// Brez ligatur, sicer iskanje in kopiranje »filter« prebereta kot »flter«.
const PLAIN = {
  features: { liga: false },
} as unknown as PDFKit.Mixins.TextOptions;

const MARGIN = 50;
const TEXT = '#1d2327';
const MUTED = '#59636b';
const LINE = '#d5dade';
const ACCENT = '#1f4e5f';

/** Sestavi servisno knjižico motocikla. Ne dostopa do baze. */
export function buildHistoryPdf(input: HistoryPdfInput): Promise<Buffer> {
  const { motorcycle, services, code, exportedOn } = input;
  const title = `${motorcycle.make} ${motorcycle.model}`;
  const doc = new PDFDocument({
    size: 'A4',
    margin: MARGIN,
    bufferPages: true,
    info: { Title: `Servisna knjižica – ${title}`, Creator: 'MotoService' },
  });
  const result = new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const write = (text: string, size: number, color = TEXT, font = REGULAR) =>
    doc.font(font).fontSize(size).fillColor(color).text(text, PLAIN);

  write('MotoService · Servisna knjižica', 10, ACCENT, BOLD);
  doc.moveDown(0.5);
  write(title, 20, TEXT, BOLD);
  doc.moveDown(0.3);
  const details = [
    ['Letnik', String(motorcycle.year)],
    ['Registrska oznaka', motorcycle.plate],
    ['Številka šasije (VIN)', motorcycle.vin],
    [
      'Datum nakupa',
      motorcycle.purchaseDate && formatDate(motorcycle.purchaseDate),
    ],
    ['Stanje števca', currentState(motorcycle)],
    ['Datum izpisa', formatDate(exportedOn)],
  ];
  for (const [label, value] of details) {
    if (value) write(`${label}: ${value}`, 10);
  }

  doc.moveDown(1.5);
  write('Zgodovina servisov', 14, TEXT, BOLD);
  doc.moveDown(0.5);
  if (services.length === 0) write('Vpisanega ni nobenega servisa.', 10);
  for (const service of services) writeService(doc, service);

  const total = totalCost(services);
  if (total !== null) {
    keepTogether(doc, 30);
    write(`Skupaj vpisani stroški: ${formatPrice(total)}`, 10, TEXT, BOLD);
  }

  writeFooters(doc, `${title} · koda izpisa ${code}`);
  doc.end();
  return result;
}

function currentState({ currentKm, currentHours }: MotorcycleDto): string {
  // Terenski motocikel pogosto beleži samo ure, takrat 0 km izpusti.
  const onlyHours = currentHours !== null && currentKm === 0;
  return formatState(onlyHours ? null : currentKm, currentHours);
}

/** Vsota v centih, da se decimalke ne zaokrožijo napačno. */
function totalCost(services: ServiceDto[]): number | null {
  const prices = services.flatMap(({ totalPrice }) => totalPrice ?? []);
  if (prices.length === 0) return null;
  return prices.reduce((sum, price) => sum + Math.round(price * 100), 0) / 100;
}

function writeService(doc: PDFKit.PDFDocument, service: ServiceDto): void {
  const { addedBy, items, note, totalPrice } = service;
  const width = doc.page.width - 2 * MARGIN;
  const author =
    addedBy.workshopName ?? `${addedBy.firstName} ${addedBy.lastName}`;
  const meta = [formatState(service.km, service.engineHours), `vpis: ${author}`]
    .filter(Boolean)
    .join(' · ');
  const lines = items.map(({ serviceType, parts, price }) =>
    [
      `•  ${serviceType.name}`,
      parts && ` – ${parts}`,
      // Pri eni postavki je cena enaka skupni.
      items.length > 1 && price !== null && ` (${formatPrice(price)})`,
    ]
      .filter(Boolean)
      .join(''),
  );
  if (note) lines.push(note);

  const body = lines.join('\n');
  doc.font(REGULAR).fontSize(10);
  keepTogether(doc, 50 + doc.heightOfString(body, { ...PLAIN, width }));

  const top = doc.y;
  doc.font(BOLD).fontSize(11).fillColor(TEXT);
  if (totalPrice !== null) {
    doc.text(formatPrice(totalPrice), MARGIN, top, { width, align: 'right' });
  }
  doc.text(formatDate(service.date), MARGIN, top, PLAIN);
  doc.font(REGULAR).fontSize(9).fillColor(MUTED).text(meta, PLAIN);
  doc.moveDown(0.3);
  doc
    .fontSize(10)
    .fillColor(TEXT)
    .text(body, { ...PLAIN, width });
  doc.moveDown(0.6);
  doc
    .moveTo(MARGIN, doc.y)
    .lineTo(MARGIN + width, doc.y)
    .lineWidth(0.5)
    .strokeColor(LINE)
    .stroke();
  doc.moveDown(0.8);
}

/** Servisa ne prelomi med strani, če ga je mogoče izpisati na eni. */
function keepTogether(doc: PDFKit.PDFDocument, height: number): void {
  if (doc.y + height > doc.page.height - MARGIN) doc.addPage();
}

function writeFooters(doc: PDFKit.PDFDocument, text: string): void {
  const { start, count } = doc.bufferedPageRange();
  for (let page = start; page < start + count; page++) {
    doc.switchToPage(page);
    // Noga je v spodnjem robu, kjer bi pdfkit sicer začel novo stran.
    doc.page.margins.bottom = 0;
    doc
      .font(REGULAR)
      .fontSize(8)
      .fillColor(MUTED)
      .text(
        `${text} · stran ${page + 1} od ${count}`,
        MARGIN,
        doc.page.height - 35,
        {
          ...PLAIN,
          width: doc.page.width - 2 * MARGIN,
          align: 'center',
          height: 12,
          ellipsis: true,
        },
      );
  }
}

const form = document.getElementById('generator-form');
const lengthGroup = document.getElementById('length-group');
const wordCount = document.getElementById('word-count');
const wordCountLabel = document.getElementById('word-count-label');
const output = document.getElementById('output');
const downloadTextBtn = document.getElementById('download-text');
const downloadPdfBtn = document.getElementById('download-pdf');

let latestText = '';

const tonePhrases = {
  sachlich: 'Die Beschreibung informiert klar über die wichtigsten Eigenschaften und den konkreten Nutzen.',
  verkaufsstark: 'Die Beschreibung hebt den Mehrwert pointiert hervor und regt direkt zum Kauf an.',
  inspirierend: 'Die Beschreibung weckt Bilder im Kopf und zeigt, wie der Artikel den Alltag bereichert.'
};

function wordCountOf(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function toSentences(text) {
  return text
    .split(/\n|,|;/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.replace(/[.!?]+$/, ''));
}

function buildDescription({ title, category, audience, featureList, tone, medium, targetWords }) {
  const intro = `${title} ist ein Artikel aus der Kategorie ${category}, entwickelt für ${audience}.`;
  const mediumSentence = `Diese Version ist speziell auf das Medium ${medium} zugeschnitten und kann sofort eingesetzt werden.`;
  const featureSentence = `Im Fokus stehen folgende Merkmale: ${featureList.join(', ')}.`;
  const valueSentence = 'Dadurch entstehen klare Vorteile bei Anwendung, Komfort und Wiedererkennung im täglichen Einsatz.';
  const toneSentence = tonePhrases[tone];
  const callToAction = `Für ${medium} empfiehlt sich eine eindeutige Platzierung mit konkreter Handlungsaufforderung und präzisem Nutzenversprechen.`;

  const pool = [intro, mediumSentence, featureSentence, valueSentence, toneSentence, callToAction];

  let result = '';
  let index = 0;
  while (wordCountOf(result) < targetWords) {
    result += `${pool[index % pool.length]} `;
    index += 1;
    if (index > 100) {
      break;
    }
  }

  const words = result.trim().split(/\s+/);
  return `${words.slice(0, targetWords).join(' ')}.`;
}

function updateRangeByGroup() {
  const selected = lengthGroup.options[lengthGroup.selectedIndex];
  const min = Number(selected.dataset.min);
  const max = Number(selected.dataset.max);

  wordCount.min = String(min);
  wordCount.max = String(max);

  if (Number(wordCount.value) < min || Number(wordCount.value) > max) {
    wordCount.value = String(Math.floor((min + max) / 2));
  }

  wordCountLabel.textContent = wordCount.value;
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function createSimplePdf(text) {
  const lines = text.split('\n').flatMap((line) => line.match(/.{1,88}/g) || ['']);
  const escapedLines = lines.map((line) => line.replace(/\\/g, '\\\\').replace(/[()]/g, '\\$&'));

  let y = 780;
  const contentLines = ['BT', '/F1 10 Tf', '50 800 Td'];
  for (const line of escapedLines) {
    const move = y === 780 ? '' : '0 -14 Td';
    if (move) contentLines.push(move);
    contentLines.push(`(${line}) Tj`);
    y -= 14;
    if (y < 60) {
      contentLines.push('ET');
      contentLines.push('BT');
      contentLines.push('/F1 10 Tf');
      contentLines.push('50 800 Td');
      y = 780;
    }
  }
  contentLines.push('ET');

  const stream = contentLines.join('\n');
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    `5 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += `${obj}\n`;
  }

  const xrefPosition = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPosition}\n%%EOF`;
  return pdf;
}

lengthGroup.addEventListener('change', updateRangeByGroup);
wordCount.addEventListener('input', () => {
  wordCountLabel.textContent = wordCount.value;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const formData = new FormData(form);
  const title = formData.get('title').toString().trim();
  const category = formData.get('category').toString().trim();
  const audience = formData.get('audience').toString().trim();
  const tone = formData.get('tone').toString();
  const targetWords = Number(wordCount.value);
  const media = formData.getAll('media').map((value) => value.toString());
  const features = toSentences(formData.get('features').toString());

  if (!media.length) {
    output.textContent = 'Bitte wähle mindestens ein Ausgabemedium aus.';
    return;
  }

  const featureList = features.length ? features : ['verlässliche Qualität', 'zeitgemäßes Design'];

  const sections = media.map((medium) => {
    const description = buildDescription({
      title,
      category,
      audience,
      featureList,
      tone,
      medium,
      targetWords
    });

    return `### ${medium} (${targetWords} Wörter)\n${description}`;
  });

  latestText = sections.join('\n\n');
  output.textContent = latestText;

  downloadTextBtn.disabled = false;
  downloadPdfBtn.disabled = false;
});

downloadTextBtn.addEventListener('click', () => {
  if (!latestText) return;
  downloadFile('artikelbeschreibung.txt', latestText, 'text/plain;charset=utf-8');
});

downloadPdfBtn.addEventListener('click', () => {
  if (!latestText) return;
  const pdf = createSimplePdf(latestText);
  downloadFile('artikelbeschreibung.pdf', pdf, 'application/pdf');
});

updateRangeByGroup();

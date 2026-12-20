/* Real PDF Reader powered by PDF.js (CDN)
 * Tailored for 2-column admission exam PDFs with watermarks, Roman numerals (I., II., III.),
 * A)-E) alternatives, and trailing answer key tables (1 pair or 5+ pairs per row).
 * Extracts lightweight text only; never stores the raw PDF binary.
 */
window.AppPdfReader = (function () {
  const PDFJS_VERSION = '3.11.174';
  const PDFJS_CDN = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`;
  const PDFJS_WORKER_CDN = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;
  const LETTER_INDEX = { A: 0, B: 1, C: 2, D: 3, E: 4 };

  const KEY_HEADING_RE = /(?:CUADRO|TABLA|HOJA)\s+DE\s+CLAVES|CLAVES?\s+DE\s+RESPUESTAS?/i;
  const HEADER_NOISE_RE = /©|JARAPOST|Impulso\s+Acad[eé]mico|Informes\s*(?:y\s*pedidos)?\s*:|Derechos\s+de\s+autor/i;
  const QUESTION_START_RE = /^(\d{1,3})\s*[\.\)]\s+(.+)$/;
  const OPTION_START_RE = /^([A-E])\s*[\)\.]\s*(.*)$/;
  const ROMAN_START_RE = /^(I|II|III|IV|V|VI|VII|VIII|IX|X)\s*[\.\)]\s+(.+)$/;

  let pdfJsLoadPromise = null;

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfJsLoadPromise) return pdfJsLoadPromise;

    pdfJsLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = PDFJS_CDN;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
          resolve(window.pdfjsLib);
        } else {
          pdfJsLoadPromise = null;
          reject(new Error('PDF.js no se cargó correctamente.'));
        }
      };
      script.onerror = () => {
        pdfJsLoadPromise = null;
        reject(new Error('No se pudo cargar PDF.js desde internet. Revisa tu conexión.'));
      };
      document.head.appendChild(script);
    });

    return pdfJsLoadPromise;
  }

  function cleanText(str) {
    return String(str || '')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function joinTokens(items) {
    if (!items.length) return '';
    const sorted = items.slice().sort((a, b) => a.x - b.x);
    let out = '';
    for (let i = 0; i < sorted.length; i++) {
      const t = cleanText(sorted[i].str);
      if (!t) continue;
      if (!out) {
        out = t;
      } else {
        const prev = sorted[i - 1];
        const gap = sorted[i].x - (prev.x + prev.w);
        const noSpaceBefore = /^[,.;:!?\)\]]/.test(t);
        const noSpaceAfter = /[\(\[¿¡]$/.test(out);
        if (noSpaceBefore || noSpaceAfter) {
          out += t;
        } else if (gap < 0.05 && /^[a-zA-ZñÑáéíóúÁÉÍÓÚ]{1,2}$/.test(cleanText(prev.str)) && /^[a-zA-ZñÑáéíóúÁÉÍÓÚ]/.test(t)) {
          out += t;
        } else {
          out += ' ' + t;
        }
      }
    }
    return cleanText(out);
  }

  // Group positioned text items into visual horizontal lines (top to bottom)
  function groupIntoLines(items, yTolerance = 4.5) {
    if (!items.length) return [];
    const sorted = items.slice().sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = [];

    for (const item of sorted) {
      let row = lines.find((l) => Math.abs(l.y - item.y) <= yTolerance);
      if (!row) {
        row = { y: item.y, items: [] };
        lines.push(row);
      }
      row.items.push(item);
    }

    lines.sort((a, b) => b.y - a.y);
    return lines.map((l) => ({
      y: l.y,
      minX: Math.min(...l.items.map((it) => it.x)),
      maxX: Math.max(...l.items.map((it) => it.x + it.w)),
      text: joinTokens(l.items),
      items: l.items.sort((a, b) => a.x - b.x)
    })).filter((l) => l.text.length > 0);
  }

  // Determine the horizontal split x separating left & right columns (or null if single column)
  function detectColumnSplitX(items, pageWidth) {
    if (items.length < 6) return null;
    const mid = pageWidth / 2;
    const leftCount = items.filter((it) => it.x + it.w * 0.5 < mid - 12).length;
    const rightCount = items.filter((it) => it.x + it.w * 0.5 > mid + 12).length;

    // Need clear presence on both halves
    if (leftCount < 3 || rightCount < 3) return null;

    // Check if there is a clean gutter gap around the center [38%..62%]
    const searchStart = pageWidth * 0.38;
    const searchEnd = pageWidth * 0.62;
    let bestX = mid;
    let bestCrossings = Infinity;

    for (let x = searchStart; x <= searchEnd; x += 4) {
      let crossings = 0;
      for (const it of items) {
        // Ignore single-space or tiny items
        if (!cleanText(it.str)) continue;
        if (it.x < x - 2 && it.x + it.w > x + 2) {
          crossings++;
        }
      }
      const distPenalty = Math.abs(x - mid) * 0.001;
      if (crossings + distPenalty < bestCrossings) {
        bestCrossings = crossings + distPenalty;
        bestX = x;
      }
    }

    // Only accept as 2-column if very few tokens cross the center gutter
    const rawCrossings = items.filter((it) => it.x < bestX - 2 && it.x + it.w > bestX + 2).length;
    if (rawCrossings > Math.max(2, items.length * 0.04)) return null;

    return bestX;
  }

  // Extract raw filtered positioned items from a PDF.js page
  async function extractPageItems(page) {
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent({ normalizeWhitespace: true });
    const items = [];

    for (const raw of content.items) {
      const str = cleanText(raw.str);
      if (!str) continue;

      const tr = raw.transform || [10, 0, 0, 10, 0, 0];
      const fontSize = Math.hypot(tr[0], tr[1]);
      const skewX = Math.abs(tr[1]);
      const skewY = Math.abs(tr[2]);
      const x = tr[4];
      const y = tr[5];
      const w = typeof raw.width === 'number' && raw.width > 0 ? raw.width : str.length * fontSize * 0.48;

      // Filter out diagonal/rotated text watermarks and giant decorative watermarks
      if (skewX > 0.25 || skewY > 0.25) continue;
      if (fontSize > 34) continue;

      // Filter out obvious page header/footer noise (top/bottom margins)
      if (y > viewport.height - 46 && HEADER_NOISE_RE.test(str)) continue;
      if (y < 28 && (/^\d{1,3}$/.test(str) || HEADER_NOISE_RE.test(str))) continue;

      items.push({ str, x, y, w, h: fontSize });
    }

    return { width: viewport.width, height: viewport.height, items };
  }

  // Remove exact repeating margin header/footer lines (e.g. copyright bar across all pages)
  function filterRepeatingHeaders(pages) {
    if (pages.length < 2) return;
    const freq = {};
    for (const pg of pages) {
      const lines = groupIntoLines(pg.items, 4.5);
      const marginLines = lines.filter((l) => l.y > pg.height - 62 || l.y < 42);
      const seenOnPage = new Set();
      for (const l of marginLines) {
        const key = l.text.toLowerCase();
        if (key.length > 8 && !seenOnPage.has(key)) {
          seenOnPage.add(key);
          freq[key] = (freq[key] || 0) + 1;
        }
      }
    }

    const noiseSet = new Set(
      Object.keys(freq).filter((k) => freq[k] >= Math.min(2, pages.length))
    );

    if (noiseSet.size === 0) return;

    for (const pg of pages) {
      const lines = groupIntoLines(pg.items, 4.5);
      const dropItems = new Set();
      for (const l of lines) {
        const isMargin = l.y > pg.height - 62 || l.y < 42;
        if (isMargin && noiseSet.has(l.text.toLowerCase())) {
          l.items.forEach((it) => dropItems.add(it));
        }
      }
      if (dropItems.size > 0) {
        pg.items = pg.items.filter((it) => !dropItems.has(it));
      }
    }
  }

  // Split a question's stem text into intro + Roman numeral items (I., II., III., ...) + optional tail
  function parseRomanStructure(rawLines) {
    const intro = [];
    const statements = [];
    const tail = [];
    let mode = 'intro'; // 'intro' | 'roman' | 'tail'

    for (const line of rawLines) {
      const clean = cleanText(line);
      if (!clean) continue;

      const rMatch = clean.match(ROMAN_START_RE);
      if (rMatch) {
        mode = 'roman';
        statements.push({ numeral: `${rMatch[1]}.`, text: cleanText(rMatch[2]) });
        continue;
      }

      if (mode === 'intro') {
        intro.push(clean);
      } else if (mode === 'roman') {
        // Detect if a trailing question starts right after the last statement
        if (/^(?:¿|Son\s+(?:correctas|verdaderas|falsas)|Marque|Indique|Señale|Determine|¿?Cu[aá]l|Alternativa)/i.test(clean)) {
          mode = 'tail';
          tail.push(clean);
        } else if (statements.length > 0) {
          statements[statements.length - 1].text = cleanText(`${statements[statements.length - 1].text} ${clean}`);
        } else {
          intro.push(clean);
        }
      } else {
        tail.push(clean);
      }
    }

    return {
      stem: cleanText(intro.join(' ')),
      statements,
      questionTail: cleanText(tail.join(' '))
    };
  }

  // Parse a sequential stream of 2-column ordered lines into structured questions
  function parseQuestionsFromLines(lines) {
    const questions = [];
    let current = null;
    let activeOptionIdx = -1;
    let expectedNum = 1;

    function finalizeCurrent() {
      if (!current) return;
      // Require at least 4 options (A-D) to avoid treating disclaimer text as a question
      const filledOptions = current.options.filter((o) => Boolean(o && o.trim()));
      if (filledOptions.length >= 4) {
        const parsedStem = parseRomanStructure(current.stemLines);
        questions.push({
          originalNumber: current.number,
          stem: parsedStem.stem,
          statements: parsedStem.statements,
          questionTail: parsedStem.questionTail,
          options: current.options.map((o) => cleanText(o || ''))
        });
      }
      current = null;
      activeOptionIdx = -1;
    }

    for (const rawLine of lines) {
      const line = cleanText(rawLine);
      if (!line) continue;

      // Skip standalone header noise lines that might remain
      if (HEADER_NOISE_RE.test(line)) continue;

      // Check for option start: A) ... E)
      const optMatch = line.match(OPTION_START_RE);
      if (current && optMatch) {
        const letter = optMatch[1];
        const idx = LETTER_INDEX[letter];
        // Accept logical forward progression (A=0, B=1, C=2, D=3, E=4)
        if (idx !== undefined && (idx === activeOptionIdx + 1 || (activeOptionIdx === -1 && idx === 0))) {
          activeOptionIdx = idx;
          current.options[idx] = cleanText(optMatch[2]);
          continue;
        }
      }

      // Check for question start: "1. ..." / "2. ..."
      const qMatch = line.match(QUESTION_START_RE);
      if (qMatch) {
        const num = parseInt(qMatch[1], 10);
        const text = cleanText(qMatch[2]);
        const isFirstQuestion = !current && questions.length === 0 && num === 1;
        const isNextAfterOptions = current && activeOptionIdx >= 3 && (num === current.number + 1 || (num > current.number && num <= current.number + 5));
        const isNextFallback = !current && num >= expectedNum && num <= expectedNum + 5;

        if (isFirstQuestion || isNextAfterOptions || isNextFallback) {
          finalizeCurrent();
          current = {
            number: num,
            stemLines: [text],
            options: []
          };
          expectedNum = num + 1;
          activeOptionIdx = -1;
          continue;
        }
      }

      // Continuation of current option or stem
      if (current) {
        if (activeOptionIdx >= 0) {
          current.options[activeOptionIdx] = cleanText(`${current.options[activeOptionIdx]} ${line}`);
        } else {
          current.stemLines.push(line);
        }
      }
    }

    finalizeCurrent();
    return questions;
  }

  // Parse answer key table (works for BOTH 1-pair tables and 5+ pairs per row)
  function parseAnswerKeysFromItems(keyItems) {
    const keyMap = {};
    if (!keyItems.length) return keyMap;

    // Group items across all key pages separately by pageIndex so y values don't collide
    const byPage = {};
    for (const it of keyItems) {
      const pIdx = it.pageIndex || 0;
      if (!byPage[pIdx]) byPage[pIdx] = [];
      byPage[pIdx].push(it);
    }

    const pageKeys = Object.keys(byPage).map(Number).sort((a, b) => a - b);
    for (const pIdx of pageKeys) {
      const rows = groupIntoLines(byPage[pIdx], 5.5);
      for (const row of rows) {
        // Ignore heading text itself
        if (KEY_HEADING_RE.test(row.text)) continue;

        // Break every item into compact sub-tokens for pairs like "1 D", "1D", "1. D", "1-D"
        const tokens = [];
        for (const it of row.items) {
          const parts = cleanText(it.str)
            .split(/[\s\-\:\|\u2013\u2014\.]+/)
            .filter(Boolean);
          for (const part of parts) {
            // Handle merged token like "12D" or "12)D"
            const merged = part.match(/^(\d{1,3})\)?([A-Ea-e])$/);
            if (merged) {
              tokens.push(merged[1], merged[2].toUpperCase());
            } else {
              tokens.push(part.replace(/\)$/, ''));
            }
          }
        }

        // Scan left-to-right for (number, A-E) pairs
        for (let i = 0; i < tokens.length - 1; i++) {
          if (/^\d{1,3}$/.test(tokens[i]) && /^[A-E]$/.test(tokens[i + 1])) {
            const num = parseInt(tokens[i], 10);
            if (num >= 1 && num <= 500) {
              keyMap[num] = tokens[i + 1];
              i += 1; // consume letter token
            }
          }
        }
      }
    }

    return keyMap;
  }

  async function parsePdfFile(file, onProgress) {
    if (!file) throw new Error('No se seleccionó ningún archivo PDF.');

    if (typeof onProgress === 'function') onProgress('Cargando lector PDF.js...');
    const pdfjsLib = await loadPdfJs();

    if (typeof onProgress === 'function') onProgress('Leyendo páginas del PDF...');
    const buffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(buffer);

    let pdfDoc;
    try {
      pdfDoc = await pdfjsLib.getDocument({ data: uint8 }).promise;
    } catch (_workerErr) {
      // Fallback for file:// or restricted environments where CDN worker cannot spawn
      pdfDoc = await pdfjsLib.getDocument({ data: uint8, disableWorker: true }).promise;
    }

    const numPages = pdfDoc.numPages;
    const pages = [];
    for (let p = 1; p <= numPages; p++) {
      if (typeof onProgress === 'function') onProgress(`Analizando página ${p} de ${numPages}...`);
      const page = await pdfDoc.getPage(p);
      const pgData = await extractPageItems(page);
      pages.push({ pageIndex: p, ...pgData });
    }

    filterRepeatingHeaders(pages);

    // Split text streams into: (a) 2-column question lines, (b) full-width answer key items
    const questionLines = [];
    const keyItems = [];
    let inAnswerKeySection = false;

    for (const pg of pages) {
      if (inAnswerKeySection) {
        pg.items.forEach((it) => keyItems.push({ ...it, pageIndex: pg.pageIndex }));
        continue;
      }

      // Check full-page horizontal lines for the CUADRO DE CLAVES heading
      const fullLines = groupIntoLines(pg.items, 4.5);
      const headingLine = fullLines.find((l) => KEY_HEADING_RE.test(l.text));

      let qItems = pg.items;
      if (headingLine) {
        inAnswerKeySection = true;
        qItems = pg.items.filter((it) => it.y > headingLine.y + 4);
        const belowItems = pg.items.filter((it) => it.y < headingLine.y - 2);
        belowItems.forEach((it) => keyItems.push({ ...it, pageIndex: pg.pageIndex }));
      }

      if (qItems.length === 0) continue;

      // Order questions in 2 columns: left column top→bottom, then right column top→bottom
      const splitX = detectColumnSplitX(qItems, pg.width);
      if (splitX !== null) {
        const leftItems = qItems.filter((it) => it.x + it.w * 0.5 < splitX);
        const rightItems = qItems.filter((it) => it.x + it.w * 0.5 >= splitX);
        groupIntoLines(leftItems, 4.5).forEach((l) => questionLines.push(l.text));
        groupIntoLines(rightItems, 4.5).forEach((l) => questionLines.push(l.text));
      } else {
        groupIntoLines(qItems, 4.5).forEach((l) => questionLines.push(l.text));
      }
    }

    const parsedQuestions = parseQuestionsFromLines(questionLines);
    const keyMap = parseAnswerKeysFromItems(keyItems);

    const matchedQuestions = [];
    const missingKeyNumbers = [];

    for (const q of parsedQuestions) {
      const keyLetter = keyMap[q.originalNumber];
      const correctIndex = keyLetter ? LETTER_INDEX[keyLetter] : undefined;
      if (correctIndex === undefined) {
        missingKeyNumbers.push(q.originalNumber);
      }
      matchedQuestions.push({
        ...q,
        keyLetter: keyLetter || null,
        correctIndex: correctIndex !== undefined ? correctIndex : 0,
        hasKey: correctIndex !== undefined,
        explanation: keyLetter ? `Clave oficial del cuadro de respuestas: ${keyLetter}.` : 'Sin clave detectada en el cuadro final.'
      });
    }

    // Release PDF memory right away — only lightweight text objects remain
    try {
      await pdfDoc.destroy();
    } catch (_err) {
      /* ignore */
    }

    return {
      pages: numPages,
      questionsDetected: parsedQuestions.length,
      keysDetected: Object.keys(keyMap).length,
      matchedCount: matchedQuestions.filter((q) => q.hasKey).length,
      missingKeyNumbers,
      questions: matchedQuestions
    };
  }

  return { parsePdfFile, loadPdfJs };
})();

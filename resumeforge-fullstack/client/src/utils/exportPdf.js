import html2pdf from 'html2pdf.js';

/**
 * Directly downloads the resume as a STRICT 1-PAGE A4 PDF with active clickable hyperlinks.
 * Renders from an isolated offscreen clone (never mutating the live preview DOM or inheriting
 * preview zoom transforms), disables html2pdf's avoid-all pagebreak spacer injection, and uses
 * full-width fit-to-page scaling so dense resumes fill 100% of the A4 width with zero clipping.
 *
 * @param {string} fullName - Candidate's full name for the file naming (e.g. Aarav_Mehta_Resume.pdf)
 * @param {object|null} resumeData - Full resume state to embed into PDF metadata for 100% lossless re-import
 * @returns {Promise<void>}
 */
export async function downloadResumePdf(fullName = 'Resume', resumeData = null) {
  const target = document.getElementById('a4-print-target');
  if (!target) {
    throw new Error('Resume print target not found.');
  }

  const templateContent = target.querySelector('[class^="tpl-"]');
  if (!templateContent) {
    throw new Error('Resume template content not found.');
  }

  // Format clean filename: e.g. Aarav_Mehta_Resume.pdf
  const cleanName = (fullName || 'Resume').trim().replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_') || 'Resume';
  const filename = `${cleanName}_Resume.pdf`;

  // Wait for custom fonts (Inter, Merriweather, Outfit) before measuring line wraps
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness check fails
    }
  }

  // Mount an isolated offscreen A4 host so live preview transforms/borders/shadows never interfere
  const exportHost = document.createElement('div');
  exportHost.setAttribute('aria-hidden', 'true');
  exportHost.style.position = 'fixed';
  exportHost.style.left = '-10000px';
  exportHost.style.top = '0';
  exportHost.style.width = '210mm';
  exportHost.style.margin = '0';
  exportHost.style.padding = '0';
  exportHost.style.background = '#ffffff';
  exportHost.style.pointerEvents = 'none';
  exportHost.style.zIndex = '-1';

  const exportRoot = document.createElement('div');
  exportRoot.style.width = '210mm';
  exportRoot.style.height = 'auto';
  exportRoot.style.margin = '0';
  exportRoot.style.padding = '0';
  exportRoot.style.background = '#ffffff';
  exportRoot.style.boxSizing = 'border-box';
  exportRoot.style.position = 'relative';
  exportRoot.style.overflow = 'hidden';

  const templateClone = templateContent.cloneNode(true);
  templateClone.classList.add('pdf-export');
  templateClone.style.transform = 'none';
  templateClone.style.margin = '0';
  templateClone.style.boxSizing = 'border-box';
  templateClone.style.minHeight = '0px';

  exportRoot.appendChild(templateClone);
  exportHost.appendChild(exportRoot);
  document.body.appendChild(exportHost);

  try {
    // Measure exact CSS pixel width of 210mm in the current browser environment
    void exportRoot.offsetHeight;
    const a4WidthPx = exportRoot.getBoundingClientRect().width || (210 * 96) / 25.4;
    // Subtract 1px guard so canvas height stays strictly <= 1 A4 page height
    const a4HeightPx = Math.floor(a4WidthPx * (297 / 210)) - 1;

    // Solve for the largest full-width fit scale s in [0.4, 1.0] where:
    // layout width = a4WidthPx / s, visual width = a4WidthPx (100% full width),
    // and visual height = scrollHeight * s <= a4HeightPx (strictly 1 page).
    templateClone.style.width = `${a4WidthPx}px`;
    void templateClone.offsetHeight;
    const naturalHeight = templateClone.scrollHeight;

    let fitRatio = 1;
    if (naturalHeight > a4HeightPx) {
      let low = 0.4;
      let high = 1.0;
      for (let i = 0; i < 12; i++) {
        const mid = (low + high) / 2;
        templateClone.style.width = `${(a4WidthPx / mid).toFixed(2)}px`;
        void templateClone.offsetHeight;
        if (templateClone.scrollHeight * mid <= a4HeightPx) {
          low = mid;
        } else {
          high = mid;
        }
      }
      fitRatio = low;
    }

    const layoutWidthPx = a4WidthPx / fitRatio;
    const layoutMinHeightPx = Math.ceil(a4HeightPx / fitRatio);

    templateClone.style.width = `${layoutWidthPx.toFixed(2)}px`;
    templateClone.style.minHeight = `${layoutMinHeightPx}px`;
    templateClone.style.transformOrigin = 'top left';
    templateClone.style.transform = fitRatio < 1 ? `scale(${fitRatio.toFixed(5)})` : 'none';

    exportRoot.style.width = '210mm';
    exportRoot.style.height = `${a4HeightPx}px`;
    exportRoot.style.overflow = 'hidden';

    void exportRoot.offsetHeight;

    const opt = {
      margin: [0, 0, 0, 0],
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        x: 0,
        y: 0,
        windowWidth: 1024,
        backgroundColor: '#ffffff'
      },
      jsPDF: {
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait'
      },
      enableLinks: true,
      // Disable automatic pagebreak spacer insertion so sections are never pushed onto a deleted page 2
      pagebreak: { mode: [] }
    };

    const worker = html2pdf().from(exportRoot).set(opt);

    await worker
      .toCanvas()
      .then(function clampCanvasToSingleA4() {
        const canvas = this.prop.canvas;
        const pxPageHeight = Math.floor(canvas.width * this.prop.pageSize.inner.ratio);
        // Hard clamping safety guard: ensure canvas never exceeds exactly 1 A4 page height
        if (canvas.height > pxPageHeight) {
          const clamped = document.createElement('canvas');
          clamped.width = canvas.width;
          clamped.height = pxPageHeight;
          const ctx = clamped.getContext('2d');
          ctx.drawImage(canvas, 0, 0);
          this.prop.canvas = clamped;
        }
      })
      .toPdf()
      .then(function enforceSinglePageAndMetadata() {
        const pdf = this.prop.pdf;
        // Safety guard: delete any extra page if created
        while (pdf.internal.getNumberOfPages() > 1) {
          pdf.deletePage(pdf.internal.getNumberOfPages());
        }

        // Embed lossless metadata into PDF document properties for instant re-import
        if (resumeData && typeof resumeData === 'object') {
          try {
            pdf.setProperties({
              title: `${cleanName} Resume`,
              subject: `RESUMEFORGE_METADATA:${encodeURIComponent(JSON.stringify(resumeData))}`,
              author: cleanName,
              creator: 'ResumeForge'
            });
          } catch (e) {
            console.warn('Could not embed resume metadata in PDF:', e);
          }
        }
      })
      .save();
  } finally {
    if (exportHost.parentNode) {
      exportHost.parentNode.removeChild(exportHost);
    }
  }
}

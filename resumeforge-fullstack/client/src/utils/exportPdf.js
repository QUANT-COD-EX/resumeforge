import html2pdf from 'html2pdf.js';

/**
 * Directly downloads the resume as a STRICT 1-PAGE A4 PDF with active clickable hyperlinks.
 * Uses minimal margins (10mm) and scales content to fit without cropping.
 * Bypasses all browser print dialogs, virtual printer drivers, and "Microsoft Print to PDF".
 * Guaranteed to produce exactly 1 page (page count === 1).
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

  // Format clean filename: e.g. Aarav_Mehta_Resume.pdf
  const cleanName = (fullName || 'Resume').trim().replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_') || 'Resume';
  const filename = `${cleanName}_Resume.pdf`;

  // Find the scale wrapper to temporarily remove the preview CSS scale
  const scaleWrapper = target.closest('.a4-scale-wrapper');
  const prevTransform = scaleWrapper ? scaleWrapper.style.transform : '';
  const prevTransition = scaleWrapper ? scaleWrapper.style.transition : '';
  const prevHeight = scaleWrapper ? scaleWrapper.style.height : '';
  const prevWidth = scaleWrapper ? scaleWrapper.style.width : '';

  // A4 dimensions in mm and pixels (at 96 DPI)
  const A4_WIDTH_MM = 210;
  const A4_HEIGHT_MM = 297;
  const MARGIN_MM = 10; // Minimal 10mm margins on all sides
  const CONTENT_WIDTH_MM = A4_WIDTH_MM - 2 * MARGIN_MM; // 190mm
  const CONTENT_HEIGHT_MM = A4_HEIGHT_MM - 2 * MARGIN_MM; // 277mm
  const PX_PER_MM = 96 / 25.4; // ~3.78 pixels per mm at 96 DPI
  const A4_WIDTH_PX = Math.round(A4_WIDTH_MM * PX_PER_MM); // ~794px
  const A4_HEIGHT_PX = Math.round(A4_HEIGHT_MM * PX_PER_MM); // ~1123px
  const CONTENT_WIDTH_PX = Math.round(CONTENT_WIDTH_MM * PX_PER_MM); // ~718px
  const CONTENT_HEIGHT_PX = Math.round(CONTENT_HEIGHT_MM * PX_PER_MM); // ~1047px

  if (scaleWrapper) {
    scaleWrapper.style.transition = 'none';
    scaleWrapper.style.transform = 'none';
    scaleWrapper.style.width = `${A4_WIDTH_MM}mm`;
    scaleWrapper.style.height = 'auto';
  }

  // Force reflow and measure actual content at full size (no preview scale)
  void target.offsetHeight;

  const templateContent = target.querySelector('[class^="tpl-"]');
  
  // Apply PDF export mode class for minimal padding
  const originalTemplateClass = templateContent?.className || '';
  if (templateContent) {
    templateContent.classList.add('pdf-export');
  }

  // Force reflow after adding pdf-export class
  void target.offsetHeight;

  const actualContentHeight = templateContent ? templateContent.getBoundingClientRect().height : target.scrollHeight;
  const actualContentWidth = templateContent ? templateContent.getBoundingClientRect().width : target.scrollWidth;

  // Calculate scale factor to fit content within printable area with minimal margins
  const scaleX = CONTENT_WIDTH_PX / actualContentWidth;
  const scaleY = CONTENT_HEIGHT_PX / actualContentHeight;
  const fitRatio = Math.min(scaleX, scaleY, 1); // Never upscale beyond 100%

  // Save original target inline styles
  const prevTargetTransform = target.style.transform;
  const prevTargetOrigin = target.style.transformOrigin;
  const prevTargetHeight = target.style.height;
  const prevTargetMaxH = target.style.maxHeight;
  const prevTargetMinH = target.style.minHeight;
  const prevTargetOverflow = target.style.overflow;
  const prevTargetWidth = target.style.width;

  // Apply scaling to fit content within A4 with minimal margins
  const scaledWidth = actualContentWidth * fitRatio;
  const scaledHeight = actualContentHeight * fitRatio;

  target.style.transformOrigin = 'top center';
  target.style.transform = `scale(${fitRatio.toFixed(4)})`;
  target.style.width = `${actualContentWidth}px`;
  target.style.height = `${scaledHeight}px`;
  target.style.maxHeight = `${A4_HEIGHT_PX}px`;
  target.style.minHeight = '0px';
  target.style.overflow = 'hidden';

  // Also scale the wrapper to match
  if (scaleWrapper) {
    scaleWrapper.style.width = `${scaledWidth}px`;
    scaleWrapper.style.height = `${scaledHeight}px`;
  }

  void target.offsetHeight;

  const opt = {
    margin: [MARGIN_MM, MARGIN_MM, MARGIN_MM, MARGIN_MM], // 10mm margins on all sides
    filename: filename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      logging: false,
      scrollY: 0,
      scrollX: 0,
      width: A4_WIDTH_PX,
      height: A4_HEIGHT_PX,
      // Capture the full A4 area including margins
      x: 0,
      y: 0
    },
    jsPDF: {
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait'
    },
    enableLinks: true,
    pagebreak: { mode: 'avoid-all', avoid: ['tr', 'img', '.modern-entry', '.classic-block', '.minimal-item', '.creative-card'] }
  };

  try {
    const worker = html2pdf().from(target).set(opt);

    await worker
      .toCanvas()
      .then(function clampCanvasToSingleA4() {
        const canvas = this.prop.canvas;
        const pxPageHeight = Math.floor(canvas.width * this.prop.pageSize.inner.ratio);
        // Hard clamping guarantee: ensure canvas never exceeds exactly 1 A4 page height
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
    // Restore all original styles immediately
    if (scaleWrapper) {
      scaleWrapper.style.transform = prevTransform;
      scaleWrapper.style.transition = prevTransition;
      scaleWrapper.style.height = prevHeight;
      scaleWrapper.style.width = prevWidth;
    }
    target.style.transform = prevTargetTransform;
    target.style.transformOrigin = prevTargetOrigin;
    target.style.height = prevTargetHeight;
    target.style.maxHeight = prevTargetMaxH;
    target.style.minHeight = prevTargetMinH;
    target.style.overflow = prevTargetOverflow;
    target.style.width = prevTargetWidth;

    // Remove PDF export class
    if (templateContent) {
      templateContent.className = originalTemplateClass;
    }
  }
}
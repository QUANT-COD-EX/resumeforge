import React, { useRef, useState, useEffect } from 'react';
import ResumePage, { exampleResume } from './ResumePage.jsx';

const headings = [/summary|profile|about|contact/i, /education/i, /experience/i, /skills/i, /projects/i, /achievements/i, /certifications/i];

export default function ResumePreview({ resumeData, currentStep, example }) {
  const viewportRef = useRef(null);
  const [scale, setScale] = useState(() => {
    if (typeof window === 'undefined') return 0.75;
    const isMobile = window.innerWidth <= 900;
    const availableWidth = isMobile ? window.innerWidth - 32 : (window.innerWidth * 0.54) - 48;
    return Math.min(1, Math.max(0.2, (availableWidth || 600) / 794));
  });
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    const updateScale = () => {

      const padding = 0;
      const measured = viewportRef.current ? viewportRef.current.clientWidth : window.innerWidth;
      const containerWidth = Math.min(measured, window.innerWidth) - padding;
      const a4PixelWidth = 794;
      const calculated = Math.min(1, Math.max(0.2, containerWidth / a4PixelWidth));
      setScale(calculated);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (viewportRef.current) observer.observe(viewportRef.current);
    window.addEventListener('resize', updateScale);

    // CRITICAL FOR PRINT-TO-PDF:
    // Remove the CSS scale transform before printing so the browser PDF engine
    // calculates exact 1:1 bounding box coordinates for all clickable hyperlinks!
    const handleBeforePrint = () => {
      document.body.classList.add('is-exporting-pdf');
      setIsPrinting(true);
    };
    const handleAfterPrint = () => {
      document.body.classList.remove('is-exporting-pdf');
      setIsPrinting(false);
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  // The marker lives on the viewport, outside the document cloned for PDF export.
  React.useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const nodes = viewport.querySelectorAll('h1, h2, h3, .minimal-label');
    const heading = Array.from(nodes).find(node =>
      (currentStep === 0 && node.tagName === 'H1') ||
      (currentStep === 5 && node.textContent === resumeData.meta.achievementHeading) ||
      headings[currentStep]?.test(node.textContent)
    );
    viewport.style.setProperty('--margin-y', heading
      ? (heading.getBoundingClientRect().top - viewport.getBoundingClientRect().top) + 'px'
      : '0px');
    viewport.classList.toggle('marked', Boolean(heading));
  }, [currentStep, resumeData, scale, example]);

  const scaledWidth = Math.round(794 * scale);
  const scaledHeight = Math.round(1123 * scale);

  return (
    <div className="preview-viewport" ref={viewportRef}>
      <div
        className="a4-scale-wrapper"
        style={
          isPrinting
            ? { transform: 'none', height: 'auto', width: '210mm' }
            : {
                width: `${scaledWidth}px`,
                height: `${scaledHeight}px`,
                overflow: 'visible',
                position: 'relative'
              }
        }
      >
        <div
          id={example ? undefined : "a4-print-target"}
          className={example ? "a4-sheet no-print" : "a4-sheet"}
          style={
            isPrinting
              ? {}
              : {
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                  width: '794px',
                  minHeight: '1123px'
                }
          }
        >
          <ResumePage template={resumeData.meta.template} data={example ? exampleResume : resumeData} />
        </div>
      </div>
    </div>
  );
}

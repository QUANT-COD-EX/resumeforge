import React, { useState, useEffect, useRef } from 'react';
import {
  FileDown,
  FilePenLine,
  FileText,
  ClipboardCheck,
  Target,
  Share2,
  ChevronLeft,
  ChevronRight,
  Upload,
  Loader2,
  Menu,
  X
} from 'lucide-react';
import { INITIAL_RESUME_STATE, EMPTY_SECTION_DEFAULTS, normalizeResume } from './defaultData.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { useCompletion } from './hooks/useCompletion.js';
import StepIndicator from './components/StepIndicator.jsx';
import FormSteps from './components/FormSteps.jsx';
import ResumePreview from './components/ResumePreview.jsx';
import AiFeedbackModal from './components/AiFeedbackModal.jsx';
import TailorModal from './components/TailorModal.jsx';
const ImportPdfModal = React.lazy(() => import('./components/ImportPdfModal.jsx'));

const shareId = new URLSearchParams(window.location.search).get('share');

export default function App() {
  const [shared, setShared] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!shareId) return;
    const controller = new AbortController();
    fetch('/api/load-resume/' + encodeURIComponent(shareId), { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(({ resumeData }) => {
        if (!resumeData?.personal) throw new Error('Invalid resume');
        setShared(normalizeResume(resumeData));
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  if (shareId && !shared) return (
    <main className="share-status" role="status">
      {failed ? 'This shared resume is unavailable' : 'Opening shared resume…'}
      <a href={window.location.pathname}>Return to my draft</a>
    </main>
  );
  return <Workspace initial={shared || INITIAL_RESUME_STATE} />;
}

function Workspace({ initial }) {
  const suffix = shareId ? ':shared:' + shareId : '';
  const [resumeData, setResumeData, saveFailed] = useLocalStorage('resumeforge_v2' + suffix, initial);
  const [currentStep, setCurrentStep] = useLocalStorage('resumeforge_step' + suffix, 0);

  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isTailorOpen, setIsTailorOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [notice, setNotice] = useState(null);

  const hasData = Object.values(resumeData.personal).some(Boolean) ||
    Object.values(resumeData.skills).some(items => items.length) ||
    ['education', 'experience', 'projects', 'achievements', 'certifications'].some(key =>
      resumeData[key].some(({ id, ...entry }) => Object.values(entry).flat().some(Boolean)));

  const menuRef = useRef(null);
  const completion = useCompletion(resumeData);
  const editor = useRef(null);
  useEffect(() => {
    if (window.innerWidth <= 860 && editor.current.getBoundingClientRect().top < 0) {
      editor.current.scrollIntoView({ block: 'start' });
    }
  }, [currentStep]);

  // Close menu on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  // Clean up legacy v1 storage key if present
  useEffect(() => {
    try {
      window.localStorage.removeItem('resumeforge_v1');
    } catch {}
  }, []);

  const updateSection = (sectionKey, newValue) => {
    setResumeData((prev) => ({
      ...prev,
      meta: { ...prev.meta, lastUpdated: new Date().toISOString() },
      [sectionKey]: newValue
    }));
  };

  const resetSection = (sectionKey) => {
    if (EMPTY_SECTION_DEFAULTS[sectionKey] !== undefined && window.confirm('Clear this section from the current draft?')) {
      updateSection(sectionKey, EMPTY_SECTION_DEFAULTS[sectionKey]);
    }
  };

  /**
   * Directly downloads the PDF file with the candidate's name and preserves all clickable links.
   * Never opens the browser print dialog or triggers "Microsoft Print to PDF".
   */
  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const candidateName = resumeData?.personal?.fullName || 'Resume';
      const { downloadResumePdf } = await import('./utils/exportPdf.js');
      await downloadResumePdf(candidateName, resumeData);
      const cleanFileName = `${(candidateName).trim().replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_')}_Resume.pdf`;
      setNotice(`Downloaded ${cleanFileName}`);
      setTimeout(() => setNotice(null), 4000);
    } catch (err) {
      console.error('Direct PDF download error:', err);
      alert('Could not download PDF directly. Please try again.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportDocx = async () => {
    try {
      const response = await fetch('/api/export-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData })
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(resumeData.personal.fullName || 'Resume').replace(/\s+/g, '_')}.docx`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        return;
      }
    } catch {
      // Build an editable document locally when the service is unavailable
    }

    try {
      const [{ Packer }, { createResumeDocument }] = await Promise.all([
        import('docx'), import('./utils/exportDocx.js')
      ]);
      const blob = await Packer.toBlob(createResumeDocument(resumeData));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = (resumeData.personal.fullName || 'Resume') + '.docx';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    } catch {
      alert('Could not create the Word document. Please try again.');
    }
  };

  const handleShareLink = async () => {
    try {
      const res = await fetch('/api/share-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData })
      });
      if (res.ok) {
        const { shareUrl } = await res.json();
        if (!shareUrl) throw new Error('Missing share link');
        await navigator.clipboard.writeText(shareUrl);
      } else {
        throw new Error('Fallback share');
      }
    } catch {
      alert('Could not copy a public link. Please try again.');
      return;
    }
    setNotice('Public link copied');
    setTimeout(() => setNotice(null), 2500);

  };

  const handleImportParsedResume = (importedData) => {
    if (!importedData) return;
    setResumeData(normalizeResume(importedData));
    setCurrentStep(0); // Return to personal step to see imported info
  };

  return (
    <div className="app-shell">
      <header className="top-navbar no-print">
        <div className="brand-logo">
          <FilePenLine />
          <span className="brand-title">ResumeForge</span>
          <span className="save-state" role="status">{saveFailed ? 'Changes unsaved' : shareId ? 'Shared copy' : 'Saved locally'}</span>
        </div>
        {shareId && <a className="draft-link" href={window.location.pathname}>My draft</a>}
        <button className="quick-import" onClick={() => setIsImportOpen(true)}><Upload /> Import PDF</button>
        <button className="quick-export" disabled={!hasData || isExportingPdf} onClick={handleDownloadPdf}>
          <FileDown /> {isExportingPdf ? 'Exporting…' : 'Export PDF'}
        </button>
        <div className="menu-container" ref={menuRef}>
          <button
            type="button"
            className={`btn-menu-trigger ${isMenuOpen ? 'active' : ''}`}
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-label="Toggle menu bar"
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X size={18} /> : <Menu size={18} />}
            <span className="menu-trigger-text">{isMenuOpen ? 'Close' : 'Menu'}</span>
          </button>

          {isMenuOpen && (
            <>
              <div className="menu-backdrop-overlay" onClick={() => setIsMenuOpen(false)} />
              <div className="menu-dropdown" aria-label="Tools">
              <div className="menu-section-label">Document tools</div>

              <button
                type="button"
                className="menu-item menu-item-primary"
                disabled={!hasData || isExportingPdf}
                onClick={() => {
                  setIsMenuOpen(false);
                  handleDownloadPdf();
                }}
              >
                <div className="menu-item-icon">
                  {isExportingPdf ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}
                </div>
                <div className="menu-item-text">
                  <div className="menu-item-title">Export PDF</div>
                  <div className="menu-item-desc">Download one A4 page with links</div>
                </div>
              </button>

              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setIsMenuOpen(false);
                  setIsImportOpen(true);
                }}
              >
                <div className="menu-item-icon">
                  <Upload size={16} />
                </div>
                <div className="menu-item-text">
                  <div className="menu-item-title">Import PDF</div>
                  <div className="menu-item-desc">Review details found in a PDF</div>
                </div>
              </button>

              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setIsMenuOpen(false);
                  setIsAiOpen(true);
                }}
              >
                <div className="menu-item-icon">
                  <ClipboardCheck size={16} />
                </div>
                <div className="menu-item-text">
                  <div className="menu-item-title">Resume review</div>
                  <div className="menu-item-desc">ATS score, strengths, and improvements</div>
                </div>
              </button>

              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setIsMenuOpen(false);
                  setIsTailorOpen(true);
                }}
              >
                <div className="menu-item-icon">
                  <Target size={16} />
                </div>
                <div className="menu-item-text">
                  <div className="menu-item-title">Tailor to a job</div>
                  <div className="menu-item-desc">Compare your resume with a job description</div>
                </div>
              </button>

              <div className="menu-divider" />

              <button
                type="button"
                className="menu-item"
                disabled={!hasData}
                onClick={() => {
                  setIsMenuOpen(false);
                  handleExportDocx();
                }}
              >
                <div className="menu-item-icon">
                  <FileText size={16} />
                </div>
                <div className="menu-item-text">
                  <div className="menu-item-title">Export Word</div>
                  <div className="menu-item-desc">Download editable Microsoft Word document</div>
                </div>
              </button>

              <button
                type="button"
                className="menu-item"
                disabled={!hasData}
                onClick={() => {
                  setIsMenuOpen(false);
                  handleShareLink();
                }}
              >
                <div className="menu-item-icon">
                  <Share2 />
                </div>
                <div className="menu-item-text">
                  <div className="menu-item-title">Share</div>
                  <div className="menu-item-desc">Copy a public link to this version</div>
                </div>
              </button>
            </div>
          </>
        )}
        </div>
      </header>

      <div className="workspace-split" ref={editor}>
        <StepIndicator currentStep={currentStep} setCurrentStep={setCurrentStep} completion={completion} />
        <section className="editor-pane no-print">
          <div className="form-scroll-container" key={currentStep}>
            <FormSteps
              currentStep={currentStep}
              resumeData={resumeData}
              updateSection={updateSection}
              resetSection={resetSection}
            />
          </div>
          <footer className="step-footer-nav">
            <button
              type="button"
              className="btn-secondary"
              disabled={currentStep === 0}
              onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <span className="step-counter">Step {currentStep + 1} of 8</span>
            <button
              type="button"
              className="btn-primary"
              disabled={currentStep === 7 && (!hasData || isExportingPdf)}
              onClick={currentStep === 7 ? handleDownloadPdf : () => setCurrentStep(currentStep + 1)}
            >
              {currentStep === 7 ? 'Export PDF' : <>Next <ChevronRight /></>}
            </button>
          </footer>
        </section>

        <section className="preview-pane">
          <div className="preview-section-header no-print">
            <span>{hasData ? 'Live preview' : 'Example resume'}</span>
            <span>{resumeData.meta.template} · A4</span>
          </div>
          {!hasData && <p className="example-note no-print">Start typing or import a PDF to replace this example</p>}
          <ResumePreview resumeData={resumeData} currentStep={currentStep} example={!hasData} />
        </section>
      </div>

      {isImportOpen && (
        <React.Suspense fallback={<div role="status" className="toast">Opening PDF import…</div>}>
          <ImportPdfModal isOpen onClose={() => setIsImportOpen(false)} onImport={handleImportParsedResume} />
        </React.Suspense>
      )}
      {isAiOpen && (
        <AiFeedbackModal
          isOpen
          onTailor={() => { setIsAiOpen(false); setIsTailorOpen(true); }}
          onClose={() => setIsAiOpen(false)}
          resumeData={resumeData}
          setCurrentStep={setCurrentStep}
        />
      )}
      {isTailorOpen && (
        <TailorModal isOpen onClose={() => setIsTailorOpen(false)} resumeData={resumeData} updateSection={updateSection} />
      )}

      {notice && <div role="status" className="toast">{notice}</div>}
    </div>
  );
}

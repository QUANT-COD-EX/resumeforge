import Modal from './Modal.jsx';
import React, { useState } from 'react';
import { ClipboardList, X, CheckCircle, AlertTriangle, ArrowUpRight, ChevronRight, FileText, RefreshCw, Target, TrendingUp, Shield } from 'lucide-react';

export default function AiFeedbackModal({ isOpen, onClose, onTailor, resumeData, setCurrentStep }) {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [lastAnalyzed, setLastAnalyzed] = useState(null);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: TrendingUp },
    { id: 'sections', label: 'Section scores', icon: Target },
    { id: 'ats', label: 'ATS checks', icon: Shield },
    { id: 'keywords', label: 'Keywords', icon: ClipboardList },
    { id: 'actions', label: 'Action plan', icon: ArrowUpRight },
    { id: 'benchmark', label: 'Comparison', icon: TrendingUp }
  ];

  if (!isOpen) return null;

  const analyzeResume = async () => {
    setLoading(true);
    let feedback = {};
    try {
      const response = await fetch('/api/ai-feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData })
      });
      if (response.ok) feedback = await response.json();
    } catch { /* The local checks work offline. */ }
    const { personal, skills, education, experience, projects } = resumeData;
    const keywords = Object.values(skills).flat();
    const bullets = experience.flatMap(item => item.bullets || []).filter(Boolean);
    const counted = bullets.filter(text => /\d/.test(text)).length;
    const checks = {
      personalInfo: [personal.fullName, personal.email || personal.phone],
      professionalSummary: [personal.summary],
      experience: [experience.some(item => item.company), bullets.length],
      education: [education.some(item => item.institution)],
      skills: [keywords.length],
      projects: [projects.some(item => item.name)]
    };
    const sectionScores = Object.fromEntries(Object.entries(checks).map(([key, fields]) =>
      [key, Math.round(100 * fields.filter(Boolean).length / fields.length)]));
    const missing = Object.keys(checks).filter(key => sectionScores[key] < 100);
    const localScore = Math.round(Object.values(sectionScores).reduce((a,b) => a + b, 0) / 6);
    setReport({
      overallScore: feedback.overallScore ?? (feedback.score != null ? Math.round(feedback.score * 10) : localScore),
      sectionScores: feedback.sectionScores || sectionScores,
      atsChecks: feedback.atsChecks || {
        sectionCompleteness: { score: localScore, missingSections: missing },
        contactInfo: { score: sectionScores.personalInfo },
        quantifiableMetrics: { score: bullets.length ? Math.round(counted * 100 / bullets.length) : 0,
          totalBullets: bullets.length, bulletsWithMetrics: counted }
      },
      strengths: feedback.strengths || [keywords.length + ' listed skills', counted + ' experience highlights with numbers'],
      criticalIssues: feedback.criticalIssues || feedback.weaknesses || missing,
      recommendedFixes: feedback.recommendedFixes || missing.map(section => ({
        section, priority: 'Review', issue: 'Check the details in this section'
      })),
      keywordGaps: feedback.keywordGaps || { listedSkills: keywords },
      provider: feedback.provider || (feedback.score != null ? 'Estimated review score' : 'Local section checks'),
      improvements: Array.isArray(feedback.improvements) ? feedback.improvements : []
    });
    setLastAnalyzed(new Date().toISOString());
    setLoading(false);
  };

  const handleFixClick = (section) => {
    const stepMap = {
      personalInfo: 0,
      professionalSummary: 0,
      experience: 2,
      projects: 4,
      education: 1,
      skills: 3,
      achievements: 5,
      certifications: 6
    };
    if (stepMap[section] !== undefined) {
      onClose();
      setTimeout(() => setCurrentStep(stepMap[section]), 100);
    }
  };

  const renderOverviewTab = () => (
    <div className="ats-overview">
      <div className="score-banner-large">
        <div className="score-circle-large">
          <span className="score-value">{report.overallScore}</span>
          <span className="score-max">/100</span>
        </div>
        <span>Estimated score</span>
      </div>

      <div className="overview-grid">
        <div className="overview-card strengths">
          <h5><CheckCircle size={16} /> Strengths</h5>
          <ul>{report.strengths?.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>

        <div className="overview-card critical">
          <h5><AlertTriangle size={16} /> To review</h5>
          <ul>{(report.criticalIssues?.length ? report.criticalIssues : ['No critical issues detected']).map((c, i) => <li key={i}>{c}</li>)}</ul>
        </div>

        <div className="overview-card provider">
          <h5>Review source</h5>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            {report.provider || 'AI-Powered ATS Simulator'}
            {lastAnalyzed && <span style={{ marginLeft: '8px', fontSize: '0.75rem' }}>• {new Date(lastAnalyzed).toLocaleTimeString()}</span>}
          </p>
        </div>
      </div>
    </div>
  );

  const renderSectionsTab = () => (
    <div className="sections-tab">
      <div className="section-scores-grid">
        {Object.entries(report.sectionScores || {}).map(([section, score]) => (
          <button type="button" key={section} className="section-score-card" onClick={() => handleFixClick(section)} style={{ cursor: 'pointer' }}>
            <div className="section-header">
              <span className="section-name">{section.replace(/([A-Z])/g, ' $1').trim()}</span>
              <span className="section-score">
                {score}%
              </span>
            </div>
            <div className="section-bar">
              <div className="section-fill" style={{ width: `${score}%` }} />
            </div>
            <span className="section-hint">Edit section</span>
          </button>
        ))}
      </div>
    </div>
  );

  const renderATSTab = () => {
    const checks = report.atsChecks || {};
    const checkItems = [
      { key: 'keywordDensity', label: 'Keyword Density', icon: ClipboardList, data: checks.keywordDensity },
      { key: 'formatCompatibility', label: 'Format Compatibility', icon: FileText, data: checks.formatCompatibility },
      { key: 'sectionCompleteness', label: 'Section Completeness', icon: Target, data: checks.sectionCompleteness },
      { key: 'actionVerbUsage', label: 'Action Verb Usage', icon: ArrowUpRight, data: checks.actionVerbUsage },
      { key: 'quantifiableMetrics', label: 'Quantifiable Metrics', icon: TrendingUp, data: checks.quantifiableMetrics },
      { key: 'contactInfo', label: 'Contact Information', icon: Shield, data: checks.contactInfo }
    ];

    return (
      <div className="ats-checks-tab">
        {checkItems.filter(item => item.data).map(({ key, label, icon: Icon, data }) => (
          <div key={key} className="ats-check-card">
            <div className="ats-check-header">
              <Icon size={16} />
              <span className="ats-check-title">{label}</span>
              <span className="ats-check-score">
                {data.score}%
              </span>
            </div>
            <div className="ats-check-details">
              {data.foundKeywords && data.foundKeywords.length > 0 && (
                <div className="ats-detail">
                  <strong>Found keywords</strong>
                  <div className="keyword-tags">
                    {data.foundKeywords.slice(0, 10).map((kw) => <span key={kw} className="keyword-tag found">{kw}</span>)}
                  </div>
                </div>
              )}
              {data.missingHighValue && data.missingHighValue.length > 0 && (
                <div className="ats-detail">
                  <strong>Missing high-value</strong>
                  <div className="keyword-tags">
                    {data.missingHighValue.map((kw) => <span key={kw} className="keyword-tag missing">{kw}</span>)}
                  </div>
                </div>
              )}
              {data.overusedKeywords && data.overusedKeywords.length > 0 && (
                <div className="ats-detail">
                  <strong>Overused</strong>
                  <div className="keyword-tags">
                    {data.overusedKeywords.map((kw) => <span key={kw} className="keyword-tag overused">{kw}</span>)}
                  </div>
                </div>
              )}
              {data.issues && data.issues.length > 0 && (
                <div className="ats-detail">
                  <strong>Issues</strong>
                  <ul>{data.issues.map((i, idx) => <li key={idx}>{i}</li>)}</ul>
                </div>
              )}
              {data.warnings && data.warnings.length > 0 && (
                <div className="ats-detail">
                  <strong>Warnings</strong>
                  <ul>{data.warnings.map((w, idx) => <li key={idx}>{w}</li>)}</ul>
                </div>
              )}
              {data.missingSections && data.missingSections.length > 0 && (
                <div className="ats-detail">
                  <strong>Missing sections</strong>
                  <ul>{data.missingSections.map((s, idx) => <li key={idx}>{s}</li>)}</ul>
                </div>
              )}
              {data.missing && data.missing.length > 0 && (
                <div className="ats-detail">
                  <strong>Missing fields</strong>
                  <ul>{data.missing.map((m, idx) => <li key={idx}>{m}</li>)}</ul>
                </div>
              )}
              {data.examples && data.examples.length > 0 && (
                <div className="ats-detail">
                  <strong>Good examples</strong>
                  <ul>{data.examples.map((e, idx) => <li key={idx}>{e}</li>)}</ul>
                </div>
              )}
              {data.bulletsWithMetrics !== undefined && data.totalBullets !== undefined && (
                <div className="ats-detail">
                  <strong>Metrics coverage</strong> {data.bulletsWithMetrics}/{data.totalBullets} bullets have quantifiable metrics
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderKeywordsTab = () => {
    const gaps = report.keywordGaps || {};
    return (
      <div className="keywords-tab">
        <div className="keyword-gaps-grid">
          {Object.entries(gaps).map(([role, keywords]) => (
            <div key={role} className="role-keywords-card">
              <h5>{role.replace('for', 'For').replace(/([A-Z])/g, ' $1').trim()}</h5>
              <div className="keyword-tags">
                {keywords.map((kw) => <span key={kw} className="keyword-tag gap">{kw}</span>)}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderActionsTab = () => (
    <div className="actions-tab">
      <h5>Suggested changes</h5>
      <div className="fixes-list">
        {report.improvements.map((text, i) => <p key={i}>{text}</p>)}
        {(report.recommendedFixes || []).map((fix, idx) => (
          <div key={idx} className={`fix-card priority-${fix.priority.toLowerCase()}`}>
            <div className="fix-header">
              <span className={`priority-badge ${fix.priority.toLowerCase()}`}>{fix.priority}</span>
              <span className="fix-section">{fix.section}</span>
              <button 
                type="button" 
                className="fix-action-btn"
                onClick={() => handleFixClick(fix.section)}
              >
                <ChevronRight size={14} /> Fix
              </button>
            </div>
            <p className="fix-issue">{fix.issue}</p>
            {fix.example && <p className="fix-example">{fix.example}</p>}
          </div>
        ))}
      </div>
    </div>
  );

  const renderBenchmarkTab = () => (
    <div className="benchmark-tab">
      <h4>Section comparison</h4>
      <p>Scores reflect this draft only. No verified comparison with other applicants is available.</p>
      {renderSectionsTab()}
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview': return renderOverviewTab();
      case 'sections': return renderSectionsTab();
      case 'ats': return renderATSTab();
      case 'keywords': return renderKeywordsTab();
      case 'actions': return renderActionsTab();
      case 'benchmark': return renderBenchmarkTab();
      default: return renderOverviewTab();
    }
  };

  return (
    <Modal title="Resume review" onClose={onClose}>
      <div className="modal-panel ats-modal-wide">
        <div className="modal-header">
          <div className="modal-title-group">
            <ClipboardList size={20} className="accent-icon" />
            <h3>Resume review</h3>
          </div>
          <button type="button" className="btn-close" aria-label="Close" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          {!report ? (
            <div className="ai-prompt-box">
              <p>Check section coverage, keywords and areas to revise. Scores are estimates and vary by hiring system.</p>
              <button type="button" className="btn-primary" style={{ marginTop: '12px' }} onClick={analyzeResume} disabled={loading}>
                {loading ? 'Reviewing…' : 'Review resume'}
              </button>
            </div>
          ) : (
            <div className="ai-report-results fade-in">
              <div className="ats-tabs">
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`ats-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <tab.icon size={14} />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              <div className="ats-tab-content">
                {renderTabContent()}
              </div>

              <div className="report-actions">
                <button type="button" className="btn-secondary" onClick={analyzeResume} disabled={loading}>
                  <RefreshCw size={14} /> Review again
                </button>
                <button type="button" className="btn-primary" onClick={onTailor}>
                  <Target size={14} /> Tailor to a job
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
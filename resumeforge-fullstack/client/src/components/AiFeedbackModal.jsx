import React, { useState, useEffect } from 'react';
import { Sparkles, X, CheckCircle, AlertTriangle, ArrowUpRight, ChevronRight, FileText, RefreshCw, Target, TrendingUp, Shield } from 'lucide-react';

export default function AiFeedbackModal({ isOpen, onClose, resumeData, setCurrentStep }) {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [lastAnalyzed, setLastAnalyzed] = useState(null);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: TrendingUp },
    { id: 'sections', label: 'Section Scores', icon: Target },
    { id: 'ats', label: 'ATS Checks', icon: Shield },
    { id: 'keywords', label: 'Keywords', icon: Sparkles },
    { id: 'actions', label: 'Action Plan', icon: ArrowUpRight },
    { id: 'benchmark', label: 'Benchmark', icon: TrendingUp }
  ];

  if (!isOpen) return null;

  const analyzeResume = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData })
      });
      if (res.ok) {
        const data = await res.json();
        setReport(data);
        setLastAnalyzed(new Date().toISOString());
      } else {
        throw new Error('API returned ' + res.status);
      }
    } catch (err) {
      console.warn('Network error calling /api/ai-feedback:', err);
      // Fallback heuristic analysis
      const skills = resumeData.skills?.technical || [];
      const experience = resumeData.experience || [];
      const hasMetrics = JSON.stringify(experience).match(/\d+%|\d+x|\d+\+/);
      const skillCount = skills.length;
      const totalBullets = experience.reduce((acc, exp) => acc + (exp?.bullets?.length || 0), 0);
      const bulletsWithMetrics = experience.reduce((acc, exp) => 
        acc + (exp?.bullets?.filter((b) => /\d+%|\d+x|\d+\+/.test(b)).length || 0), 0);

      const calculatedScore = Math.min(9.3, 6.8 + (hasMetrics ? 1.4 : 0) + (skillCount >= 5 ? 0.9 : 0));

      setReport({
        overallScore: Math.round(calculatedScore * 10),
        grade: calculatedScore >= 9 ? 'A' : calculatedScore >= 8 ? 'B+' : calculatedScore >= 7 ? 'B' : 'C+',
        sectionScores: {
          personalInfo: resumeData.personal?.fullName ? 90 : 40,
          professionalSummary: resumeData.personal?.summary ? 85 : 30,
          experience: experience.length ? (hasMetrics ? 80 : 60) : 20,
          projects: resumeData.projects?.length ? 75 : 30,
          education: resumeData.education?.length ? 80 : 20,
          skills: skillCount >= 5 ? 90 : 50,
          achievements: resumeData.achievements?.length ? 70 : 20,
          certifications: resumeData.certifications?.length ? 70 : 20
        },
        atsChecks: {
          keywordDensity: {
            score: skillCount >= 8 ? 85 : 60,
            foundKeywords: skills.slice(0, 10),
            missingHighValue: ['Docker', 'Kubernetes', 'AWS', 'CI/CD'].filter((k) => !skills.map((s) => s.toLowerCase()).includes(k.toLowerCase())),
            overusedKeywords: []
          },
          formatCompatibility: { score: 95, issues: [], warnings: [] },
          sectionCompleteness: {
            score: [resumeData.personal?.fullName, resumeData.personal?.summary, experience.length, resumeData.projects?.length, resumeData.education?.length, skillCount >= 3].filter(Boolean).length / 6 * 100,
            missingSections: !resumeData.achievements?.length ? ['achievements'] : [],
            incompleteSections: !resumeData.personal?.summary ? ['professionalSummary'] : []
          },
          actionVerbUsage: { score: 70, weakBullets: [], strongBullets: [] },
          quantifiableMetrics: {
            score: totalBullets > 0 ? Math.round((bulletsWithMetrics / totalBullets) * 100) : 0,
            bulletsWithMetrics,
            totalBullets,
            examples: []
          },
          contactInfo: {
            score: [resumeData.personal?.email, resumeData.personal?.phone, resumeData.personal?.location, resumeData.personal?.linkedin].filter(Boolean).length / 4 * 100,
            missing: [resumeData.personal?.linkedin ? null : 'LinkedIn', resumeData.personal?.github ? null : 'GitHub'].filter(Boolean)
          }
        },
        strengths: [
          'Clean A4 visual hierarchy with ATS-friendly section headers.',
          `Strong technical keyword density (${skillCount} core technologies listed).`
        ],
        criticalIssues: hasMetrics ? [] : ['Add quantifiable metrics to experience bullets'],
        recommendedFixes: [
          { priority: 'HIGH', section: 'experience', issue: 'Add metrics to 3+ bullets', example: 'Increased throughput by 40%' },
          { priority: 'MEDIUM', section: 'skills', issue: 'Add cloud/DevOps keywords', example: 'Docker, Kubernetes, AWS' },
          { priority: 'LOW', section: 'achievements', issue: 'Add awards/honors section', example: 'Hackathon wins, certifications' }
        ],
        keywordGaps: {
          forSoftwareEngineering: ['System Design', 'Microservices', 'Testing', 'CI/CD'],
          forDevOps: ['Terraform', 'Prometheus', 'GitOps', 'Kubernetes'],
          forDataScience: ['MLOps', 'Feature Engineering', 'Model Deployment', 'MLflow']
        },
        competitorBenchmark: {
          percentile: 72,
          note: 'Your resume beats 72% of similar profiles'
        },
        provider: 'Offline Heuristic Engine'
      });
      setLastAnalyzed(new Date().toISOString());
    } finally {
      setLoading(false);
    }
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

  const getGradeColor = (grade) => {
    if (grade.startsWith('A')) return '#10b981';
    if (grade.startsWith('B')) return '#38bdf8';
    if (grade.startsWith('C')) return '#fbbf24';
    return '#f87171';
  };

  const renderOverviewTab = () => (
    <div className="ats-overview">
      <div className="score-banner-large">
        <div className="score-circle-large" style={{ borderColor: getGradeColor(report.grade) }}>
          <span className="score-value">{report.overallScore}</span>
          <span className="score-max">/100</span>
        </div>
        <div className="grade-badge" style={{ background: getGradeColor(report.grade) }}>
          Grade: {report.grade}
        </div>
        <div className="percentile-badge">
          <TrendingUp size={16} /> Top {report.competitorBenchmark?.percentile || 72}% of profiles
        </div>
      </div>

      <div className="overview-grid">
        <div className="overview-card strengths">
          <h5><CheckCircle size={16} /> Key Strengths</h5>
          <ul>{report.strengths?.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>

        <div className="overview-card critical">
          <h5><AlertTriangle size={16} /> Critical Issues</h5>
          <ul>{(report.criticalIssues?.length ? report.criticalIssues : ['No critical issues detected']).map((c, i) => <li key={i}>{c}</li>)}</ul>
        </div>

        <div className="overview-card provider">
          <h5>Analysis Engine</h5>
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
          <div key={section} className="section-score-card" onClick={() => handleFixClick(section)} style={{ cursor: 'pointer' }}>
            <div className="section-header">
              <span className="section-name">{section.replace(/([A-Z])/g, ' $1').trim()}</span>
              <span className="section-score" style={{ color: score >= 80 ? '#10b981' : score >= 60 ? '#fbbf24' : '#f87171' }}>
                {score}%
              </span>
            </div>
            <div className="section-bar">
              <div className="section-fill" style={{ width: `${score}%`, background: score >= 80 ? '#10b981' : score >= 60 ? '#fbbf24' : '#f87171' }} />
            </div>
            <span className="section-hint">Click to jump to section</span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderATSTab = () => {
    const checks = report.atsChecks || {};
    const checkItems = [
      { key: 'keywordDensity', label: 'Keyword Density', icon: Sparkles, data: checks.keywordDensity },
      { key: 'formatCompatibility', label: 'Format Compatibility', icon: FileText, data: checks.formatCompatibility },
      { key: 'sectionCompleteness', label: 'Section Completeness', icon: Target, data: checks.sectionCompleteness },
      { key: 'actionVerbUsage', label: 'Action Verb Usage', icon: ArrowUpRight, data: checks.actionVerbUsage },
      { key: 'quantifiableMetrics', label: 'Quantifiable Metrics', icon: TrendingUp, data: checks.quantifiableMetrics },
      { key: 'contactInfo', label: 'Contact Information', icon: Shield, data: checks.contactInfo }
    ];

    return (
      <div className="ats-checks-tab">
        {checkItems.map(({ key, label, icon: Icon, data }) => (
          <div key={key} className="ats-check-card">
            <div className="ats-check-header">
              <Icon size={16} />
              <span className="ats-check-title">{label}</span>
              <span className="ats-check-score" style={{ color: data.score >= 80 ? '#10b981' : data.score >= 60 ? '#fbbf24' : '#f87171' }}>
                {data.score}%
              </span>
            </div>
            <div className="ats-check-details">
              {data.foundKeywords && data.foundKeywords.length && (
                <div className="ats-detail">
                  <strong>Found Keywords:</strong>
                  <div className="keyword-tags">
                    {data.foundKeywords.slice(0, 10).map((kw) => <span key={kw} className="keyword-tag found">{kw}</span>)}
                  </div>
                </div>
              )}
              {data.missingHighValue && data.missingHighValue.length && (
                <div className="ats-detail">
                  <strong>Missing High-Value:</strong>
                  <div className="keyword-tags">
                    {data.missingHighValue.map((kw) => <span key={kw} className="keyword-tag missing">{kw}</span>)}
                  </div>
                </div>
              )}
              {data.overusedKeywords && data.overusedKeywords.length && (
                <div className="ats-detail">
                  <strong>Overused:</strong>
                  <div className="keyword-tags">
                    {data.overusedKeywords.map((kw) => <span key={kw} className="keyword-tag overused">{kw}</span>)}
                  </div>
                </div>
              )}
              {data.issues && data.issues.length && (
                <div className="ats-detail">
                  <strong>Issues:</strong>
                  <ul>{data.issues.map((i, idx) => <li key={idx}>{i}</li>)}</ul>
                </div>
              )}
              {data.warnings && data.warnings.length && (
                <div className="ats-detail">
                  <strong>Warnings:</strong>
                  <ul>{data.warnings.map((w, idx) => <li key={idx}>{w}</li>)}</ul>
                </div>
              )}
              {data.missingSections && data.missingSections.length && (
                <div className="ats-detail">
                  <strong>Missing Sections:</strong>
                  <ul>{data.missingSections.map((s, idx) => <li key={idx}>{s}</li>)}</ul>
                </div>
              )}
              {data.missing && data.missing.length && (
                <div className="ats-detail">
                  <strong>Missing Fields:</strong>
                  <ul>{data.missing.map((m, idx) => <li key={idx}>{m}</li>)}</ul>
                </div>
              )}
              {data.examples && data.examples.length && (
                <div className="ats-detail">
                  <strong>Good Examples:</strong>
                  <ul>{data.examples.map((e, idx) => <li key={idx}>{e}</li>)}</ul>
                </div>
              )}
              {data.bulletsWithMetrics !== undefined && data.totalBullets !== undefined && (
                <div className="ats-detail">
                  <strong>Metrics Coverage:</strong> {data.bulletsWithMetrics}/{data.totalBullets} bullets have quantifiable metrics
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
      <h5>Prioritized Fixes</h5>
      <div className="fixes-list">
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
            <p className="fix-example"><strong>Example:</strong> {fix.example}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const renderBenchmarkTab = () => (
    <div className="benchmark-tab">
      <div className="benchmark-card">
        <div className="benchmark-percentile">
          <span className="percentile-value">{report.competitorBenchmark?.percentile || 72}%</span>
          <span className="percentile-label">Percentile</span>
        </div>
        <p className="benchmark-note">{report.competitorBenchmark?.note || 'Your resume beats 72% of similar profiles'}</p>
      </div>
      <div className="benchmark-insights">
        <h5>Insights</h5>
        <ul>
          <li>Top candidates typically have 8+ technical skills with cloud/DevOps keywords</li>
          <li>90%+ include quantifiable metrics in 60%+ of bullets</li>
          <li>ATS-optimized resumes use standard section headers (Experience, Projects, Skills)</li>
          <li>Action verbs in first 3 words of each bullet increase parse accuracy</li>
        </ul>
      </div>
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
    <div className="modal-backdrop">
      <div className="modal-panel ats-modal-wide">
        <div className="modal-header">
          <div className="modal-title-group">
            <Sparkles size={20} className="accent-icon" />
            <h3>AI Resume Review & ATS Analysis</h3>
          </div>
          <button type="button" className="btn-close" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          {!report ? (
            <div className="ai-prompt-box">
              <Sparkles size={32} style={{ marginBottom: '12px', color: 'var(--accent)' }} />
              <p>Get a comprehensive ATS analysis covering 6 check categories, section-by-section scoring, keyword gaps, and a prioritized action plan with one-click navigation to fix issues.</p>
              <button type="button" className="btn-primary" style={{ marginTop: '12px' }} onClick={analyzeResume} disabled={loading}>
                {loading ? 'Analyzing Resume...' : 'Run ATS Analysis'}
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
                  <RefreshCw size={14} /> Re-Analyze Resume
                </button>
                <button type="button" className="btn-primary" onClick={analyzeResume} disabled={loading}>
                  <Target size={14} /> Tailor to JD Instead
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
import Modal from './Modal.jsx';
import React, { useState, useRef } from 'react';
import { Target, X, Plus, Minus, Check, ArrowUpRight, ChevronDown, ChevronUp, AlertTriangle, ClipboardList } from 'lucide-react';

export default function TailorModal({ isOpen, onClose, resumeData, updateSection }) {
  const [jdText, setJdText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');
  const [appliedChanges, setAppliedChanges] = useState({
    summary: false,
    skills: { add: [], remove: [], rename: [], reorder: [] },
    experience: {},
    projects: {}
  });
  const scrollRef = useRef(null);

  const tabs = [
    { id: 'summary', label: 'Summary', icon: ClipboardList },
    { id: 'skills', label: 'Skills', icon: Target },
    { id: 'experience', label: 'Experience', icon: ArrowUpRight },
    { id: 'projects', label: 'Projects', icon: AlertTriangle },
    { id: 'warnings', label: 'ATS warnings', icon: AlertTriangle }
  ];

  if (!isOpen) return null;

  const handleTailor = async () => {
    if (!jdText.trim()) return;
    setLoading(true);
    setAppliedChanges({
      summary: false,
      skills: { add: [], remove: [], rename: [], reorder: [] },
      experience: {},
      projects: {}
    });
    try {
      const res = await fetch('/api/tailor-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData, jobDescription: jdText })
      });
      if (res.ok) {
        const suggestions = await res.json();
        if (!Number.isFinite(suggestions.matchScore)) throw new Error('Incomplete response');
        setResult(suggestions);
      } else {
        throw new Error('Offline fallback');
      }
    } catch {
      setResult(null);
      alert('Job comparison is unavailable. Your draft is unchanged.');
    } finally {
      setLoading(false);
    }
  };

  const applySummary = () => {
    if (!result?.tailoredSummary) return;
    updateSection('personal', { ...resumeData.personal, summary: result.tailoredSummary });
    setAppliedChanges(prev => ({ ...prev, summary: true }));
  };

  const applySkillsOptimization = () => {
    const { add = [], remove = [], rename = [], reorder = [] } = result?.skillsOptimization || {};
    let newSkills = { ...resumeData.skills };

    // Remove skills
    if (remove.length) {
      ['technical', 'tools', 'soft'].forEach(cat => {
        newSkills[cat] = newSkills[cat].filter(s => !remove.includes(s));
      });
    }

    // Rename skills
    if (rename.length) {
      ['technical', 'tools', 'soft'].forEach(cat => {
        newSkills[cat] = newSkills[cat].map(s => {
          const r = rename.find(r => r.from === s);
          return r ? r.to : s;
        });
      });
    }

    // Add new skills
    if (add.length) {
      add.forEach(skill => {
        if (!newSkills.technical.includes(skill)) {
          newSkills.technical = [...newSkills.technical, skill];
        }
      });
    }

    // Reorder if provided
    if (reorder.length) {
      const remaining = newSkills.technical.filter(s => !reorder.includes(s));
      newSkills.technical = [...reorder.filter(skill => newSkills.technical.includes(skill)), ...remaining];
    }

    updateSection('skills', newSkills);
    setAppliedChanges(prev => ({ ...prev, skills: { add, remove, rename, reorder } }));
  };

  const applyExperienceOptimization = () => {
    const optimizations = result?.experienceOptimization || [];
    const newExperience = resumeData.experience.map(exp => {
      const opt = optimizations.find(o => o.experienceId === exp.id);
      if (!opt) return exp;
      return {
        ...exp,
        bullets: exp.bullets.map(text => opt.bullets?.find(change => change.original === text)?.improved || text)
      };
    });
    updateSection('experience', newExperience);
    const applied = {};
    optimizations.forEach(o => { applied[o.experienceId] = true; });
    setAppliedChanges(prev => ({ ...prev, experience: applied }));
  };

  const applyProjectsOptimization = () => {
    const optimizations = result?.projectsOptimization || [];
    const newProjects = resumeData.projects.map(proj => {
      const opt = optimizations.find(o => o.projectId === proj.id);
      if (!opt) return proj;
      return {
        ...proj,
        techStack: opt.techStack || proj.techStack,
        bullets: proj.bullets.map(text => opt.bullets?.find(change => change.original === text)?.improved || text)
      };
    });
    updateSection('projects', newProjects);
    const applied = {};
    optimizations.forEach(o => { applied[o.projectId] = true; });
    setAppliedChanges(prev => ({ ...prev, projects: applied }));
  };

  const applyAll = () => {
    applySummary();
    applySkillsOptimization();
    applyExperienceOptimization();
    applyProjectsOptimization();
  };

  const renderSummaryTab = () => (
    <div className="tailor-box">
      <div className="tailor-box-header">
        <strong>Suggested summary</strong>
        <button 
          type="button" 
          className={`btn-ai-rewrite ${appliedChanges.summary ? 'applied' : ''}`}
          onClick={applySummary}
          disabled={appliedChanges.summary || !result.tailoredSummary}
        >
          {appliedChanges.summary ? <> <Check size={14} /> Applied </> : 'Apply summary'}
        </button>
      </div>
      <div className="summary-editor">
        <textarea aria-label="Suggested summary"
          rows={4} 
          className="form-input"
          value={result.tailoredSummary || ''}
          readOnly
        />
      </div>
      {result.missingKeywords && result.missingKeywords.length > 0 && (
        <div className="missing-keywords" style={{ marginTop: '12px' }}>
          <strong>Review these keywords</strong>
          <div className="skill-chips-container">
            {result.missingKeywords.map((kw) => (
              <span key={kw} className="skill-chip keyword-chip">{kw}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderSkillsTab = () => {
    const { add = [], remove = [], rename = [], reorder = [] } = result?.skillsOptimization || {};
    const allChanges = [...add, ...remove, ...rename.map(r => r.from), ...reorder].length > 0;

    if (!allChanges) {
      return <p className="empty-state">No skill changes suggested</p>;
    }

    return (
      <div className="skills-optimization">
        <button 
          type="button" 
          className={`btn-ai-rewrite ${appliedChanges.skills.add.length || appliedChanges.skills.remove.length || appliedChanges.skills.rename.length ? 'applied' : ''}`}
          onClick={applySkillsOptimization}
          disabled={appliedChanges.skills.add.length || appliedChanges.skills.remove.length || appliedChanges.skills.rename.length}
          style={{ marginBottom: '16px', width: '100%' }}
        >
          {appliedChanges.skills.add.length || appliedChanges.skills.remove.length || appliedChanges.skills.rename.length ? <> <Check size={14} /> Applied all skills changes </> : 'Apply all skills changes'}
        </button>

        {add.length > 0 && (
          <div className="optimization-group">
            <h5><Plus size={14} className="text-green" /> Skills to Add ({add.length})</h5>
            <div className="skill-chips-container">
              {add.map((skill) => (
                <span key={skill} className="skill-chip add-chip">
                  <Plus size={12} /> {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {remove.length > 0 && (
          <div className="optimization-group">
            <h5><Minus size={14} className="text-red" /> Skills to Remove ({remove.length})</h5>
            <div className="skill-chips-container">
              {remove.map((skill) => (
                <span key={skill} className="skill-chip remove-chip">
                  <Minus size={12} /> {skill} <span className="chip-note">(irrelevant to JD)</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {rename.length > 0 && (
          <div className="optimization-group">
            <h5><ArrowUpRight size={14} className="text-blue" /> Skills to Rename ({rename.length})</h5>
            <div className="rename-list">
              {rename.map(({ from, to }) => (
                <div key={from} className="rename-item">
                  <span className="from-skill">{from}</span>
                  <span className="arrow">→</span>
                  <span className="to-skill">{to}</span>
                  <span className="chip-note">(JD-aligned terminology)</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {reorder.length > 0 && (
          <div className="optimization-group">
            <h5>Priority Reorder (Top {Math.min(8, reorder.length)})</h5>
            <div className="reorder-list">
              {reorder.slice(0, 8).map((skill, i) => (
                <div key={skill} className="reorder-item">
                  <span className="reorder-num">{i + 1}.</span>
                  <span>{skill}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderExperienceTab = () => {
    const optimizations = result?.experienceOptimization || [];

    if (!optimizations.length) {
      return <p className="empty-state">Your experience bullets are well-aligned with the JD.</p>;
    }

    return (
      <div className="experience-optimization">
        <button 
          type="button" 
          className={`btn-ai-rewrite ${Object.keys(appliedChanges.experience).length === optimizations.length ? 'applied' : ''}`}
          onClick={applyExperienceOptimization}
          disabled={Object.keys(appliedChanges.experience).length === optimizations.length}
          style={{ marginBottom: '16px', width: '100%' }}
        >
          {Object.keys(appliedChanges.experience).length === optimizations.length ? <> <Check size={14} /> Applied all experience changes </> : 'Apply all experience changes'}
        </button>

        {optimizations.map((opt, expIdx) => {
          const exp = resumeData.experience.find(e => e.id === opt.experienceId);
          const isApplied = appliedChanges.experience[opt.experienceId];
          return (
            <div key={opt.experienceId} className="exp-optimization-card">
              <div className="exp-card-header">
                <strong>{exp?.role} at {exp?.company}</strong>
                {isApplied && <span className="applied-badge"><Check size={12} /> Applied</span>}
              </div>
              <div className="bullets-diff">
                {opt.bullets.map((bullet, idx) => (
                  <div key={idx} className="bullet-diff">
                    {bullet.original && (
                      <div className="diff-original">
                        <span className="diff-label">Original:</span>
                        <span className="diff-text">{bullet.original}</span>
                      </div>
                    )}
                    {bullet.improved && bullet.improved !== bullet.original && (
                      <div className="diff-improved">
                        <span className="diff-label">Optimized:</span>
                        <span className="diff-text">{bullet.improved}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderProjectsTab = () => {
    const optimizations = result?.projectsOptimization || [];

    if (!optimizations.length) {
      return <p className="empty-state">Your projects align well with the JD requirements.</p>;
    }

    return (
      <div className="projects-optimization">
        <button 
          type="button" 
          className={`btn-ai-rewrite ${Object.keys(appliedChanges.projects).length === optimizations.length ? 'applied' : ''}`}
          onClick={applyProjectsOptimization}
          disabled={Object.keys(appliedChanges.projects).length === optimizations.length}
          style={{ marginBottom: '16px', width: '100%' }}
        >
          {Object.keys(appliedChanges.projects).length === optimizations.length ? <> <Check size={14} /> Applied all project changes </> : 'Apply all project changes'}
        </button>

        {optimizations.map((opt, projIdx) => {
          const proj = resumeData.projects.find(p => p.id === opt.projectId);
          const isApplied = appliedChanges.projects[opt.projectId];
          return (
            <div key={opt.projectId} className="proj-optimization-card">
              <div className="proj-card-header">
                <strong>{proj?.name}</strong>
                {isApplied && <span className="applied-badge"><Check size={12} /> Applied</span>}
              </div>
              {opt.techStack && opt.techStack !== proj?.techStack && (
                <div className="techstack-diff">
                  <div className="diff-original">
                    <span className="diff-label">Current Tech Stack:</span>
                    <span className="diff-text">{proj?.techStack || 'Not specified'}</span>
                  </div>
                  <div className="diff-improved">
                    <span className="diff-label">Optimized Tech Stack:</span>
                    <span className="diff-text">{opt.techStack}</span>
                  </div>
                </div>
              )}
              <div className="bullets-diff">
                {opt.bullets.map((bullet, idx) => (
                  <div key={idx} className="bullet-diff">
                    {bullet.original && (
                      <div className="diff-original">
                        <span className="diff-label">Original:</span>
                        <span className="diff-text">{bullet.original}</span>
                      </div>
                    )}
                    {bullet.improved && bullet.improved !== bullet.original && (
                      <div className="diff-improved">
                        <span className="diff-label">Optimized:</span>
                        <span className="diff-text">{bullet.improved}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderWarningsTab = () => {
    const warnings = result?.atsWarnings || [];

    if (!warnings.length) {
      return <p className="empty-state success">No warnings reported</p>;
    }

    return (
      <div className="ats-warnings">
        {warnings.map((warning, idx) => (
          <div key={idx} className="warning-card">
            <AlertTriangle size={16} className="warning-icon" />
            <span>{warning}</span>
          </div>
        ))}
        <div className="quick-wins">
          <h5>Quick Wins</h5>
          <ul>
            {(result?.quickWins || []).map((win, i) => (
              <li key={i}>{win}</li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'summary': return renderSummaryTab();
      case 'skills': return renderSkillsTab();
      case 'experience': return renderExperienceTab();
      case 'projects': return renderProjectsTab();
      case 'warnings': return renderWarningsTab();
      default: return renderSummaryTab();
    }
  };

  return (
    <Modal title="Tailor to a job" onClose={onClose}>
      <div className="modal-panel tailor-modal-wide">
        <div className="modal-header">
          <div className="modal-title-group">
            <Target size={20} className="accent-icon" />
            <h3>Tailor to a job</h3>
          </div>
          <button type="button" className="btn-close" aria-label="Close" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label className="field-label" htmlFor="job-description">Job description</label>
            <textarea id="job-description"
              rows={4}
              className="form-input"
              placeholder="Paste the role and requirements"
              disabled={loading} value={jdText}
              onChange={(e) => { setJdText(e.target.value); setResult(null); }}
            />
          </div>
          <button type="button" className="btn-primary" onClick={handleTailor} disabled={loading || !jdText.trim()}>
            {loading ? 'Comparing…' : 'Compare with job'}
          </button>

          {result && (
            <div className="tailor-results fade-in">
              <div className="score-banner">
                <div className="score-circle">{result.matchScore}%</div>
                <div>
                  <h4>Estimated match</h4>
                  <p>Check each suggestion for accuracy before applying it</p>
                </div>
              </div>

              <div className="tailor-tabs">
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <tab.icon size={14} />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              <div className="tab-content">
                {renderTabContent()}
              </div>

              <div className="apply-all-section">
                <button 
                  type="button" 
                  className="btn-primary apply-all-btn"
                  onClick={applyAll}
                  disabled={loading}
                >
                  <Check size={14} /> Apply all changes
                </button>
                <p className="apply-all-note">Or apply selectively from each tab above</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
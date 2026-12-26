import React, { useState } from 'react';
import { RotateCcw, Plus, Trash2 } from 'lucide-react';
import BulletEditor from './BulletEditor.jsx';
import { isTechnicalTemplate } from './ResumePage.jsx';
import TemplatePicker from './TemplatePicker.jsx';

export default function FormSteps({ currentStep, resumeData, updateSection, resetSection }) {
  const isTechnical = isTechnicalTemplate(resumeData.meta.template);
  const [skillInputs, setSkillInputs] = useState({ technical: '', tools: '', soft: '' });

  const renderPersonalStep = () => {
    const { personal } = resumeData;
    const handleChange = (field, value) => updateSection('personal', { ...personal, [field]: value });

    return (
      <div className="form-step-content fade-in">
        <div className="step-header-bar">
          <div>
            <h3>Personal details</h3>
            <p className="step-subtitle">Add your name and an email or phone number</p>
          </div>
          <button type="button" className="btn-reset" onClick={() => resetSection('personal')}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="field-label" htmlFor="personal-1">Full name</label>
            <input id="personal-1" type="text" className="form-input" value={personal.fullName || ''} onChange={(e) => handleChange('fullName', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="field-label" htmlFor="personal-2">Professional title</label>
            <input id="personal-2" type="text" className="form-input" value={personal.title || ''} onChange={(e) => handleChange('title', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="field-label" htmlFor="personal-3">Email address</label>
            <input id="personal-3" type="email" className="form-input" value={personal.email || ''} onChange={(e) => handleChange('email', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="field-label" htmlFor="personal-4">Phone number</label>
            <input id="personal-4" type="tel" className="form-input" value={personal.phone || ''} onChange={(e) => handleChange('phone', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="field-label" htmlFor="personal-5">Location</label>
            <input id="personal-5" type="text" className="form-input" value={personal.location || ''} onChange={(e) => handleChange('location', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="field-label" htmlFor="personal-6">LinkedIn URL</label>
            <input id="personal-6" type="text" className="form-input" placeholder="linkedin.com/in/username" value={personal.linkedin || ''} onChange={(e) => handleChange('linkedin', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="field-label" htmlFor="personal-7">GitHub URL</label>
            <input id="personal-7" type="text" className="form-input" placeholder="github.com/username" value={personal.github || ''} onChange={(e) => handleChange('github', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="field-label" htmlFor="personal-8">Portfolio link</label>
            <input id="personal-8" type="text" className="form-input" placeholder="yourportfolio.dev" value={personal.portfolio || ''} onChange={(e) => handleChange('portfolio', e.target.value)} />
          </div>
        </div>

        <div className="form-group">
          <label className="field-label" htmlFor="personal-9">Professional summary</label>
          <textarea id="personal-9" rows={4} className="form-input" value={personal.summary || ''} onChange={(e) => handleChange('summary', e.target.value)} />
        </div>
      </div>
    );
  };

  const renderEducationStep = () => {
    const { education } = resumeData;
    const updateEdu = (idx, field, val) => {
      const copy = [...education];
      copy[idx] = { ...copy[idx], [field]: val };
      updateSection('education', copy);
    };
    const addEdu = () => updateSection('education', [...education, { id: `edu-${Date.now()}`, institution: '', degree: '', field: '', startDate: '', endDate: '', gpa: '' }]);
    const removeEdu = (idx) => updateSection('education', education.filter((_, i) => i !== idx));

    return (
      <div className="form-step-content fade-in">
        <div className="step-header-bar">
          <div>
            <h3>Education</h3>
            <p className="step-subtitle">List your most recent qualification first</p>
          </div>
          <button type="button" className="btn-reset" onClick={() => resetSection('education')}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
        {education.map((edu, idx) => (
          <div key={edu.id} className="repeater-card">
            <div className="repeater-card-header">
              <span>Education #{idx + 1}</span>
              <button type="button" aria-label={`Remove entry ${idx + 1}`} className="btn-icon-danger" onClick={() => removeEdu(idx)}><Trash2 size={15} /></button>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-10-${idx}`}>Institution</label>
                <input id={`entry-10-${idx}`} type="text" className="form-input" value={edu.institution} onChange={(e) => updateEdu(idx, 'institution', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-11-${idx}`}>Degree</label>
                <input id={`entry-11-${idx}`} type="text" className="form-input" value={edu.degree} onChange={(e) => updateEdu(idx, 'degree', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-12-${idx}`}>Start year</label>
                <input id={`entry-12-${idx}`} type="text" className="form-input" value={edu.startDate} onChange={(e) => updateEdu(idx, 'startDate', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-13-${idx}`}>End year</label>
                <input id={`entry-13-${idx}`} type="text" className="form-input" value={edu.endDate} onChange={(e) => updateEdu(idx, 'endDate', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-14-${idx}`}>CGPA / Score</label>
                <input id={`entry-14-${idx}`} type="text" className="form-input" value={edu.gpa} onChange={(e) => updateEdu(idx, 'gpa', e.target.value)} />
              </div>
              {isTechnical && (
                <div className="form-group">
                  <label className="field-label" htmlFor={`university-${idx}`}>Affiliated university</label>
                  <input id={`university-${idx}`} className="form-input" value={edu.university || ''} onChange={e => updateEdu(idx, 'university', e.target.value)} />
                </div>
              )}
            </div>
          </div>
        ))}
        <button type="button" className="btn-dashed-add" onClick={addEdu}><Plus size={16} /> Add education entry</button>
      </div>
    );
  };

  const renderExperienceStep = () => {
    const { experience } = resumeData;
    const updateExp = (idx, field, val) => {
      const copy = [...experience];
      copy[idx] = { ...copy[idx], [field]: val };
      updateSection('experience', copy);
    };
    const addExp = () => updateSection('experience', [...experience, { id: `exp-${Date.now()}`, company: '', role: '', startDate: '', endDate: '', current: false, bullets: [''] }]);
    const removeExp = (idx) => updateSection('experience', experience.filter((_, i) => i !== idx));

    return (
      <div className="form-step-content fade-in">
        <div className="step-header-bar">
          <div>
            <h3>Work experience</h3>
            <p className="step-subtitle">Internships, full-time roles, and measurable impact</p>
          </div>
          <button type="button" className="btn-reset" onClick={() => resetSection('experience')}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
        {experience.map((exp, idx) => (
          <div key={exp.id} className="repeater-card">
            <div className="repeater-card-header">
              <span>Role #{idx + 1}</span>
              <button type="button" aria-label={`Remove entry ${idx + 1}`} className="btn-icon-danger" onClick={() => removeExp(idx)}><Trash2 size={15} /></button>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-15-${idx}`}>Company</label>
                <input id={`entry-15-${idx}`} type="text" className="form-input" value={exp.company} onChange={(e) => updateExp(idx, 'company', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-16-${idx}`}>Role title</label>
                <input id={`entry-16-${idx}`} type="text" className="form-input" value={exp.role} onChange={(e) => updateExp(idx, 'role', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-17-${idx}`}>Start date</label>
                <input id={`entry-17-${idx}`} type="text" className="form-input" value={exp.startDate} onChange={(e) => updateExp(idx, 'startDate', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-18-${idx}`}>End date</label>
                <input id={`entry-18-${idx}`} type="text" className="form-input" value={exp.endDate} onChange={(e) => updateExp(idx, 'endDate', e.target.value)} />
              </div>
            </div>
            <BulletEditor bullets={exp.bullets} roleContext={exp.role} onChange={(b) => updateExp(idx, 'bullets', b)} />
          </div>
        ))}
        <button type="button" className="btn-dashed-add" onClick={addExp}><Plus size={16} /> Add work experience</button>
      </div>
    );
  };

  const renderSkillsStep = () => {
    const { skills } = resumeData;
    const addSkill = (cat) => {
      const val = skillInputs[cat].trim();
      if (!val) return;
      if (!skills[cat].includes(val)) {
        updateSection('skills', { ...skills, [cat]: [...skills[cat], val] });
      }
      setSkillInputs({ ...skillInputs, [cat]: '' });
    };
    const removeSkill = (cat, item) => updateSection('skills', { ...skills, [cat]: skills[cat].filter((s) => s !== item) });

    const cats = [
      { key: 'technical', label: 'Languages & frameworks', placeholder: 'React.js, Python, C++' },
      { key: 'tools', label: 'Developer tools & platforms', placeholder: 'Git, Docker, SQLite, Linux' },
      { key: 'soft', label: 'Core competencies & soft skills', placeholder: 'Team Leadership, Agile' }
    ];

    return (
      <div className="form-step-content fade-in">
        <div className="step-header-bar">
          <div>
            <h3>Skills & technologies</h3>
            <p className="step-subtitle">Enter a skill and press Enter to add it</p>
          </div>
          <button type="button" className="btn-reset" onClick={() => resetSection('skills')}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
        {cats.map((c) => (
          <div key={c.key} className="repeater-card">
            <label className="field-label" htmlFor={c.key}>{c.label}</label>
            <div className="skill-input-row">
              <input id={c.key}
                type="text"
                className="form-input"
                value={skillInputs[c.key]}
                placeholder={c.placeholder}
                onChange={(e) => setSkillInputs({ ...skillInputs, [c.key]: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(c.key); } }}
              />
              <button type="button" className="btn-primary" onClick={() => addSkill(c.key)}>Add</button>
            </div>
            <div className="skill-chips-container">
              {skills[c.key].map((s) => (
                <span key={s} className="skill-chip">
                  {s}
                  <button type="button" aria-label={`Remove ${s}`} onClick={() => removeSkill(c.key, s)}>×</button>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderProjectsStep = () => {
    const { projects } = resumeData;
    const updateProj = (idx, field, val) => {
      const copy = [...projects];
      copy[idx] = { ...copy[idx], [field]: val };
      updateSection('projects', copy);
    };
    const addProj = () => updateSection('projects', [...projects, { id: `proj-${Date.now()}`, name: '', techStack: '', link: '', bullets: [''] }]);
    const removeProj = (idx) => updateSection('projects', projects.filter((_, i) => i !== idx));

    return (
      <div className="form-step-content fade-in">
        <div className="step-header-bar">
          <div>
            <h3>Key projects</h3>
            <p className="step-subtitle">Describe what you built and how it was used</p>
          </div>
          <button type="button" className="btn-reset" onClick={() => resetSection('projects')}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
        {projects.map((proj, idx) => (
          <div key={proj.id} className="repeater-card">
            <div className="repeater-card-header">
              <span>Project #{idx + 1}</span>
              <button type="button" aria-label={`Remove entry ${idx + 1}`} className="btn-icon-danger" onClick={() => removeProj(idx)}><Trash2 size={15} /></button>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-19-${idx}`}>Project name</label>
                <input id={`entry-19-${idx}`} type="text" className="form-input" value={proj.name} onChange={(e) => updateProj(idx, 'name', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-20-${idx}`}>Tech stack</label>
                <input id={`entry-20-${idx}`} type="text" className="form-input" value={proj.techStack} onChange={(e) => updateProj(idx, 'techStack', e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label className="field-label" htmlFor={`entry-21-${idx}`}>Live Demo / GitHub Link</label>
              <input id={`entry-21-${idx}`} type="text" className="form-input" value={proj.link} onChange={(e) => updateProj(idx, 'link', e.target.value)} />
            </div>
            <BulletEditor bullets={proj.bullets} roleContext={proj.name} onChange={(b) => updateProj(idx, 'bullets', b)} />
          </div>
        ))}
        <button type="button" className="btn-dashed-add" onClick={addProj}><Plus size={16} /> Add project</button>
      </div>
    );
  };

  const renderAchievementsStep = () => {
    const achievements = resumeData.achievements || [];
    const updateAch = (idx, field, val) => {
      const copy = [...achievements];
      copy[idx] = { ...copy[idx], [field]: val };
      updateSection('achievements', copy);
    };
    const addAch = () => updateSection('achievements', [...achievements, { id: `ach-${Date.now()}`, title: '', description: '', date: '', link: '' }]);
    const removeAch = (idx) => updateSection('achievements', achievements.filter((_, i) => i !== idx));

    return (
      <div className="form-step-content fade-in">
        <div className="step-header-bar">
          <div>
            <h3>Achievements</h3>
            <p className="step-subtitle">Awards, honors, publications, and notable accomplishments</p>
          </div>
          <button type="button" className="btn-reset" onClick={() => resetSection('achievements')}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
        {isTechnical && (
          <div className="form-group">
            <label className="field-label" htmlFor="achievement-heading">Section heading</label>
            <input id="achievement-heading" className="form-input" placeholder="Achievements"
              value={resumeData.meta.achievementHeading || ''}
              onChange={e => updateSection('meta', { ...resumeData.meta, achievementHeading: e.target.value })} />
          </div>
        )}
        {achievements.map((ach, idx) => (
          <div key={ach.id} className="repeater-card">
            <div className="repeater-card-header">
              <span>Achievement #{idx + 1}</span>
              <button type="button" aria-label={`Remove entry ${idx + 1}`} className="btn-icon-danger" onClick={() => removeAch(idx)}><Trash2 size={15} /></button>
            </div>
            <div className="form-group">
              <label className="field-label" htmlFor={`entry-22-${idx}`}>Title</label>
              <input id={`entry-22-${idx}`} type="text" className="form-input" value={ach.title} onChange={(e) => updateAch(idx, 'title', e.target.value)} placeholder="Hackathon Winner, Dean's List" />
            </div>
            <div className="form-group">
              <label className="field-label" htmlFor={`entry-23-${idx}`}>Description</label>
              <textarea id={`entry-23-${idx}`} rows={3} className="form-input" value={ach.description} onChange={(e) => updateAch(idx, 'description', e.target.value)} placeholder="Brief description of the achievement..." />
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-24-${idx}`}>Date / Year</label>
                <input id={`entry-24-${idx}`} type="text" className="form-input" value={ach.date} onChange={(e) => updateAch(idx, 'date', e.target.value)} placeholder="2024" />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-25-${idx}`}>Drive link (optional)</label>
                <input id={`entry-25-${idx}`} type="url" className="form-input" value={ach.link} onChange={(e) => updateAch(idx, 'link', e.target.value)} placeholder="https://drive.google.com/..." />
              </div>
            </div>
          </div>
        ))}
        <button type="button" className="btn-dashed-add" onClick={addAch}><Plus size={16} /> Add achievement</button>
      </div>
    );
  };

  const renderCertificationsStep = () => {
    const certifications = resumeData.certifications || [];
    const updateCert = (idx, field, val) => {
      const copy = [...certifications];
      copy[idx] = { ...copy[idx], [field]: val };
      updateSection('certifications', copy);
    };
    const addCert = () => updateSection('certifications', [...certifications, { id: `cert-${Date.now()}`, name: '', issuer: '', date: '', link: '' }]);
    const removeCert = (idx) => updateSection('certifications', certifications.filter((_, i) => i !== idx));

    return (
      <div className="form-step-content fade-in">
        <div className="step-header-bar">
          <div>
            <h3>Certifications</h3>
            <p className="step-subtitle">Professional certifications, licenses, and credentials</p>
          </div>
          <button type="button" className="btn-reset" onClick={() => resetSection('certifications')}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
        {certifications.map((cert, idx) => (
          <div key={cert.id} className="repeater-card">
            <div className="repeater-card-header">
              <span>Certification #{idx + 1}</span>
              <button type="button" aria-label={`Remove entry ${idx + 1}`} className="btn-icon-danger" onClick={() => removeCert(idx)}><Trash2 size={15} /></button>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-26-${idx}`}>Certification name</label>
                <input id={`entry-26-${idx}`} type="text" className="form-input" value={cert.name} onChange={(e) => updateCert(idx, 'name', e.target.value)} placeholder="AWS Certified Solutions Architect" />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-27-${idx}`}>Issuing organization</label>
                <input id={`entry-27-${idx}`} type="text" className="form-input" value={cert.issuer} onChange={(e) => updateCert(idx, 'issuer', e.target.value)} placeholder="Amazon Web Services" />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-28-${idx}`}>Date earned</label>
                <input id={`entry-28-${idx}`} type="text" className="form-input" value={cert.date} onChange={(e) => updateCert(idx, 'date', e.target.value)} placeholder="2024-03-15" />
              </div>
              <div className="form-group">
                <label className="field-label" htmlFor={`entry-29-${idx}`}>Credential URL (optional)</label>
                <input id={`entry-29-${idx}`} type="url" className="form-input" value={cert.link} onChange={(e) => updateCert(idx, 'link', e.target.value)} placeholder="https://credly.com/..." />
              </div>
            </div>
          </div>
        ))}
        <button type="button" className="btn-dashed-add" onClick={addCert}><Plus size={16} /> Add certification</button>
      </div>
    );
  };

  const renderTemplateStep = () => (
    <div className="form-step-content fade-in">
      <div className="step-header-bar">
        <div>
          <h3>Templates</h3>
          <p className="step-subtitle">Try a layout with your current details</p>
        </div>
      </div>
      <TemplatePicker
        selectedTemplate={resumeData.meta.template}
        onSelect={(tplId) => updateSection('meta', { ...resumeData.meta, template: tplId })}
      />
    </div>
  );

  switch (currentStep) {
    case 0: return renderPersonalStep();
    case 1: return renderEducationStep();
    case 2: return renderExperienceStep();
    case 3: return renderSkillsStep();
    case 4: return renderProjectsStep();
    case 5: return renderAchievementsStep();
    case 6: return renderCertificationsStep();
    case 7: return renderTemplateStep();
    default: return renderPersonalStep();
  }
}

import React from 'react';
import { Check, User, GraduationCap, Briefcase, Wrench, FolderGit2, Palette, Trophy, Award } from 'lucide-react';

export const STEPS = [
  { id: 0, label: 'Personal', icon: User },
  { id: 1, label: 'Education', icon: GraduationCap },
  { id: 2, label: 'Experience', icon: Briefcase },
  { id: 3, label: 'Skills', icon: Wrench },
  { id: 4, label: 'Projects', icon: FolderGit2 },
  { id: 5, label: 'Achievements', icon: Trophy },
  { id: 6, label: 'Certifications', icon: Award },
  { id: 7, label: 'Templates', icon: Palette }
];

export default function StepIndicator({ currentStep, setCurrentStep, completion }) {
  return (
    <nav className="step-indicator-wrapper no-print" aria-label="Resume sections">
      <div className="completion-header">
        <span>Core sections</span><span>{completion.completed} / 5</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ transform: `scaleX(${completion.percent / 100})` }} />
      </div>
      <select aria-label="Go to section" value={currentStep} onChange={e => setCurrentStep(Number(e.target.value))}>
        {STEPS.map(({ id, label }) => (
          <option key={id} value={id}>{label}{completion.sections[id] ? ' · Filled' : ''}</option>
        ))}
      </select>
      <div className="steps-nav">
        {STEPS.map(({ id, label, icon: Icon }) => (
          <React.Fragment key={id}>
            {id === 5 && <span className="nav-label">Optional</span>}
            <button type="button" className="step-tab" aria-current={id === currentStep ? 'step' : undefined}
              onClick={() => setCurrentStep(id)}>
              <Icon />{label}
              {completion.sections[id] && <Check aria-label="Filled" className="filled" />}
            </button>
          </React.Fragment>
        ))}
      </div>
    </nav>
  )
}

import React from 'react';
import { ProjectTitle, LinkedInLink, GitHubLink, PortfolioLink } from './templateLinks.jsx';

export default function ModernTemplate({ data }) {
  const { personal, education, experience, skills, projects, achievements, certifications } = data;
  const hasContact = personal.email || personal.phone || personal.location || personal.linkedin || personal.github || personal.portfolio;
  const hasSkills = (skills?.technical?.length > 0) || (skills?.tools?.length > 0) || (skills?.soft?.length > 0);
  const hasAchievements = achievements?.length > 0;
  const hasCertifications = certifications?.length > 0;

  return (
    <div className="tpl-modern">
      <aside className="modern-sidebar">
        {(personal.fullName || personal.title) && (
          <div className="modern-identity">
            {personal.fullName && <h1 className="modern-name">{personal.fullName}</h1>}
            {personal.title && <p className="modern-title">{personal.title}</p>}
          </div>
        )}

        {hasContact && (
          <div className="modern-side-section">
            <h3 className="modern-side-heading">Contact</h3>
            <ul className="modern-contact-list">
              {personal.email && <li>{personal.email}</li>}
              {personal.phone && <li>{personal.phone}</li>}
              {personal.location && <li>{personal.location}</li>}
              {personal.linkedin && (
                <li>
                  <LinkedInLink url={personal.linkedin} className="modern-contact-link" />
                </li>
              )}
              {personal.github && (
                <li>
                  <GitHubLink url={personal.github} className="modern-contact-link" />
                </li>
              )}
              {personal.portfolio && (
                <li>
                  <PortfolioLink url={personal.portfolio} className="modern-contact-link" />
                </li>
              )}
            </ul>
          </div>
        )}

        {education.length > 0 && (
          <div className="modern-side-section">
            <h3 className="modern-side-heading">Education</h3>
            {education.map((edu) => (
              <div key={edu.id} className="modern-edu-item">
                <div className="modern-edu-degree">{edu.degree}</div>
                <div className="modern-edu-inst">{edu.institution}</div>
                <div className="modern-edu-meta">
                  <span>{edu.startDate} – {edu.endDate}</span>
                  {edu.gpa && <span>• GPA: {edu.gpa}</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        {hasSkills && (
          <div className="modern-side-section">
            <h3 className="modern-side-heading">Skills</h3>
            {skills.technical?.length > 0 && (
              <div className="modern-skill-group">
                <span className="modern-skill-label">Technical</span>
                <div className="modern-skill-tags">
                  {skills.technical.map((s) => <span key={s} className="modern-tag">{s}</span>)}
                </div>
              </div>
            )}
            {skills.tools?.length > 0 && (
              <div className="modern-skill-group">
                <span className="modern-skill-label">Tools</span>
                <div className="modern-skill-tags">
                  {skills.tools.map((s) => <span key={s} className="modern-tag">{s}</span>)}
                </div>
              </div>
            )}
            {skills.soft?.length > 0 && (
              <div className="modern-skill-group">
                <span className="modern-skill-label">Core</span>
                <div className="modern-skill-tags">
                  {skills.soft.map((s) => <span key={s} className="modern-tag">{s}</span>)}
                </div>
              </div>
            )}
          </div>
        )}
      </aside>

      <main className="modern-main">
        {personal.summary && (
          <section className="modern-section">
            <h2 className="modern-section-title">Profile Summary</h2>
            <p className="modern-summary-text">{personal.summary}</p>
          </section>
        )}

        {experience.length > 0 && (
          <section className="modern-section">
            <h2 className="modern-section-title">Work Experience</h2>
            {experience.map((exp) => (
              <div key={exp.id} className="modern-entry">
                <div className="modern-entry-header">
                  <div>
                    <h4 className="modern-role">{exp.role}</h4>
                    <span className="modern-company">{exp.company}</span>
                  </div>
                  <span className="modern-dates">{exp.startDate} – {exp.endDate}</span>
                </div>
                <ul className="modern-bullets">
                  {exp.bullets.filter(Boolean).map((b, i) => <li key={i}>{b}</li>)}
                </ul>
              </div>
            ))}
          </section>
        )}

        {projects.length > 0 && (
          <section className="modern-section">
            <h2 className="modern-section-title">Key Projects</h2>
            {projects.map((proj) => (
              <div key={proj.id} className="modern-entry">
                <div className="modern-entry-header">
                  <div>
                    <h4 className="modern-role">
                      <ProjectTitle proj={proj} className="modern-project-title-link" />
                    </h4>
                    {proj.techStack && <span className="modern-tech">{proj.techStack}</span>}
                  </div>
                </div>
                <ul className="modern-bullets">
                  {proj.bullets.filter(Boolean).map((b, i) => <li key={i}>{b}</li>)}
                </ul>
              </div>
            ))}
          </section>
        )}

        {hasAchievements && (
          <section className="modern-section">
            <h2 className="modern-section-title">Achievements</h2>
            {achievements.map((ach) => (
              <div key={ach.id} className="modern-entry">
                <div className="modern-entry-header">
                  <div>
                    <h4 className="modern-role">{ach.title}</h4>
                    {ach.date && <span className="modern-dates">{ach.date}</span>}
                  </div>
                </div>
                {ach.description && <p className="modern-summary-text">{ach.description}</p>}
                {ach.link && (
                  <a href={ach.link} target="_blank" rel="noopener noreferrer" className="modern-contact-link">
                    View Proof
                  </a>
                )}
              </div>
            ))}
          </section>
        )}

        {hasCertifications && (
          <section className="modern-section">
            <h2 className="modern-section-title">Certifications</h2>
            {certifications.map((cert) => (
              <div key={cert.id} className="modern-entry">
                <div className="modern-entry-header">
                  <div>
                    <h4 className="modern-role">{cert.name}</h4>
                    <span className="modern-company">{cert.issuer}</span>
                  </div>
                  {cert.date && <span className="modern-dates">{cert.date}</span>}
                </div>
                {cert.link && (
                  <a href={cert.link} target="_blank" rel="noopener noreferrer" className="modern-contact-link">
                    View Credential
                  </a>
                )}
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

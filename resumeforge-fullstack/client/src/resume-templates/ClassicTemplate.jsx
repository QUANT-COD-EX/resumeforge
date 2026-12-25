import React from 'react';
import { ProjectTitle, LinkedInLink, GitHubLink, PortfolioLink } from './templateLinks.jsx';

export default function ClassicTemplate({ data }) {
  const { personal, education, experience, skills, projects, achievements, certifications } = data;
  const hasContact = personal.location || personal.phone || personal.email || personal.linkedin || personal.github || personal.portfolio;
  const hasSkills = (skills?.technical?.length > 0) || (skills?.tools?.length > 0) || (skills?.soft?.length > 0);
  const hasAchievements = achievements?.length > 0;
  const hasCertifications = certifications?.length > 0;
  const hasHeader = personal.fullName || personal.title || hasContact;

  const infoItems = [
    personal.location && <span key="loc">{personal.location}</span>,
    personal.phone && <span key="phone">{personal.phone}</span>,
    personal.email && <span key="email">{personal.email}</span>
  ].filter(Boolean);

  const linkItems = [
    personal.linkedin && <LinkedInLink key="li" url={personal.linkedin} className="classic-link-item" iconSize={12} />,
    personal.github && <GitHubLink key="gh" url={personal.github} className="classic-link-item" iconSize={12} />,
    personal.portfolio && <PortfolioLink key="pf" url={personal.portfolio} className="classic-link-item" iconSize={12} />
  ].filter(Boolean);

  const renderSeparatedRow = (items, key) => (
    <div key={key} className="classic-contact-row">
      {items.map((item, idx) => (
        <React.Fragment key={item.key}>
          {idx > 0 && <span className="classic-sep"> • </span>}
          {item}
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <div className="tpl-classic">
      {hasHeader && (
        <header className="classic-header">
          {personal.fullName && <h1 className="classic-name">{personal.fullName}</h1>}
          {personal.title && <p className="classic-title">{personal.title}</p>}
          {hasContact && (
            <div className="classic-contact-bar">
              {infoItems.length > 0 && renderSeparatedRow(infoItems, 'info')}
              {linkItems.length > 0 && renderSeparatedRow(linkItems, 'links')}
            </div>
          )}
        </header>
      )}

      {personal.summary && (
        <section className="classic-section">
          <h2 className="classic-section-heading">Professional Summary</h2>
          <p className="classic-paragraph">{personal.summary}</p>
        </section>
      )}

      {education.length > 0 && (
        <section className="classic-section">
          <h2 className="classic-section-heading">Education</h2>
          {education.map((edu) => (
            <div key={edu.id} className="classic-block">
              <div className="classic-row-between">
                <strong>{edu.institution}</strong>
                <span>{edu.startDate} – {edu.endDate}</span>
              </div>
              <div className="classic-row-between italic-row">
                <span>{edu.degree}</span>
                {edu.gpa && <span>GPA: {edu.gpa}</span>}
              </div>
            </div>
          ))}
        </section>
      )}

      {experience.length > 0 && (
        <section className="classic-section">
          <h2 className="classic-section-heading">Professional Experience</h2>
          {experience.map((exp) => (
            <div key={exp.id} className="classic-block">
              <div className="classic-row-between">
                <strong>{exp.company}</strong>
                <span>{exp.startDate} – {exp.endDate}</span>
              </div>
              <div className="classic-row-between italic-row">
                <span>{exp.role}</span>
              </div>
              <ul className="classic-bullets">
                {exp.bullets.filter(Boolean).map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            </div>
          ))}
        </section>
      )}

      {projects.length > 0 && (
        <section className="classic-section">
          <h2 className="classic-section-heading">Technical Projects</h2>
          {projects.map((proj) => (
            <div key={proj.id} className="classic-block">
              <div className="classic-row-between">
                <div>
                  <strong>
                    <ProjectTitle proj={proj} className="classic-proj-title-link" />
                  </strong>
                  {proj.techStack && <span className="classic-tech"> | {proj.techStack}</span>}
                </div>
              </div>
              <ul className="classic-bullets">
                {proj.bullets.filter(Boolean).map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            </div>
          ))}
        </section>
      )}

      {hasAchievements && (
        <section className="classic-section">
          <h2 className="classic-section-heading">Achievements</h2>
          {achievements.map((ach) => (
            <div key={ach.id} className="classic-block">
              <div className="classic-row-between">
                <strong>{ach.title}</strong>
                {ach.date && <span>{ach.date}</span>}
              </div>
              {ach.description && <p className="classic-paragraph">{ach.description}</p>}
              {ach.link && (
                <p><a href={ach.link} target="_blank" rel="noopener noreferrer" className="classic-link-item">View Proof</a></p>
              )}
            </div>
          ))}
        </section>
      )}

      {hasCertifications && (
        <section className="classic-section">
          <h2 className="classic-section-heading">Certifications</h2>
          {certifications.map((cert) => (
            <div key={cert.id} className="classic-block">
              <div className="classic-row-between">
                <strong>{cert.name}</strong>
                {cert.date && <span>{cert.date}</span>}
              </div>
              <div className="classic-row-between italic-row">
                <span>{cert.issuer}</span>
              </div>
              {cert.link && (
                <p><a href={cert.link} target="_blank" rel="noopener noreferrer" className="classic-link-item">View Credential</a></p>
              )}
            </div>
          ))}
        </section>
      )}

      {hasSkills && (
        <section className="classic-section">
          <h2 className="classic-section-heading">Technical Skills</h2>
          <div className="classic-skills-lines">
            {skills.technical?.length > 0 && <p><strong>Languages & Frameworks:</strong> {skills.technical.join(', ')}</p>}
            {skills.tools?.length > 0 && <p><strong>Developer Tools:</strong> {skills.tools.join(', ')}</p>}
            {skills.soft?.length > 0 && <p><strong>Core Competencies:</strong> {skills.soft.join(', ')}</p>}
          </div>
        </section>
      )}
    </div>
  );
}

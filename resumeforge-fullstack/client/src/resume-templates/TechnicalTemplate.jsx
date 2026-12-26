import React from 'react'
import { formatUrl, isGithubUrl } from './templateLinks.jsx'
import '@fontsource/lato/latin-400.css'
import '@fontsource/lato/latin-700.css'
import '../styles/technical.css'

function Link({ url, children }) {
  return url?.trim()
    ? <a href={formatUrl(url)} target="_blank" rel="noopener noreferrer">{children}</a>
    : children
}

function ContactLine({ items }) {
  const visible = items.filter(([text]) => text)
  if (!visible.length) return null
  return (
    <div className="tech-contact">
      {visible.map(([text, url], i) => (
        <span key={i}><Link url={url}>{text}</Link></span>
      ))}
    </div>
  )
}

function Header({ person }) {
  const { fullName, title, location, phone, email, linkedin, github, portfolio, summary } = person
  if (![fullName, title, location, phone, email, linkedin, github, portfolio].some(Boolean)) {
    return summary && <p className="tech-summary">{summary}</p>
  }
  return (
    <>
      <header>
        <div className="tech-identity">
          {fullName && <h1>{fullName}</h1>}
          {title && <strong>{title}</strong>}
        </div>
        <div className="tech-contacts">
          <ContactLine items={[[location], [phone, 'tel:' + phone], [email, 'mailto:' + email]]} />
          <ContactLine items={[[linkedin && 'LinkedIn', linkedin], [github && 'GitHub', github], [portfolio && 'Portfolio', portfolio]]} />
        </div>
      </header>
      {summary && <p className="tech-summary">{summary}</p>}
    </>
  )
}

function Section({ title, children }) {
  if (!React.Children.count(children)) return null
  return (
    <section>
      <h2>{title}</h2>
      <div className="tech-content">{children}</div>
    </section>
  )
}

function Row({ title, detail, aside, url }) {
  if (!title && !detail && !aside) return null
  return (
    <div className="tech-row">
      <div>
        {title && <strong><Link url={url}>{title}</Link></strong>}
        {title && detail && <span className="tech-separator"> · </span>}
        {detail}
      </div>
      {aside && <div className="tech-aside">{aside}</div>}
    </div>
  )
}

function Highlights({ items = [] }) {
  return items.filter(Boolean).map((text, i) => (
    <p key={i} className="tech-bullet"><span aria-hidden="true">•</span>{text}</p>
  ))
}

function dates(entry) {
  return [entry.startDate, entry.current ? 'Present' : entry.endDate].filter(Boolean).join(' – ')
}

function skillRows(skills) {
  const groups = { Technical: [], Databases: [], 'Web & tools': [], 'Core skills': skills.soft }
  const database = /^(?:mysql|postgres(?:ql)?|sqlite|mongodb|redis|mariadb|sql server|oracle(?: db)?|dynamodb|cassandra|firestore)$/i
  for (const [label, values] of [['Technical', skills.technical], ['Web & tools', skills.tools]]) {
    for (const value of values) groups[database.test(value.trim()) ? 'Databases' : label].push(value)
  }
  return Object.entries(groups).filter(([, values]) => values.length)
}

export default function TechnicalTemplate({ data, template }) {
  const { personal, education, experience, projects, skills, achievements, certifications, meta } = data
  const educationSection = (
    <Section title="Education">
      {education.map(entry => (
        <article key={entry.id}>
          <Row title={entry.institution} detail={entry.university} aside={dates(entry)} />
          <Row detail={[entry.degree, entry.field].filter(Boolean).join(', ')}
            aside={entry.gpa && <strong>{/^\d/.test(entry.gpa) && 'GPA '}{entry.gpa}</strong>} />
        </article>
      ))}
    </Section>
  )
  const skillsSection = (
    <Section title="Technical skills">
      {skillRows(skills).map(([name, values]) => (
        <div className="tech-skill" key={name}><strong>{name}</strong><span>{values.join(', ')}</span></div>
      ))}
    </Section>
  )
  const experienceSection = (
    <Section title="Experience">
      {experience.map(entry => (
        <article key={entry.id}>
          <Row title={entry.role} detail={entry.company} aside={dates(entry)} />
          <Highlights items={entry.bullets} />
        </article>
      ))}
    </Section>
  )
  const projectsSection = (
    <Section title="Projects">
      {projects.map(entry => (
        <article key={entry.id}>
          <Row title={entry.name} detail={entry.techStack && <small>{entry.techStack}</small>}
            aside={entry.link && <Link url={entry.link}>{isGithubUrl(entry.link) ? 'GitHub' : 'Live demo'}</Link>} />
          <Highlights items={entry.bullets} />
        </article>
      ))}
    </Section>
  )
  const student = template === 'meridian'
  return (
    <div className={'tpl-technical tech-' + template}>
      <Header person={personal} />
      {student && educationSection}
      {student && skillsSection}
      {experienceSection}
      {projectsSection}
      {!student && skillsSection}
      {!student && educationSection}
      <Section title={meta?.achievementHeading || 'Achievements'}>
        {achievements.map(entry => (
          <article key={entry.id}>
            <Row title={entry.title} url={entry.link} aside={entry.date} />
            <Highlights items={[entry.description]} />
          </article>
        ))}
      </Section>
      <Section title="Certifications">
        {certifications.map(entry => (
          <article key={entry.id}>
            <Row title={entry.name} url={entry.link} detail={entry.issuer} aside={entry.date} />
          </article>
        ))}
      </Section>
    </div>
  )
}

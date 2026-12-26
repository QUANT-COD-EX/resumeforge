import { Document, Paragraph, TextRun, ExternalHyperlink, HeadingLevel } from 'docx'

export function createResumeDocument({ meta, personal, experience, education, projects, skills, achievements = [], certifications = [] }) {
  const children = []
  const join = (...parts) => parts.filter(Boolean).join('  ·  ')
  const dates = item => [item.startDate, item.endDate].filter(Boolean).join(' – ')
  function line(text, heading) {
    if (text) children.push(new Paragraph({ text, heading, spacing: { after: 80 } }))
  }
  function link(value) {
    if (!value) return
    const url = /^https?:\/\//i.test(value) ? value : 'https://' + value
    children.push(new Paragraph({ children: [new ExternalHyperlink({
      link: url, children: [new TextRun({ text: value, style: 'Hyperlink' })]
    })] }))
  }
  function group(title, entries, describe) {
    if (!entries.length) return
    line(title, HeadingLevel.HEADING_1)
    for (const entry of entries) {
      line(describe(entry), HeadingLevel.HEADING_2)
      line(entry.description)
      link(entry.link)
      for (const text of entry.bullets || []) {
        if (text) children.push(new Paragraph({ text, bullet: { level: 0 } }))
      }
    }
  }
  line(personal.fullName, HeadingLevel.TITLE)
  line(personal.title, HeadingLevel.SUBTITLE)
  line(join(personal.email, personal.phone, personal.location))
  for (const value of [personal.linkedin, personal.github, personal.portfolio]) link(value)
  line(personal.summary)
  group('Experience', experience, e => join(e.role, e.company, dates(e)))
  group('Projects', projects, p => join(p.name, p.techStack))
  group(meta?.achievementHeading || 'Achievements', achievements, a => join(a.title, a.date))
  group('Certifications', certifications, c => join(c.name, c.issuer, c.date))
  group('Education', education, e => join(e.degree, e.institution, e.university, dates(e), e.gpa))
  const keywords = Object.values(skills).flat().filter(Boolean)
  if (keywords.length) {
    line('Skills', HeadingLevel.HEADING_1)
    line(keywords.join(', '))
  }
  return new Document({ sections: [{ children }] })
}

// Optional sections and the choice of layout never count against a draft.
const filled = value => Boolean(value?.trim())

export function useCompletion({ personal, education, experience, skills, projects, achievements, certifications }) {
  const sections = [
    filled(personal.fullName) && (filled(personal.email) || filled(personal.phone)),
    education.some(item => filled(item.institution)),
    experience.some(item => filled(item.company)),
    Object.values(skills).some(group => group.some(filled)),
    projects.some(item => filled(item.name)),
    achievements.some(item => filled(item.title)),
    certifications.some(item => filled(item.name))
  ]
  const completed = sections.slice(0, 5).filter(Boolean).length
  return { sections, completed, percent: completed * 20 }
}

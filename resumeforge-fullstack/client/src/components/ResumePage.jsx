import React from 'react';
import TechnicalTemplate from '../resume-templates/TechnicalTemplate.jsx';
import ModernTemplate from '../resume-templates/ModernTemplate.jsx';
import ClassicTemplate from '../resume-templates/ClassicTemplate.jsx';
import MinimalTemplate from '../resume-templates/MinimalTemplate.jsx';
import CreativeTemplate from '../resume-templates/CreativeTemplate.jsx';


export const exampleResume = {
  personal: {
    fullName: 'Nora Ellis', title: 'Product designer', location: 'Portland, OR',
    email: 'nora@example.com', portfolio: 'https://example.com',
    summary: 'I design tools for public transit teams. My work spans rider research, accessible wayfinding and the software dispatchers use to keep buses on schedule.'
  },
  experience: [
    { id: 1, role: 'Senior product designer', company: 'Northline Transit', startDate: '2022', endDate: 'Present',
      bullets: ['Redesigned the dispatch board with 18 operators, cutting the time to reassign a route by 30%.', 'Created accessible map controls and tested them with riders who use screen readers.'] },
    { id: 2, role: 'Interaction designer', company: 'Fieldwork Studio', startDate: '2019', endDate: '2022',
      bullets: ['Prototyped a fare calculator for six regional bus services.', 'Worked with engineers to document 42 shared interface components.'] }
  ],
  skills: { technical: ['Prototyping', 'User research', 'Accessibility'], tools: ['Figma', 'HTML', 'CSS'], soft: ['Facilitation'] },
  education: [{ id: 1, institution: 'Portland State University', degree: 'BFA, Graphic Design', startDate: '2015', endDate: '2019' }],
  projects: [{ id: 1, name: 'Night routes', techStack: 'Wayfinding study', bullets: ['Mapped late-night transfers and tested new signs at 12 stops.'] }],
  achievements: [], certifications: []
}

export const templates = [
  { id: 'meridian', name: 'Meridian', description: 'Teal rules, split header and education first', Layout: TechnicalTemplate },
  { id: 'folio', name: 'Folio', description: 'Centered serif heading and double rules', Layout: TechnicalTemplate },
  { id: 'margin', name: 'Margin', description: 'Blue section labels in a narrow column', Layout: TechnicalTemplate },
  { id: 'outline', name: 'Outline', description: 'Compact monochrome with dates on the left', Layout: TechnicalTemplate },
  { id: 'modern', name: 'Modern', description: 'Two columns with a dark sidebar', Layout: ModernTemplate },
  { id: 'classic', name: 'Classic', description: 'One column with serif headings', Layout: ClassicTemplate },
  { id: 'minimal', name: 'Minimal', description: 'Section names in the left margin', Layout: MinimalTemplate },
  { id: 'creative', name: 'Creative', description: 'Blue masthead and grouped skills', Layout: CreativeTemplate }
]

export function isTechnicalTemplate(id) {
  return templates.some(item => item.id === id && item.Layout === TechnicalTemplate)
}

export default function ResumePage({ template, data }) {
  const Layout = templates.find(item => item.id === template)?.Layout || ModernTemplate
  return <Layout data={data} template={template} />
}

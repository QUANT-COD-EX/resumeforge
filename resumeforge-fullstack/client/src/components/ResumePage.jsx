import React from 'react';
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

const layouts = { modern: ModernTemplate, classic: ClassicTemplate, minimal: MinimalTemplate, creative: CreativeTemplate }

export default function ResumePage({ template, data }) {
  const Layout = layouts[template] || ModernTemplate
  return <Layout data={data} />
}

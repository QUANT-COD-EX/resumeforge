import React from 'react'
import { Check } from 'lucide-react'
import ResumePage, { exampleResume } from './ResumePage.jsx'

const templates = [
  ['modern', 'Modern', 'Two columns with a dark sidebar'],
  ['classic', 'Classic', 'One column with serif headings'],
  ['minimal', 'Minimal', 'Section names in the left margin'],
  ['creative', 'Creative', 'Blue masthead and grouped skills']
]

export default function TemplatePicker({ selectedTemplate, onSelect }) {
  return (
    <div className="template-picker-grid">
      {templates.map(([id, name, description]) => (
        <button key={id} type="button" className="template-card"
          aria-pressed={selectedTemplate === id} onClick={() => onSelect(id)}>
          <div className="template-thumbnail" aria-hidden="true" inert="">
            <div className="mini-page"><ResumePage template={id} data={exampleResume} /></div>
          </div>
          <span className="template-card-title-row">{name}{selectedTemplate === id && <Check />}</span>
          <span className="template-desc">{description}</span>
        </button>
      ))}
    </div>
  )
}

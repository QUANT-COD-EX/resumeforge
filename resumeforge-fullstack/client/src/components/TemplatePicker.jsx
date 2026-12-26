import React from 'react'
import { Check } from 'lucide-react'
import ResumePage, { exampleResume, templates } from './ResumePage.jsx'

export default function TemplatePicker({ selectedTemplate, onSelect }) {
  return (
    <div className="template-picker-grid">
      {templates.map(({ id, name, description }) => (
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

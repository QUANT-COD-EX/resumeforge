import React, { useState } from 'react';
import { PenLine, Trash2 } from 'lucide-react';

export default function BulletEditor({ bullets, onChange, roleContext }) {
  const [loadingIndex, setLoadingIndex] = useState(null);

  const handleBulletChange = (index, value) => {
    const updated = [...bullets];
    updated[index] = value;
    onChange(updated);
  };

  const addBullet = () => onChange([...bullets, '']);

  const removeBullet = (index) => {
    const updated = bullets.filter((_, idx) => idx !== index);
    onChange(updated.length ? updated : ['']);
  };

  const rewriteBulletWithAI = async (index) => {
    const currentText = bullets[index];
    if (!currentText.trim()) return;

    setLoadingIndex(index);
    try {
      const response = await fetch('/api/improve-line', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bulletText: currentText, roleContext })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.improvedBullet) {
          handleBulletChange(index, data.improvedBullet);
        }
      } else {
        throw new Error('Fallback');
      }
    } catch {
      alert('Rewrite unavailable. Your original text is unchanged.');
    } finally {
      setLoadingIndex(null);
    }
  };

  return (
    <div className="bullet-editor">
      <label className="field-label">Highlights</label>
      {bullets.map((bullet, idx) => (
        <div key={idx} className="bullet-row">
          <textarea aria-label={`Highlight ${idx + 1}`}
            rows={2}
            className="form-input bullet-textarea"
            value={bullet}
            placeholder="Describe your contribution and its impact"
            onChange={(e) => handleBulletChange(idx, e.target.value)}
          />
          <div className="bullet-actions">
            <button
              type="button"
              className="btn-ai-rewrite"
              onClick={() => rewriteBulletWithAI(idx)}
              disabled={loadingIndex === idx || !bullet.trim()}
            >
              <PenLine size={14} className={loadingIndex === idx ? 'spin' : ''} />
              <span>{loadingIndex === idx ? 'Rewriting…' : 'Rewrite with AI'}</span>
            </button>
            <button
              type="button"
              className="btn-icon-danger"
              onClick={() => removeBullet(idx)}
              title="Delete bullet"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="btn-secondary btn-sm" onClick={addBullet}>
        Add highlight
      </button>
    </div>
  );
}

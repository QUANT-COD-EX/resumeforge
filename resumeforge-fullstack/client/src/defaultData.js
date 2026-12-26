export const EMPTY_SECTION_DEFAULTS = {
  personal: {
    fullName: '',
    title: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    portfolio: '',
    summary: ''
  },
  education: [],
  experience: [],
  skills: {
    technical: [],
    tools: [],
    soft: []
  },
  projects: [],
  achievements: [],
  certifications: []
};

export const INITIAL_RESUME_STATE = {
  meta: {
    template: 'modern',
    lastUpdated: new Date().toISOString()
  },
  ...EMPTY_SECTION_DEFAULTS
};

export function normalizeResume(data, defaults = INITIAL_RESUME_STATE) {
  const resume = {
    ...defaults,
    meta: { ...defaults.meta, ...data?.meta },
    personal: { ...defaults.personal, ...data?.personal },
    skills: { ...defaults.skills }
  };
  for (const key of ['technical', 'tools', 'soft']) {
    if (Array.isArray(data?.skills?.[key])) {
      resume.skills[key] = data.skills[key].filter(value => typeof value === 'string');
    }
  }
  for (const key of ['education', 'experience', 'projects', 'achievements', 'certifications']) {
    const items = Array.isArray(data?.[key]) ? data[key] : defaults[key];
    resume[key] = items.filter(item => item && typeof item === 'object').map((item, index) => ({
      ...item,
      id: item.id || key + '-' + index,
      ...(['projects', 'experience'].includes(key) && {
        bullets: Array.isArray(item.bullets) ? item.bullets.filter(text => typeof text === 'string') : []
      })
    }));
  }
  return resume;
}

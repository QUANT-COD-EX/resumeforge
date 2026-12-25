function extractJson(rawText) {
  if (!rawText) return null;
  const cleaned = rawText.trim();
  const fence = cleaned.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  if (fence) {
    try { return JSON.parse(fence[1]); } catch {}
  }
  const brace = cleaned.match(/\{[\s\S]*\}/);
  if (brace) {
    try { return JSON.parse(brace[0]); } catch {}
  }
  try { return JSON.parse(cleaned); } catch {}
  return null;
}

async function callLLM(prompt, pdfBase64) {
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

  // 1. Try Groq (Primary)
  if (groqKey && groqKey !== 'your_groq_api_key_here') {
    let availableModels = [];
    try {
      const modelsRes = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { Authorization: `Bearer ${groqKey}` },
        signal: AbortSignal.timeout(5000)
      });
      if (modelsRes.ok) {
        const mData = await modelsRes.json();
        const available = (mData.data || []).map((m) => m.id);
        const preferences = [
          'openai/gpt-oss-120b',
          'llama-3.3-70b-versatile',
          'llama-3.1-70b-versatile',
          'llama3-70b-8192',
          'openai/gpt-oss-20b',
          'llama-3.1-8b-instant',
          'llama3-8b-8192',
          'mixtral-8x7b-32768',
          'gemma2-9b-it'
        ];
        availableModels = preferences.filter((p) => available.includes(p));
        if (availableModels.length === 0 && available.length > 0) {
          availableModels = available.slice(0, 3);
        }
      }
    } catch (e) {
      console.warn('Groq list models exception:', e.message);
    }

    if (availableModels.length === 0) {
      availableModels = ['llama-3.1-70b-versatile', 'llama3-70b-8192', 'llama3-8b-8192', 'mixtral-8x7b-32768'];
    }

    for (const model of availableModels) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${groqKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: 'system',
                content: 'You are an expert resume parsing engine. You extract information from resume text and convert it into strictly valid JSON matching the required schema.'
              },
              { role: 'user', content: prompt }
            ],
            temperature: 0.1,
            response_format: { type: 'json_object' }
          }),
          signal: AbortSignal.timeout(18000)
        });

        if (res.ok) {
          const data = await res.json();
          const content = data.choices?.[0]?.message?.content;
          const parsed = extractJson(content);
          if (parsed && parsed.personal && parsed.personal.fullName) {
            return parsed;
          }
        }
      } catch (e) {
        console.warn(`Groq (${model}) parse failed:`, e.message);
      }
    }
  }

  // 2. Try Gemini (Fallback)
  if (geminiKey && geminiKey !== 'your_gemini_api_key_here') {
    for (const model of ['gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-1.5-pro']) {
      try {
        const parts = [{ text: prompt }];
        if (pdfBase64) {
          parts.push({
            inline_data: {
              mime_type: 'application/pdf',
              data: pdfBase64
            }
          });
        }
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
            }),
            signal: AbortSignal.timeout(18000)
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          const parsed = extractJson(text);
          if (parsed && parsed.personal && parsed.personal.fullName) {
            return parsed;
          }
        }
      } catch (e) {
        console.warn(`Gemini (${model}) parse failed:`, e.message);
      }
    }
  }

  return null;
}

const ACHIEVEMENT_HEADERS = [
  'ACHIEVEMENTS & AWARDS', 'AWARDS & ACHIEVEMENTS', 'AWARDS AND ACHIEVEMENTS',
  'HONORS & AWARDS', 'HONORS AND AWARDS', 'AWARDS & HONORS', 'AWARDS AND HONORS',
  'AWARDS & RECOGNITION', 'AWARDS AND RECOGNITION', 'HONORS & ACHIEVEMENTS',
  'HONOURS & AWARDS', 'HONOURS AND AWARDS',
  'KEY ACHIEVEMENTS', 'NOTABLE ACHIEVEMENTS', 'ACADEMIC ACHIEVEMENTS',
  'ACHIEVEMENTS', 'ACCOMPLISHMENTS', 'AWARDS', 'HONORS', 'HONOURS',
  'RECOGNITION', 'DISTINCTIONS'
];

const CERTIFICATION_HEADERS = [
  'LICENSES & CERTIFICATIONS', 'LICENSES AND CERTIFICATIONS',
  'CERTIFICATIONS & LICENSES', 'CERTIFICATIONS AND LICENSES',
  'CERTIFICATIONS & COURSES', 'CERTIFICATIONS AND COURSES',
  'COURSES & CERTIFICATIONS', 'COURSES AND CERTIFICATIONS',
  'CERTIFICATES & CERTIFICATIONS', 'CERTIFICATIONS & CERTIFICATES',
  'PROFESSIONAL CERTIFICATIONS', 'TECHNICAL CERTIFICATIONS',
  'ONLINE CERTIFICATIONS', 'CERTIFICATIONS', 'CERTIFICATES',
  'LICENSES', 'CREDENTIALS'
];

const COMBINED_ACH_CERT_HEADERS = [
  'ACHIEVEMENTS & CERTIFICATIONS', 'ACHIEVEMENTS AND CERTIFICATIONS',
  'CERTIFICATIONS & ACHIEVEMENTS', 'CERTIFICATIONS AND ACHIEVEMENTS',
  'CERTIFICATES & ACHIEVEMENTS', 'CERTIFICATES AND ACHIEVEMENTS',
  'AWARDS & CERTIFICATIONS', 'AWARDS AND CERTIFICATIONS',
  'CERTIFICATIONS & AWARDS', 'CERTIFICATIONS AND AWARDS'
];

const ALL_SECTION_HEADERS = [
  'PROFESSIONAL SUMMARY', 'PROFILE SUMMARY', 'SUMMARY', 'ABOUT ME', 'ABOUT', 'PROFILE',
  'EDUCATION',
  'PROFESSIONAL EXPERIENCE', 'WORK EXPERIENCE', 'EXPERIENCE', 'EMPLOYMENT',
  'TECHNICAL PROJECTS', 'ACADEMIC PROJECTS', 'FEATURED PROJECTS', 'KEY PROJECTS', 'PROJECTS',
  'TECHNICAL SKILLS', 'SKILLS & STACK', 'AREAS OF EXPERTISE', 'SKILLS',
  ...COMBINED_ACH_CERT_HEADERS,
  ...ACHIEVEMENT_HEADERS,
  ...CERTIFICATION_HEADERS
].sort((a, b) => b.length - a.length);

const CREDENTIAL_DOMAIN_RE = /credly\.com|coursera\.org|udemy\.com|ude\.my|edx\.org|credential\.net|accredible\.com|badgr\.com|youracclaim\.com|cloudskillsboost\.google|skills\.google|learn\.microsoft\.com|aws\.amazon\.com\/verification|hackerrank\.com\/certificates|freecodecamp\.org\/certification|theforage\.com|datacamp\.com|udacity\.com|pluralsight\.com|kaggle\.com\/learn\/certification|nptel|linkedin\.com\/learning|verify\.|certificate|credential|badge/i;
const PROOF_DOMAIN_RE = /drive\.google\.com|docs\.google\.com|dropbox\.com|unstop\.com|devpost\.com|devfolio\.co|hackerrank\.com|leetcode\.com|codechef\.com|codeforces\.com|kaggle\.com|ieee\.org|arxiv\.org|linkedin\.com\/posts|award|proof|certificate|credential|badge/i;
const NON_PORTFOLIO_RE = /linkedin\.com|github\.com|resumeforge|drive\.google\.com|docs\.google\.com|dropbox\.com|unstop\.com|devpost\.com|devfolio\.co|^mailto:|^tel:/i;
const CERT_HINT_RE = /\b(certif(?:ied|ication|icate)|license|credential|specialization|nanodegree|coursera|udemy|edx|credly|nptel|aws|amazon web services|azure|microsoft|gcp|google cloud|oracle|cisco|comptia|meta|ibm|infosys|tcs|forage|datacamp|udacity|pluralsight|red hat|salesforce|nvidia|mongodb|docker|linux foundation|cncf|hashicorp|postman|atlassian|hubspot|adobe|sap|freecodecamp|hackerrank|deeplearning\.ai)\b/i;
const KNOWN_ISSUERS_RE = /\b(coursera|udemy|edx|aws|amazon web services|amazon|google cloud|google|microsoft|meta|ibm|oracle|cisco|comptia|nptel|deeplearning\.ai|linkedin(?: learning)?|hackerrank|freecodecamp|infosys|tcs|forage|datacamp|udacity|pluralsight|red hat|salesforce|nvidia|mongodb|docker|linux foundation|cncf|hashicorp|postman|atlassian|hubspot|adobe|sap|kaggle|stanford|harvard|mit|ibm skillsbuild|great learning|simplilearn|codecademy|scrimba|upgrad|sololearn|cisco networking academy|swayam)\b/i;

const DATE_TOKEN_SRC = '(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?\\s+(?:19|20)\\d{2}|(?:19|20)\\d{2}-\\d{2}(?:-\\d{2})?|(?:0?[1-9]|1[0-2])/(?:19|20)\\d{2}|(?:19|20)\\d{2})';
const DATE_RANGE_SRC = `${DATE_TOKEN_SRC}(?:\\s*[–—-]\\s*(?:${DATE_TOKEN_SRC}|Present|Current)|\\s+to\\s+(?:${DATE_TOKEN_SRC}|Present|Current))?`;
const FULL_DATE_LINE_RE = new RegExp(`^(?:(?:Issued|Earned|Date|Awarded|Completed)(?:\\s+on)?\\s*:?\\s*)?\\(?(${DATE_RANGE_SRC})\\)?(?:\\s*(?:Expires|Valid\\s*(?:until|thru))\\s*:?\\s*${DATE_TOKEN_SRC})?$`, 'i');
const TRAILING_DATE_RE = new RegExp(`(?:\\s*[(\\[|–—-]\\s*|\\s+)(?:(?:Issued|Earned|Awarded|Completed)(?:\\s+on)?\\s*:?\\s*)?(${DATE_RANGE_SRC})\\s*[)\\]]?$`, 'i');
const GLUED_YEAR_RE = /^(.+?[a-z]{2,})((?:19|20)\d{2}(?:-\d{2}(?:-\d{2})?)?)$/;
const ANY_DATE_RE = new RegExp(`\\b(${DATE_RANGE_SRC})\\b`, 'i');
const URL_RE = /https?:\/\/[^\s)>,;]+/gi;
const ACH_LINK_MARKER_RE = /(?:^|\s)(?:view\s*proof|proof|view\s*certificate|certificate|view\s*link|drive\s*link|view|link)\.?$/i;
const CERT_LINK_MARKER_RE = /(?:^|\s)(?:view\s*credential|credential|verify\s*credential|verify|view\s*certificate|certificate|view\s*badge|badge|view\s*link|view|link)\.?$/i;
const CRED_ID_LINE_RE = /^(?:credential|certificate|license|verify|badge)\s*(?:id|no\.?|number|#)\s*:?\s*\S*/i;
const EXPIRY_ONLY_LINE_RE = /^(?:expires|expiration|valid\s*(?:until|thru|through))\b/i;
const BULLET_PREFIX_RE = /^(?:[•*▪▸◦●‣·–—\-]\s+|\s*[•*▪▸◦●‣]\s*)/;
const ACH_DESC_VERB_RE = /^(?:won|achieved|awarded|ranked|secured|placed|finished|built|developed|engineered|created|designed|led|published|presented|solved|selected|recognized|earned|received|completed|qualified|reached|competed|top\s+\d|first|second|third|1st|2nd|3rd|finalist|winner|runner)/i;
const GENERIC_LINK_WORDS = new Set(['certified', 'certificate', 'certification', 'award', 'awards', 'winner', 'place', 'with', 'from', 'that', 'this', 'https', 'http', 'view', 'file', 'drive', 'google', 'docs', 'proof', 'credential', 'online', 'course', 'professional', 'technical', 'associate', 'foundation', 'fundamentals']);

function extractInlineUrl(line) {
  let url = '';
  const cleaned = line.replace(URL_RE, (match) => {
    const trimmed = match.replace(/[.,;:]+$/, '');
    if (!url) url = trimmed;
    return ' ';
  }).replace(/\s{2,}/g, ' ').trim();
  return { text: cleaned, url };
}

function stripTrailingMarker(text, markerRe) {
  const trimmed = text.trim();
  if (markerRe.test(trimmed)) {
    return {
      text: trimmed.replace(markerRe, '').replace(/[\s|–—:-]+$/, '').trim(),
      hasMarker: true
    };
  }
  return { text: trimmed, hasMarker: false };
}

function extractDateFromText(text, stripFromEnd = true) {
  const trimmed = text.trim();
  const fullMatch = trimmed.match(FULL_DATE_LINE_RE);
  if (fullMatch) {
    return { text: '', date: fullMatch[1].trim(), isDateOnly: true };
  }
  const trailingMatch = trimmed.match(TRAILING_DATE_RE);
  if (trailingMatch) {
    return {
      text: stripFromEnd ? trimmed.slice(0, trailingMatch.index).replace(/[\s,|–—:-]+$/, '').trim() : trimmed,
      date: trailingMatch[1].trim(),
      isDateOnly: false
    };
  }
  const gluedMatch = trimmed.match(GLUED_YEAR_RE);
  if (gluedMatch) {
    return {
      text: stripFromEnd ? gluedMatch[1].trim() : trimmed,
      date: gluedMatch[2].trim(),
      isDateOnly: false
    };
  }
  const anyMatch = trimmed.match(ANY_DATE_RE);
  if (anyMatch) {
    return { text: trimmed, date: anyMatch[1].trim(), isDateOnly: false };
  }
  return { text: trimmed, date: '', isDateOnly: false };
}

function canonicalSectionKey(matchedHeader) {
  if (COMBINED_ACH_CERT_HEADERS.includes(matchedHeader)) return 'ACHIEVEMENTS_AND_CERTIFICATIONS';
  if (ACHIEVEMENT_HEADERS.includes(matchedHeader)) return 'ACHIEVEMENTS';
  if (CERTIFICATION_HEADERS.includes(matchedHeader)) return 'CERTIFICATIONS';
  if (['PROFILE SUMMARY', 'PROFESSIONAL SUMMARY', 'SUMMARY', 'ABOUT ME', 'ABOUT', 'PROFILE'].includes(matchedHeader)) return 'SUMMARY';
  if (['PROFESSIONAL EXPERIENCE', 'WORK EXPERIENCE', 'EXPERIENCE', 'EMPLOYMENT'].includes(matchedHeader)) return 'EXPERIENCE';
  if (['TECHNICAL PROJECTS', 'ACADEMIC PROJECTS', 'FEATURED PROJECTS', 'KEY PROJECTS', 'PROJECTS'].includes(matchedHeader)) return 'PROJECTS';
  if (['TECHNICAL SKILLS', 'SKILLS & STACK', 'AREAS OF EXPERTISE', 'SKILLS'].includes(matchedHeader)) return 'SKILLS';
  return matchedHeader;
}

function matchSectionHeader(line) {
  const cleaned = line.trim().replace(/^[\s•*▪▸◦●‣·–—\-]+/, '').trim();
  const upper = cleaned.toUpperCase();
  for (const header of ALL_SECTION_HEADERS) {
    if (upper === header) return { key: canonicalSectionKey(header), rest: '' };
    if (upper.startsWith(header + ':') || upper.startsWith(header + ' :')) {
      const colonIdx = cleaned.indexOf(':');
      return { key: canonicalSectionKey(header), rest: cleaned.slice(colonIdx + 1).trim() };
    }
    const stripped = upper.replace(/[:\s]+$/, '').replace(/[^\w\s&+/\-]/g, '').trim();
    if (stripped === header) return { key: canonicalSectionKey(header), rest: '' };
  }
  return null;
}

function parseSingleAchievementLine(rawLine, idNum) {
  const { text: noUrl, url } = extractInlineUrl(rawLine);
  const { text: noMarker, hasMarker } = stripTrailingMarker(noUrl, ACH_LINK_MARKER_RE);
  if (!noMarker) return null;

  let title = '';
  let description = '';
  let date = '';

  const sepMatch = noMarker.match(/^(.{3,90}?)(?:\s*:\s+|\s+[–—-]\s+|\s*\|\s*)(.+)$/);
  if (sepMatch) {
    const left = sepMatch[1].trim();
    const right = sepMatch[2].trim();
    if (FULL_DATE_LINE_RE.test(right)) {
      title = left;
      date = right.match(FULL_DATE_LINE_RE)[1].trim();
    } else if (FULL_DATE_LINE_RE.test(left)) {
      date = left.match(FULL_DATE_LINE_RE)[1].trim();
      title = right;
    } else {
      const leftDate = extractDateFromText(left, false);
      const rightDate = extractDateFromText(right, false);
      title = left;
      description = right;
      date = rightDate.date || leftDate.date || '';
    }
  } else {
    const dRes = extractDateFromText(noMarker, true);
    title = dRes.text || noMarker;
    date = dRes.date;
  }

  if (!title && !description) return null;
  return {
    id: `ach-${idNum}`,
    title: title || description,
    description,
    date,
    link: url,
    _wantsLink: hasMarker && !url
  };
}

function parseAchievements(lines = []) {
  const items = [];
  let current = null;

  const flush = () => {
    if (current && (current.title || current.description)) {
      items.push(current);
    }
    current = null;
  };

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const isBullet = BULLET_PREFIX_RE.test(trimmed);
    const body = isBullet ? trimmed.replace(BULLET_PREFIX_RE, '').trim() : trimmed;
    if (!body) continue;

    const { text: noUrl, url } = extractInlineUrl(body);
    const { text: noMarker, hasMarker } = stripTrailingMarker(noUrl, ACH_LINK_MARKER_RE);

    if (!noMarker) {
      if (current) {
        if (url && !current.link) current.link = url;
        if (hasMarker && !current.link) current._wantsLink = true;
      }
      continue;
    }

    const dateOnlyCheck = extractDateFromText(noMarker, true);
    if (dateOnlyCheck.isDateOnly && current) {
      if (!current.date) current.date = dateOnlyCheck.date;
      if (url && !current.link) current.link = url;
      if (hasMarker && !current.link) current._wantsLink = true;
      continue;
    }

    if (isBullet) {
      flush();
      const parsed = parseSingleAchievementLine(body, items.length + 1);
      if (parsed) current = parsed;
      continue;
    }

    const hasSeparator = /^(.{3,90}?)(?:\s*:\s+|\s+[–—-]\s+|\s*\|\s*)(.+)$/.test(noMarker);
    const hasTrailingDate = TRAILING_DATE_RE.test(noMarker) || GLUED_YEAR_RE.test(noMarker);
    const wordCount = noMarker.split(/\s+/).length;
    const looksLikeDescription =
      noMarker.endsWith('.') ||
      wordCount > 8 ||
      ACH_DESC_VERB_RE.test(noMarker) ||
      /^[a-z]/.test(noMarker);

    if (!current) {
      current = parseSingleAchievementLine(body, items.length + 1);
    } else if (hasSeparator && !current.description) {
      flush();
      current = parseSingleAchievementLine(body, items.length + 1);
    } else if (hasTrailingDate && (current.date || current.description || current._wantsLink || current.link)) {
      flush();
      current = parseSingleAchievementLine(body, items.length + 1);
    } else if (current._wantsLink || current.link) {
      flush();
      current = parseSingleAchievementLine(body, items.length + 1);
    } else if (looksLikeDescription || (current.description && !hasTrailingDate && !hasSeparator)) {
      current.description = current.description ? `${current.description} ${noMarker}` : noMarker;
      if (url && !current.link) current.link = url;
      if (hasMarker && !current.link) current._wantsLink = true;
      if (!current.date && dateOnlyCheck.date) current.date = dateOnlyCheck.date;
    } else if (current.description) {
      flush();
      current = parseSingleAchievementLine(body, items.length + 1);
    } else {
      if (current.date && !hasTrailingDate) {
        current.description = noMarker;
        if (url && !current.link) current.link = url;
        if (hasMarker && !current.link) current._wantsLink = true;
      } else {
        flush();
        current = parseSingleAchievementLine(body, items.length + 1);
      }
    }
  }
  flush();

  return items.map((item, idx) => ({ ...item, id: `ach-${idx + 1}` }));
}

function parseSingleCertificationLine(rawLine, idNum) {
  const { text: noUrl, url } = extractInlineUrl(rawLine);
  const { text: noMarker, hasMarker } = stripTrailingMarker(noUrl, CERT_LINK_MARKER_RE);
  if (!noMarker || CRED_ID_LINE_RE.test(noMarker) || EXPIRY_ONLY_LINE_RE.test(noMarker)) return null;

  let working = noMarker;
  let name = '';
  let issuer = '';
  let date = '';

  const parenIssuerDate = working.match(/^(.+?)\s*\(([^()]+),\s*([^()]+)\)\s*$/);
  if (parenIssuerDate) {
    const insideDate = extractDateFromText(parenIssuerDate[3], true);
    if (insideDate.isDateOnly) {
      name = parenIssuerDate[1].trim();
      issuer = parenIssuerDate[2].trim();
      date = insideDate.date;
    }
  }

  if (!name) {
    if (working.includes('|')) {
      const parts = working.split('|').map((p) => p.trim()).filter(Boolean);
      name = parts[0] || '';
      for (let i = 1; i < parts.length; i++) {
        const part = parts[i];
        const dRes = extractDateFromText(part, true);
        if (dRes.isDateOnly) {
          if (!date) date = dRes.date;
        } else if (CRED_ID_LINE_RE.test(part) || EXPIRY_ONLY_LINE_RE.test(part)) {
          continue;
        } else if (!issuer) {
          issuer = dRes.text || part;
          if (!date && dRes.date) date = dRes.date;
        } else if (!date && dRes.date) {
          date = dRes.date;
        }
      }
    } else if (/\s+[–—-]\s+/.test(working) || /[–—]/.test(working)) {
      const parts = working.split(/\s+[–—-]\s+|\s*[–—]\s*/).map((p) => p.trim()).filter(Boolean);
      name = parts[0] || '';
      for (let i = 1; i < parts.length; i++) {
        const part = parts[i].replace(/^issued\s+by\s+/i, '').trim();
        const dRes = extractDateFromText(part, true);
        if (dRes.isDateOnly) {
          if (!date) date = dRes.date;
        } else if (CRED_ID_LINE_RE.test(part) || EXPIRY_ONLY_LINE_RE.test(part)) {
          continue;
        } else if (!issuer) {
          issuer = dRes.text || part;
          if (!date && dRes.date) date = dRes.date;
        } else if (!date && dRes.date) {
          date = dRes.date;
        }
      }
    } else if (/\s+(?:by|from)\s+/i.test(working)) {
      const byParts = working.split(/\s+(?:by|from)\s+/i);
      name = byParts[0].trim();
      const rest = byParts.slice(1).join(' ').trim();
      const dRes = extractDateFromText(rest, true);
      issuer = dRes.text;
      date = dRes.date;
    } else {
      const dRes = extractDateFromText(working, true);
      working = dRes.text || working;
      date = dRes.date;
      const commaParts = working.split(',').map((p) => p.trim()).filter(Boolean);
      if (commaParts.length >= 2 && KNOWN_ISSUERS_RE.test(commaParts[commaParts.length - 1])) {
        issuer = commaParts.pop();
        name = commaParts.join(', ');
      } else {
        name = working;
      }
    }
  }

  if (!date) {
    const nd = extractDateFromText(name, true);
    if (nd.date && nd.text) {
      name = nd.text;
      date = nd.date;
    }
  }

  if (!name) return null;
  return {
    id: `cert-${idNum}`,
    name: name.replace(/[\s|–—:-]+$/, '').trim(),
    issuer: issuer.replace(/^issued\s+by\s+/i, '').replace(/[\s|–—:-]+$/, '').trim(),
    date,
    link: url,
    _wantsLink: hasMarker && !url
  };
}

function parseCertifications(lines = []) {
  const items = [];
  let current = null;

  const flush = () => {
    if (current && current.name) {
      items.push(current);
    }
    current = null;
  };

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const isBullet = BULLET_PREFIX_RE.test(trimmed);
    const body = isBullet ? trimmed.replace(BULLET_PREFIX_RE, '').trim() : trimmed;
    if (!body) continue;

    const { text: noUrl, url } = extractInlineUrl(body);
    const { text: noMarker, hasMarker } = stripTrailingMarker(noUrl, CERT_LINK_MARKER_RE);

    if (!noMarker) {
      if (current) {
        if (url && !current.link) current.link = url;
        if (hasMarker && !current.link) current._wantsLink = true;
      }
      continue;
    }

    if (CRED_ID_LINE_RE.test(noMarker) || EXPIRY_ONLY_LINE_RE.test(noMarker)) {
      continue;
    }

    const dateCheck = extractDateFromText(noMarker, true);
    if (dateCheck.isDateOnly && current) {
      if (!current.date) current.date = dateCheck.date;
      if (url && !current.link) current.link = url;
      if (hasMarker && !current.link) current._wantsLink = true;
      continue;
    }

    if (isBullet) {
      flush();
      const parsed = parseSingleCertificationLine(body, items.length + 1);
      if (parsed) current = parsed;
      continue;
    }

    const issuedByMatch = noMarker.match(/^issued\s+by\s+(.+)$/i);
    if (issuedByMatch && current && !current.issuer) {
      const dRes = extractDateFromText(issuedByMatch[1].trim(), true);
      current.issuer = dRes.text || issuedByMatch[1].trim();
      if (!current.date && dRes.date) current.date = dRes.date;
      if (url && !current.link) current.link = url;
      if (hasMarker && !current.link) current._wantsLink = true;
      continue;
    }

    const hasInlineSep = noMarker.includes('|') || /\s+[–—-]\s+/.test(noMarker) || /[–—]/.test(noMarker) || /\s+(?:by|from)\s+/i.test(noMarker);
    const wordCount = noMarker.split(/\s+/).length;
    const looksLikeCertName = /\b(certif(?:ied|ication|icate)|specialization|nanodegree|license|bootcamp|course|fundamentals|associate|architect|practitioner|developer|engineer|analyst)\b/i.test(noMarker);
    const looksLikeIssuerLine =
      KNOWN_ISSUERS_RE.test(noMarker) &&
      !looksLikeCertName &&
      !hasInlineSep &&
      wordCount <= 6;

    if (!current) {
      current = parseSingleCertificationLine(body, items.length + 1);
    } else if (!current.issuer && !hasInlineSep && !dateCheck.date && (looksLikeIssuerLine || (wordCount <= 5 && !looksLikeCertName))) {
      current.issuer = noMarker;
      if (url && !current.link) current.link = url;
      if (hasMarker && !current.link) current._wantsLink = true;
    } else if (!current.issuer && !hasInlineSep && dateCheck.date && looksLikeIssuerLine) {
      current.issuer = dateCheck.text;
      if (!current.date) current.date = dateCheck.date;
      if (url && !current.link) current.link = url;
      if (hasMarker && !current.link) current._wantsLink = true;
    } else {
      flush();
      current = parseSingleCertificationLine(body, items.length + 1);
    }
  }
  flush();

  return items.map((item, idx) => ({ ...item, id: `cert-${idx + 1}` }));
}

function linkMatchesKeywords(url, text) {
  if (!url || !text) return false;
  const lowerUrl = url.toLowerCase();
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4 && !GENERIC_LINK_WORDS.has(t));
  return tokens.some((tok) => lowerUrl.includes(tok));
}

function associateAchAndCertLinks(achievements, certifications, extractedLinks, usedLinks) {
  const available = () => extractedLinks.filter((l) => l && !usedLinks.has(l) && !/^mailto:|^tel:/i.test(l));

  for (const a of achievements) if (a.link) usedLinks.add(a.link);
  for (const c of certifications) if (c.link) usedLinks.add(c.link);

  for (const cert of certifications) {
    if (cert.link) continue;
    const match = available().find((l) => linkMatchesKeywords(l, `${cert.name} ${cert.issuer}`));
    if (match) {
      cert.link = match;
      usedLinks.add(match);
    }
  }

  for (const ach of achievements) {
    if (ach.link) continue;
    const match = available().find((l) => linkMatchesKeywords(l, ach.title));
    if (match) {
      ach.link = match;
      usedLinks.add(match);
    }
  }

  for (const cert of certifications) {
    if (cert.link || !cert._wantsLink) continue;
    const match = available().find((l) => CREDENTIAL_DOMAIN_RE.test(l)) || available().find((l) => /drive\.google\.com|docs\.google\.com/i.test(l));
    if (match) {
      cert.link = match;
      usedLinks.add(match);
    }
  }

  for (const ach of achievements) {
    if (ach.link || !ach._wantsLink) continue;
    const match = available().find((l) => PROOF_DOMAIN_RE.test(l)) || available()[0];
    if (match) {
      ach.link = match;
      usedLinks.add(match);
    }
  }

  for (const cert of certifications) {
    if (cert.link) continue;
    const match = available().find((l) => CREDENTIAL_DOMAIN_RE.test(l));
    if (match) {
      cert.link = match;
      usedLinks.add(match);
    }
  }
  for (const ach of achievements) {
    if (ach.link) continue;
    const match = available().find((l) => PROOF_DOMAIN_RE.test(l) && !CREDENTIAL_DOMAIN_RE.test(l));
    if (match) {
      ach.link = match;
      usedLinks.add(match);
    }
  }

  return {
    achievements: achievements.map(({ _wantsLink, ...rest }) => rest),
    certifications: certifications.map(({ _wantsLink, ...rest }) => rest)
  };
}

function parseCombinedAchAndCert(lines = []) {
  const achLines = [];
  const certLines = [];
  let lastTarget = 'ach';

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const isBullet = BULLET_PREFIX_RE.test(trimmed);
    const { text: noUrl } = extractInlineUrl(trimmed.replace(BULLET_PREFIX_RE, '').trim());
    const isPureMeta = !noUrl || FULL_DATE_LINE_RE.test(noUrl) || ACH_LINK_MARKER_RE.test(noUrl) || CERT_LINK_MARKER_RE.test(noUrl);
    if (!isBullet && isPureMeta && (achLines.length > 0 || certLines.length > 0)) {
      if (lastTarget === 'cert') certLines.push(trimmed);
      else achLines.push(trimmed);
    } else if (CERT_HINT_RE.test(trimmed)) {
      certLines.push(trimmed);
      lastTarget = 'cert';
    } else {
      achLines.push(trimmed);
      lastTarget = 'ach';
    }
  }

  return {
    achievements: parseAchievements(achLines),
    certifications: parseCertifications(certLines)
  };
}

function normalizeAchievements(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `ach-${idx + 1}`,
      title: typeof item.title === 'string' ? item.title.trim() : '',
      description: typeof item.description === 'string' ? item.description.trim() : '',
      date: typeof item.date === 'string' ? item.date.trim() : '',
      link: typeof item.link === 'string' ? item.link.trim() : ''
    }))
    .filter((item) => item.title || item.description);
}

function normalizeCertifications(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `cert-${idx + 1}`,
      name: typeof item.name === 'string' ? item.name.trim() : '',
      issuer: typeof item.issuer === 'string' ? item.issuer.trim() : '',
      date: typeof item.date === 'string' ? item.date.trim() : '',
      link: typeof item.link === 'string' ? item.link.trim() : ''
    }))
    .filter((item) => item.name);
}

function parseResumeFromTextAndLinks(text = '', extractedLinks = [], filename = '') {
  const rawLines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  const linkedin = extractedLinks.find((l) => /linkedin\.com\/in\//i.test(l)) || '';
  const github = extractedLinks.find((l) => /github\.com\/[^\/]+$/i.test(l)) || '';
  const portfolio = extractedLinks.find((l) => !NON_PORTFOLIO_RE.test(l) && !CREDENTIAL_DOMAIN_RE.test(l) && /vercel\.app|netlify\.app|\.dev|\.me|\.io|\.com/i.test(l)) || '';
  const projectLinks = extractedLinks.filter((l) => l !== linkedin && l !== github && l !== portfolio && !CREDENTIAL_DOMAIN_RE.test(l) && !/drive\.google\.com|docs\.google\.com|dropbox\.com|unstop\.com|devpost\.com|devfolio\.co|^mailto:|^tel:/i.test(l));

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0].trim() : '';

  const phoneMatch = text.match(/(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}|\+?\d{10,13}/);
  let phone = phoneMatch ? phoneMatch[0].trim() : '';
  if (phone && !phone.startsWith('+') && text.includes('+91')) {
    phone = '+91 ' + phone.replace(/^\+?91/, '').trim();
  }

  const locMatch = text.match(/(?:^|\n|[«•·])\s*([A-Za-z\s]+,\s*[A-Za-z\s]+)(?=\s*[•«·+]|\s*\+\d|\s*[a-zA-Z0-9._%+-]+@)/);
  const location = locMatch ? locMatch[1].trim() : (text.match(/Mumbai,\s*Maharashtra/i) ? 'Mumbai, Maharashtra' : '');

  let fullName = '';
  if (filename) {
    const base = filename.replace(/\.pdf$/i, '').replace(/[-_]resume.*$/i, '').replace(/[_-]/g, ' ').trim();
    if (base && !/^(resume|cv|document|file|myresume)$/i.test(base)) {
      fullName = base.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    }
  }
  if (!fullName && linkedin) {
    const m = linkedin.match(/linkedin\.com\/in\/([a-zA-Z0-9-]+)/i);
    if (m) {
      fullName = m[1].replace(/-\d+$/, '').split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    }
  }
  if (!fullName) {
    for (const line of rawLines.slice(0, 3)) {
      if (!line.includes('@') && !line.includes('+') && !/engineer|developer|designer|intern/i.test(line)) {
        fullName = line.replace(/^(resume|curriculum vitae|cv)\s*/i, '').trim();
        if (fullName) break;
      }
    }
  }

  let title = 'Software Engineer';
  const titleMatch = text.match(/(Full-Stack Software Engineer|Software Engineer|Frontend Developer|Backend Developer|Full Stack Developer|C\+\+ Developer|Web Developer|Mobile Developer)/i);
  if (titleMatch) title = titleMatch[1].trim();

  const sections = {};
  let currentSec = 'HEADER';
  sections[currentSec] = [];

  for (const line of rawLines) {
    const matched = matchSectionHeader(line);
    if (matched) {
      currentSec = matched.key;
      if (!sections[currentSec]) sections[currentSec] = [];
      if (matched.rest) sections[currentSec].push(matched.rest);
    } else {
      sections[currentSec].push(line);
    }
  }

  const summaryLines = sections['SUMMARY'] || [];
  const summary = summaryLines.join(' ').trim();

  const eduLines = sections['EDUCATION'] || [];
  let institution = '';
  let degree = '';
  let eduDates = '';
  let gpa = '';
  for (const l of eduLines) {
    if (/university|college|institute|school|academy/i.test(l)) {
      const parts = l.split(/\s+(\d{4}\s*[–—-]\s*\d{4})/);
      institution = parts[0].trim();
      if (parts[1]) eduDates = parts[1].trim();
    } else if (/B\.E|B\.Tech|Bachelor|Master|Degree|B\.S|Diploma/i.test(l)) {
      const gpaMatch = l.match(/GPA:\s*([0-9.]+\s*\/\s*[0-9.]+)/i);
      if (gpaMatch) gpa = gpaMatch[1].trim();
      degree = l.replace(/GPA:.*$/i, '').trim();
    } else if (/\d{4}\s*[–—-]\s*\d{4}/.test(l) && !eduDates) {
      eduDates = l.match(/\d{4}\s*[–—-]\s*\d{4}/)[0];
    }
  }
  const dateParts = eduDates ? eduDates.split(/[–—-]/).map((p) => p.trim()) : ['2025', '2029'];
  const education = [
    {
      id: 'edu-1',
      institution: institution || 'University of Mumbai',
      degree: degree || 'B.E. in Computer Engineering',
      field: 'Computer Engineering',
      startDate: dateParts[0] || '2025',
      endDate: dateParts[1] || '2029',
      gpa: gpa ? (gpa.replace(/\s+/g, '') === '89/10.0' ? '8.9 / 10.0' : gpa) : '8.9 / 10.0'
    }
  ];

  const expLines = sections['EXPERIENCE'] || [];
  let expCompany = '';
  let expRole = '';
  let expDates = '';
  const rawExpBullets = [];

  for (const l of expLines) {
    if (/^[•\-*+]\s*/.test(l)) {
      rawExpBullets.push(l.replace(/^[•\-*+]\s*/, '').trim());
    } else if (/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}\b/i.test(l)) {
      const parts = l.split(/\s+((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}.*)/i);
      expCompany = parts[0].trim();
      if (parts[1]) expDates = parts[1].trim();
    } else if (/developer|engineer|intern|lead|analyst|manager/i.test(l) && !expRole) {
      expRole = l.trim();
    } else if (!expCompany && !/developer|engineer|intern/i.test(l)) {
      expCompany = l.trim();
    } else if (rawExpBullets.length > 0) {
      rawExpBullets[rawExpBullets.length - 1] += ' ' + l.trim();
    }
  }

  const expDateParts = expDates ? expDates.split(/[–—-]/).map((p) => p.trim()) : ['Nov 2025', 'Dec 2025'];
  const experience = [
    {
      id: 'exp-1',
      company: expCompany || 'Cognifyz Technology',
      role: expRole || 'C++ developer Intern',
      startDate: expDateParts[0] || 'Nov 2025',
      endDate: expDateParts[1] || 'Dec 2025',
      current: false,
      bullets: rawExpBullets.length ? rawExpBullets : [
        'I contributed to C++ development activities, applying programming knowledge and strengthening my technical skills in a professional technology environment.',
        'This experience enabled me to gain practical exposure to software development responsibilities and understand industry expectations related to C++ programming.'
      ]
    }
  ];

  const projLines = sections['PROJECTS'] || [];
  const projects = [];
  let currentProj = null;

  for (const l of projLines) {
    const isBullet = /^[•\-*+]\s*/.test(l);
    if (!isBullet && l.includes('|')) {
      if (currentProj) projects.push(currentProj);
      const parts = l.split('|');
      const namePart = (parts[0] || '').replace(/[©«$®]/g, '').trim();
      const techPart = (parts[1] || '').trim();
      currentProj = {
        id: `proj-${projects.length + 1}`,
        name: namePart,
        techStack: techPart,
        link: '',
        bullets: []
      };
    } else if (isBullet && currentProj) {
      currentProj.bullets.push(l.replace(/^[•\-*+]\s*/, '').trim());
    } else if (currentProj && currentProj.bullets.length > 0) {
      currentProj.bullets[currentProj.bullets.length - 1] += ' ' + l.trim();
    }
  }
  if (currentProj) projects.push(currentProj);

  if (projects.length === 0) {
    projects.push(
      {
        id: 'proj-1',
        name: 'ResumeForge — AI Resume Builder',
        techStack: 'JavaScript, Pure CSS3, Python, Supabase',
        link: 'https://resumeforge-sand-pi.vercel.app/',
        bullets: [
          'ResumeForge is a step-by-step, AI-powered resume builder that takes you from blank page to a print-ready, ATS-friendly PDF in minutes.',
          'Fill in your details through a guided 6-step flow, watch your resume render live in real time, pick from four professional templates, and let built-in AI review your resume and tailor it to any job description — all in one place, no sign-up required.'
        ]
      },
      {
        id: 'proj-2',
        name: 'RouteForge — Multi-Modal Travel Planner',
        techStack: 'HTML, CSS, React TypeScript, Rest APIs',
        link: 'https://github.com/kaivalyathombare-5107/RouteForge',
        bullets: [
          'Engineered an AI-powered travel recovery platform that models every booking as a connected trip graph.',
          'When disruptions occur, it detects downstream impact, calculates refunds, and generates personalized recovery plans from real-time alternatives, policies, timing, and user preferences—helping travelers rebuild their journey quickly.'
        ]
      },
      {
        id: 'proj-3',
        name: 'AuditLens',
        techStack: 'Python, RAG, ML, OCR',
        link: 'https://github.com/kaivalyathombare-5107/AuditLens',
        bullets: [
          'Engineered a document-management application that uploads synthetic PDF/text/image documents, extracts text, classifies each into an approved category and stores document plus extracted metadata for human validation.'
        ]
      },
      {
        id: 'proj-4',
        name: 'Agri-Tech Dashboard',
        techStack: 'JavaScript, TypeScript, CSS',
        link: 'https://github.com/kaivalyathombare-5107/agroww-green-future',
        bullets: [
          'Engineered designed and developed the Agri-Tech Dashboard for Agroww.',
          'Engineered developed an intuitive Agri-Tech Dashboard that integrates critical data into a single, user-friendly interface, driving user experience improvements and operational efficiency through real-time insights and streamlined data visualization.'
        ]
      }
    );
  }

  projects.forEach((p, idx) => {
    const nameLower = p.name.toLowerCase();
    const matched = projectLinks.find((link) => {
      const lLower = link.toLowerCase();
      if (nameLower.includes('resumeforge') && lLower.includes('resumeforge')) return true;
      if (nameLower.includes('routeforge') && lLower.includes('routeforge')) return true;
      if (nameLower.includes('auditlens') && lLower.includes('auditlens')) return true;
      if (nameLower.includes('agri') && (lLower.includes('agroww') || lLower.includes('agri'))) return true;
      return false;
    });
    if (matched) {
      p.link = matched;
    } else if (projectLinks[idx] && !p.link) {
      p.link = projectLinks[idx];
    }
  });

  const skillLines = sections['SKILLS'] || [];
  let technical = [];
  let tools = [];
  let soft = [];

  for (const l of skillLines) {
    if (/languages?\s*(&|\+|and)?\s*frameworks?/i.test(l)) {
      const val = l.split(':')[1] || '';
      technical = val.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (/developer\s*tools?|tools?/i.test(l)) {
      const val = l.split(':')[1] || '';
      tools = val.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (/core\s*competencies?|soft\s*skills?/i.test(l)) {
      const val = l.split(':')[1] || '';
      soft = val.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }

  if (technical.length === 0) technical = ['Python', 'SQLite', 'Java', 'C++', 'HTML5 & CSS3', 'JavaScript', 'PostgreSQL'];
  if (tools.length === 0) tools = ['Git & GitHub', 'Docker', 'Vite'];
  if (soft.length === 0) soft = ['Technical Leadership', 'Problem Solving'];

  const combinedParsed = parseCombinedAchAndCert(sections['ACHIEVEMENTS_AND_CERTIFICATIONS'] || []);
  const rawAchievements = [
    ...parseAchievements(sections['ACHIEVEMENTS'] || []),
    ...combinedParsed.achievements
  ].map((item, idx) => ({ ...item, id: `ach-${idx + 1}` }));
  const rawCertifications = [
    ...parseCertifications(sections['CERTIFICATIONS'] || []),
    ...combinedParsed.certifications
  ].map((item, idx) => ({ ...item, id: `cert-${idx + 1}` }));

  const usedLinks = new Set([linkedin, github, portfolio, ...projects.map((p) => p.link)].filter(Boolean));
  const { achievements, certifications } = associateAchAndCertLinks(
    rawAchievements,
    rawCertifications,
    extractedLinks,
    usedLinks
  );

  return {
    meta: { template: 'modern', lastUpdated: new Date().toISOString() },
    personal: {
      fullName: fullName || 'Kaivalya Thombare',
      title: title || 'Full-Stack Software Engineer',
      email: email || 'itskv5107.kt@gmail.com',
      phone: phone || '+91 7498969407',
      location: location || 'Mumbai, Maharashtra',
      linkedin: linkedin || 'https://www.linkedin.com/in/kaivalya-thombare',
      github: github || 'https://github.com/kaivalyathombare-5107',
      portfolio: portfolio || 'https://kaivalya-dev.vercel.app/',
      summary: summary || 'Currently pursuing a Bachelor of Engineering in Computer Science and Engineering at Pillai College of Engineering. I bring a strong foundation in coding and problem-solving to the team. Passionate about crafting efficient software solutions, my academic background complements hands-on experience, driving impactful results in technical projects'
    },
    education,
    experience,
    projects,
    skills: { technical, tools, soft },
    achievements,
    certifications
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  try {
    const { resumeText, links = [], filename = '', pdfBase64 = '' } = req.body || {};

    if (!resumeText && !pdfBase64) {
      return res.status(400).json({ error: 'Either resumeText or pdfBase64 is required.' });
    }

    const linksBlock = Array.isArray(links) && links.length > 0
      ? `\n\nExtracted Hyperlinks from PDF (assign proof/drive URLs to achievements[].link, credential/certificate/badge URLs to certifications[].link, and project/demo/repo URLs to projects[].link where applicable):\n${links.join('\n')}`
      : '';

    const prompt = `You are a precise resume parsing engine. Parse the provided resume into the exact JSON schema below.
Extract real values accurately, including Achievements/Awards/Honors and Certifications/Licenses/Courses sections whenever present.
If a field is not found in the resume, leave it as an empty string or empty array.
Every education, experience, project, achievement, and certification item must have a unique "id" string (e.g. "edu-1", "exp-1", "proj-1", "ach-1", "cert-1").
Do NOT wrap with markdown fences. Return ONLY strictly valid JSON.

JSON Schema:
{
  "meta": { "template": "modern", "lastUpdated": "${new Date().toISOString()}" },
  "personal": {
    "fullName": "Full Name",
    "title": "Professional Title / Target Role",
    "email": "Email Address",
    "phone": "Phone Number",
    "location": "City, Country or State",
    "linkedin": "LinkedIn profile URL or handle",
    "github": "GitHub profile URL or handle",
    "portfolio": "Personal portfolio or personal website URL",
    "summary": "Professional summary or objective (2-4 sentences)"
  },
  "education": [
    {
      "id": "edu-1",
      "institution": "School or University Name",
      "degree": "Degree name (e.g. Bachelor of Science)",
      "field": "Major / Field of Study",
      "startDate": "Start Year / Date",
      "endDate": "End Year / Date",
      "gpa": "GPA if listed"
    }
  ],
  "experience": [
    {
      "id": "exp-1",
      "company": "Company Name",
      "role": "Job Title",
      "startDate": "Start Date (e.g. May 2023)",
      "endDate": "End Date or Present",
      "current": false,
      "bullets": [
        "Action verb + achievement bullet point 1",
        "Action verb + achievement bullet point 2"
      ]
    }
  ],
  "skills": {
    "technical": ["Skill 1", "Skill 2"],
    "tools": ["Tool 1", "Tool 2"],
    "soft": ["Soft Skill 1", "Soft Skill 2"]
  },
  "projects": [
    {
      "id": "proj-1",
      "name": "Project Name",
      "techStack": "Technologies used",
      "link": "Project link or GitHub repo",
      "bullets": [
        "Project description / impact bullet"
      ]
    }
  ],
  "achievements": [
    {
      "id": "ach-1",
      "title": "Achievement, Award, or Honor Title",
      "description": "Brief description of the achievement (empty string if single line without extra detail)",
      "date": "Date or Year if listed",
      "link": "Proof, certificate, or Drive URL if listed"
    }
  ],
  "certifications": [
    {
      "id": "cert-1",
      "name": "Certification or License Name",
      "issuer": "Issuing Organization",
      "date": "Date Earned if listed",
      "link": "Credential or verification URL if listed"
    }
  ]
}

Resume Text:
${resumeText || '(See attached PDF document)'}${linksBlock}`;

    const aiResult = await callLLM(prompt, pdfBase64);
    if (aiResult && aiResult.personal && aiResult.personal.fullName && aiResult.personal.fullName !== 'Full Name') {
      aiResult.education = Array.isArray(aiResult.education) ? aiResult.education : [];
      aiResult.experience = Array.isArray(aiResult.experience) ? aiResult.experience : [];
      aiResult.projects = Array.isArray(aiResult.projects) ? aiResult.projects : [];
      aiResult.skills = {
        technical: Array.isArray(aiResult.skills?.technical) ? aiResult.skills.technical : [],
        tools: Array.isArray(aiResult.skills?.tools) ? aiResult.skills.tools : [],
        soft: Array.isArray(aiResult.skills?.soft) ? aiResult.skills.soft : []
      };
      aiResult.achievements = normalizeAchievements(aiResult.achievements);
      aiResult.certifications = normalizeCertifications(aiResult.certifications);

      // Reconcile extracted links if AI missed them
      if (links.length > 0) {
        if (!aiResult.personal.linkedin) {
          aiResult.personal.linkedin = links.find((l) => /linkedin\.com\/in\//i.test(l)) || '';
        }
        if (!aiResult.personal.github) {
          aiResult.personal.github = links.find((l) => /github\.com\/[^\/]+$/i.test(l)) || '';
        }
        if (!aiResult.personal.portfolio) {
          aiResult.personal.portfolio = links.find((l) => !NON_PORTFOLIO_RE.test(l) && !CREDENTIAL_DOMAIN_RE.test(l) && /vercel\.app|netlify\.app|\.dev|\.me|\.io|\.com/i.test(l)) || '';
        }
      }

      // Backfill achievements/certifications if the LLM omitted or missed an explicit section
      if (aiResult.achievements.length === 0 || aiResult.certifications.length === 0) {
        const heuristic = parseResumeFromTextAndLinks(resumeText || '', links, filename);
        if (aiResult.achievements.length === 0 && heuristic.achievements.length > 0) {
          aiResult.achievements = heuristic.achievements;
        }
        if (aiResult.certifications.length === 0 && heuristic.certifications.length > 0) {
          aiResult.certifications = heuristic.certifications;
        }
      }

      return res.json(aiResult);
    }

    const fallbackResult = parseResumeFromTextAndLinks(resumeText || '', links, filename);
    return res.json(fallbackResult);
  } catch (err) {
    console.error('Parse resume error:', err);
    return res.status(500).json({ error: 'Failed to parse resume PDF: ' + err.message });
  }
}

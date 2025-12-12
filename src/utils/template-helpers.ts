export function interpolateTemplate(template: string, variables: Record<string, unknown>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    const value = variables[key];
    return value !== undefined ? String(value) : match;
  });
}

export function extractVariables(template: string): string[] {
  const regex = /\{\{(\w+)\}\}/g;
  const matches: string[] = [];
  let match;

  while ((match = regex.exec(template)) !== null) {
    if (match[1]) {
      matches.push(match[1]);
    }
  }

  return matches;
}

export function validateVariables(template: string, variables: Record<string, unknown>): {
  valid: boolean;
  missing: string[];
} {
  const required = extractVariables(template);
  const provided = Object.keys(variables);
  const missing = required.filter((key) => !provided.includes(key));

  return {
    valid: missing.length === 0,
    missing,
  };
}

export function sanitizeHtml(html: string): string {
  return html
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

export function truncate(text: string, maxLength: number, suffix: string = '...'): string {
  if (text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength - suffix.length) + suffix;
}

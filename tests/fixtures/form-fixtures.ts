export const SAMPLE_MEMORIES = [
  {
    id: 'mem_full_name',
    canonicalKey: 'full_name',
    value: 'Vitthal Kendre',
    originalQuestion: 'Full Name',
    aliases: ['What is your full name?', 'Applicant Name', 'Candidate Name'],
    entity: 'identity',
    intent: 'identity',
    qualifiers: [] as string[],
    questionType: 'short_text' as const,
    confidence: 1,
    userApproved: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    usageCount: 12,
  },
  {
    id: 'mem_current_address',
    canonicalKey: 'current_address',
    value: 'Pune, Maharashtra',
    originalQuestion: 'Current Address',
    aliases: ['What is your current residential address?'],
    entity: 'address',
    qualifiers: ['current', 'residential'],
    questionType: 'short_text' as const,
    confidence: 1,
    userApproved: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    usageCount: 5,
  },
  {
    id: 'mem_permanent_address',
    canonicalKey: 'permanent_address',
    value: 'Mumbai, Maharashtra',
    originalQuestion: 'Permanent Address',
    aliases: ['What is your permanent address?'],
    entity: 'address',
    qualifiers: ['permanent'],
    questionType: 'short_text' as const,
    confidence: 1,
    userApproved: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    usageCount: 3,
  },
  {
    id: 'mem_email',
    canonicalKey: 'email',
    value: 'vitthal@example.com',
    originalQuestion: 'Email',
    aliases: ['Email Address', 'What is your email?'],
    entity: 'email',
    questionType: 'short_text' as const,
    confidence: 1,
    userApproved: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    usageCount: 10,
  },
  {
    id: 'mem_personal_email',
    canonicalKey: 'personal_email',
    value: 'personal@example.com',
    originalQuestion: 'Personal Email',
    aliases: [],
    entity: 'email',
    qualifiers: ['personal'],
    questionType: 'short_text' as const,
    confidence: 1,
    userApproved: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    usageCount: 2,
  },
  {
    id: 'mem_work_email',
    canonicalKey: 'work_email',
    value: 'work@company.com',
    originalQuestion: 'Work Email',
    aliases: [],
    entity: 'email',
    qualifiers: ['work'],
    questionType: 'short_text' as const,
    confidence: 1,
    userApproved: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    usageCount: 2,
  },
  {
    id: 'mem_gender',
    canonicalKey: 'gender',
    value: 'Male',
    originalQuestion: 'Gender',
    aliases: [],
    questionType: 'multiple_choice' as const,
    options: ['Male', 'Female', 'Other'],
    confidence: 1,
    userApproved: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    usageCount: 1,
  },
  {
    id: 'mem_skills',
    canonicalKey: 'skills',
    value: ['JavaScript', 'TypeScript'],
    originalQuestion: 'Skills',
    aliases: [],
    questionType: 'checkbox' as const,
    options: ['JavaScript', 'TypeScript', 'Python'],
    confidence: 1,
    userApproved: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    usageCount: 1,
  },
];

export const FORM_FIXTURE_QUESTIONS = [
  'Full Name',
  'What is your full name?',
  'Please enter your full name',
  'Name',
  'Current Address',
  'Permanent Address',
  'Current Company',
  'Previous Company',
  'Email',
  'Personal Email',
  'Work Email',
  'Phone Number',
  'Gender',
  'Skills',
  'Date of Birth',
  'Tell us about yourself',
  'What is your favorite color?',
  'College Name',
];

export function createFormFixtureHtml(questions: string[]): string {
  const items = questions
    .map(
      (q) => `
    <div role="listitem">
      <div role="heading">${q}</div>
      <input type="text" />
    </div>`,
    )
    .join('\n');

  return `<!DOCTYPE html><html><body><form>${items}</form></body></html>`;
}

export function createMultipleChoiceFixture(question: string, options: string[]): string {
  const opts = options
    .map((o) => `<div role="radio" aria-label="${o}">${o}</div>`)
    .join('');
  return `<!DOCTYPE html><html><body><form>
    <div role="listitem">
      <div role="heading">${question}</div>
      <div role="radiogroup">${opts}</div>
    </div>
  </form></body></html>`;
}

export function createCheckboxFixture(question: string, options: string[]): string {
  const opts = options
    .map((o) => `<div role="checkbox" aria-label="${o}">${o}</div>`)
    .join('');
  return `<!DOCTYPE html><html><body><form>
    <div role="listitem">
      <div role="heading">${question}</div>
      <div role="group">${opts}</div>
    </div>
  </form></body></html>`;
}

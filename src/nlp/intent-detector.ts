const INTENT_MAP: Record<string, string[]> = {
  identity: ['name', 'gender', 'birth', 'dob', 'age'],
  contact: ['email', 'phone', 'mobile', 'contact'],
  location: ['address', 'city', 'state', 'country', 'pincode', 'zip', 'reside'],
  education: ['college', 'university', 'degree', 'branch', 'graduation', 'qualification'],
  employment: ['company', 'employer', 'job', 'title', 'designation', 'experience', 'salary'],
  social: ['github', 'linkedin', 'portfolio', 'website'],
};

export function detectIntent(tokens: string[], entity?: string): string | undefined {
  if (entity) {
    for (const [intent, intentTokens] of Object.entries(INTENT_MAP)) {
      if (intentTokens.some((t) => tokens.includes(t))) return intent;
    }
  }

  for (const [intent, intentTokens] of Object.entries(INTENT_MAP)) {
    if (tokens.some((t) => intentTokens.includes(t))) return intent;
  }

  return undefined;
}

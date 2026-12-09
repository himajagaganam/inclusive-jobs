// A future opt-in translator can accept this request shape. Keep source content intact.
export function describeJobTranslation(job, targetLanguage) {
  const sourceLanguage = job.content_language || 'en';
  return {
    status: sourceLanguage === targetLanguage ? 'original' : 'unavailable',
    sourceLanguage,
    targetLanguage,
    fields: { title: job.title, description: job.description, qualifications: job.qualifications, responsibilities: job.responsibilities },
  };
}

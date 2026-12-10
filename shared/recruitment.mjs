export const applicationStatuses = {
  submitted: 'Submitted', under_review: 'Under review', shortlisted: 'Shortlisted',
  interview_scheduled: 'Interview scheduled', selected: 'Selected', offered: 'Offer received',
  rejected: 'Rejected', withdrawn: 'Withdrawn', offer_accepted: 'Offer accepted', offer_declined: 'Offer declined',
};

export const providerTransitions = {
  submitted: ['under_review', 'rejected'],
  under_review: ['shortlisted', 'rejected'],
  shortlisted: ['selected', 'rejected'],
  interview_scheduled: ['selected', 'rejected'],
  selected: ['offered', 'rejected'],
};

export const accommodationTypes = {
  entrance: 'Wheelchair-accessible entrance', restroom: 'Accessible restrooms', written: 'Written communication',
  sign_language: 'Sign language interpretation', accessible_documents: 'Screen reader-compatible documents',
  extra_time: 'Additional interview time', flexible_hours: 'Flexible working hours', remote_interview: 'Remote interview',
  seated_work: 'Seated work arrangements', assistive_technology: 'Assistive technology support', other: 'Other accommodation',
};

export const accommodationStatuses = {
  requested: 'Requested', acknowledged: 'Acknowledged', accepted: 'Accepted',
  alternative_proposed: 'Alternative proposed', declined: 'Declined', withdrawn: 'Withdrawn',
  in_review: 'Acknowledged', approved: 'Accepted', fulfilled: 'Accepted',
};

export const recruitmentEvents = {
  application_submitted: 'Your application was submitted.',
  application_received: 'A new application was received.',
  application_updated: 'Your application status changed.',
  application_withdrawn: 'A candidate withdrew an application.',
  application_selected: 'You were selected for a job.',
  application_rejected: 'An application was rejected.',
  offer_received: 'You received a job offer.',
  offer_accepted: 'You accepted a job offer.',
  offer_responded: 'A candidate responded to an offer.',
  interview_updated: 'Interview details changed.',
  interview_reschedule: 'A candidate requested interview changes.',
  accommodation_requested: 'An accommodation request was shared.',
  accommodation_updated: 'There is a response to your accommodation request.',
  assistance_requested: 'A seeker requested NGO assistance.',
  assistance_suggested: 'An NGO suggested a job to you.',
};

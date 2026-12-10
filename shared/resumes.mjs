export const resumeTemplates = { classic:'Classic ATS-friendly', modern:'Modern Professional', skills:'Skills First' };
export const resumeSections = [
  ['personal','Personal information'], ['summary','Professional summary'], ['skills','Skills and interests'],
  ['experience','Work experience'], ['education','Education and training'],
  ['extra','Additional information'], ['preview','Template and preview'],
];

export const personalFields = {
  name:['Full name',120], email:['Email address',254], phone:['Phone (optional)',40],
  city:['City',100], state:['State or region',100], link:['Professional link (HTTPS)',300],
};

export const resumeSkills = {
  general:'Formal and informal skills',
  technical:'Technical skills', communication:'Communication skills', practical:'Practical skills',
  vocational:'Vocational skills', artistic:'Artistic skills', informal:'Informal skills', interests:'Work interests',
};

export const resumeExperience = {
  organization:['Organization or client',150], role:['Job role',120], duration:['Duration',100],
  responsibilities:['Responsibilities',1600], achievements:['Achievements',1000],
};

export const resumeEducation = {
  program:['Program or credential',150], provider:['Training provider',150],
  duration:['Duration',100], details:['Training details',1000],
};

export const resumeExtras = { languages:'Languages', projects:'Projects', achievements:'Achievements', portfolio:'Portfolio link (HTTPS)' };

export const emptyResume = (title, language) => ({
  title, language, template:'classic',
  content:{personal:{}, summary:'', skills:{}, experience:[], education:[], extra:{}},
});

export function draftFromProfile(profile, email) {
  return {
    personal:{ name:profile.full_name ?? '', email:email ?? '' },
    skills:{ general:(profile.skills ?? []).join(', '), vocational:(profile.vocational_skills ?? []).join(', '),
      artistic:(profile.artistic_talents ?? []).join(', '), interests:profile.interests ?? '' },
    experience:profile.experience ? [{ responsibilities:profile.experience }] : [],
  };
}

export const notificationCategories = {
  applications:'Application updates', interviews:'Interview updates', offers:'Offer updates', accommodations:'Accommodation responses',
};

const types = {
  application_submitted:['applications','Application submitted','దరఖాస్తు పంపబడింది','आवेदन जमा हुआ'],
  under_review:['applications','Application under review','దరఖాస్తు పరిశీలనలో ఉంది','आवेदन की समीक्षा हो रही है'],
  shortlisted:['applications','Application shortlisted','దరఖాస్తు షార్ట్‌లిస్ట్ అయింది','आवेदन शॉर्टलिस्ट हुआ'],
  application_selected:['applications','Application selected','దరఖాస్తు ఎంపికైంది','आवेदन चुना गया'],
  application_rejected:['applications','Application rejected','దరఖాస్తు తిరస్కరించబడింది','आवेदन अस्वीकार हुआ'],
  interview_scheduled:['interviews','Interview scheduled','ఇంటర్వ్యూ నిర్ణయించారు','साक्षात्कार तय हुआ'],
  interview_rescheduled:['interviews','Interview rescheduled','ఇంటర్వ్యూ సమయం మారింది','साक्षात्कार का समय बदला'],
  interview_cancelled:['interviews','Interview cancelled','ఇంటర్వ్యూ రద్దయింది','साक्षात्कार रद्द हुआ'],
  offer_received:['offers','Offer received','ఉద్యోగ ఆఫర్ వచ్చింది','नौकरी का प्रस्ताव मिला'],
  offer_accepted:['offers','Offer accepted','ఉద్యోగ ఆఫర్ అంగీకరించబడింది','प्रस्ताव स्वीकार हुआ'],
  accommodation_updated:['accommodations','An application update is available','దరఖాస్తు గురించి కొత్త సమాచారం ఉంది','आवेदन के बारे में नई जानकारी उपलब्ध है'],
};

export function notificationType(event, params) {
  const type=event==='application_updated' ? params.status : event==='interview_updated' ? params.change : event;
  return Object.hasOwn(types,type) ? {type,category:types[type][0]} : null;
}

const locales={'en-IN':[1,'en'], 'te-IN':[2,'te'], 'hi-IN':[3,'hi']};
export function notificationMessage(event, locale, applicationId) {
  if (!Object.hasOwn(types,event) || !Object.hasOwn(locales,locale) || !Number.isInteger(applicationId) || applicationId<1) {
    throw new Error('Invalid notification template data.');
  }
  const [index,language]=locales[locale];
  return { language, status:types[event][index], applicationId:String(applicationId) };
}

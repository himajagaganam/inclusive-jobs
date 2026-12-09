# Localization

The React application uses i18next and react-i18next. Static interface text lives in three modules under `frontend/src/i18n/`. Each row binds an English key to Telugu and Hindi translations. These are the first three selectable interface languages. The browser stores a language code and sets the document language and direction on every change.

Translation covers the public routes, account and dashboard controls, filters, known platform messages, and accessibility and speech controls. Browser-native validation and permission prompts follow the browser or operating system language. A missing interface translation explicitly identifies the fallback as English. Complete user testing and native-speaker review remain pending.

Dynamic employer content and skills remain in their source language. The job details view identifies the original text and marks its language for assistive technology. The service interface in `frontend/src/services/jobTranslation.js` returns the source and target language with an explicit availability state. A future opt-in translation adapter can supply a translated version without changing the original or requiring a paid service.

Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Urdu and Odia are planned. The language registry and document direction support future right-to-left work. Urdu is not selectable until translation and layout review are complete. Search understands localized category labels and preserves original employer job and skill text.

## Verified in Edge

The automated browser run switched and retained English, Telugu and Hindi, visited the public, authentication and dashboard routes, and checked visible fallback labeling. The current source listing language remained unchanged. Native-speaker and screen-reader review are still needed.

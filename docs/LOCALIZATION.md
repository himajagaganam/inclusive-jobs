# Localization

The interface supports English (`en-IN`), Telugu (`te-IN`) and Hindi (`hi-IN`). The locale registry controls the toolbar, assistant, persisted preference and document language. Legacy `en`, `te` and `hi` preferences still load. Browser-native prompts follow browser or operating system settings.

The public routes, authentication, accessibility settings and job-seeker, employer, NGO and administrator dashboards use the shared i18next dictionaries. They include job discovery, posting, application tracking, recruitment, interviews, notifications, accommodations and NGO consent. Automated checks compare resource keys, nonempty translations and interpolation parameters. Native-speaker review remains pending. Unmapped labels use a visible English fallback.

| Locale | Interface resources | Typed commands | Browser recognition | Spoken responses |
| --- | --- | --- | --- | --- |
| English (India), `en-IN` | Shared dictionaries | English dictionary and search patterns | Requests `en-IN` | Requires an English voice |
| Telugu (India), `te-IN` | Shared dictionaries | Telugu dictionary and search patterns | Requests `te-IN` | Requires a Telugu voice |
| Hindi (India), `hi-IN` | Shared dictionaries | Hindi dictionary and search patterns | Requests `hi-IN` | Requires a Hindi voice |

Recognition also requires browser-provider support and explicit microphone permission. Voice lookup prefers the exact locale, then a voice in the same language. Browser availability depends on the installed voices and recognition provider.

Employer titles, descriptions and skills remain in their source language. The details page identifies the listing language where available. The translation service exposes an availability state for a future adapter. No translation engine is configured.

To add a language later, extend the locale registry, supply interface resources and command mappings, and test formatting, direction, speech fallback and all affected workflows before exposing the language.

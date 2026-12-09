# Voice assistance

The homepage exposes optional voice search when the browser implements SpeechRecognition or webkitSpeechRecognition. A person starts or stops listening with a button. A recognized transcript appears in the editable search field and must be submitted separately. English, Telugu and Hindi map to their Indian locale codes. Recognition errors have written feedback. Typing stays available at all times.

Job details offer read-aloud when the browser reports a voice matching the job's source language. The controls start and stop synthesis, and the written description remains available. The browser and operating system determine recognition, microphone permissions, speech services and installed voices. Browser-managed recognition may send speech to the browser vendor. InclusiveJobs does not save audio or transcripts in browser storage or its database.

Future voice navigation, guided registration, application status and guided applications can build on these adapters. Account changes and applications must require explicit confirmation. Audio cannot be the only way to complete a task.

## Verification boundary

Headless Edge detected a speech recognition API and reported no installed speech voices. The transcript, start and stop interactions and written fallback were tested using simulated browser APIs. Physical microphone recognition and audible speech playback remain unverified.

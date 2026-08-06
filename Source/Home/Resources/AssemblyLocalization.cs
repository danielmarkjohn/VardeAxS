using System.Resources;

// The neutral (culture-less) message .resx files are authored in English — English is the
// development language and therefore the source of truth every translation is checked against.
// Declaring it lets ResourceManager skip probing for an English satellite assembly that will never
// exist, and resolves CA1824.
//
// It also gives the Norwegian side a safety net that costs nothing: a key present in
// <Module>Messages.resx but missing from <Module>Messages.nb-NO.resx resolves to the English value
// rather than throwing, so a half-translated build degrades to a readable sentence instead of an
// exception in front of a seven-year-old.
[assembly: NeutralResourcesLanguage("en")]

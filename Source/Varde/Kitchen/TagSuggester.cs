using System.Text;

namespace Varde.Kitchen;

/// <summary>
/// Tags the suggester believes a dish probably has, for a parent to confirm or ignore.
/// </summary>
/// <remarks>
/// A proposal and nothing more. It is never appended, never stored and never reaches a dish on its
/// own — see <see cref="TagSuggester"/> for why that boundary is structural rather than a
/// convention.
/// </remarks>
/// <param name="MainIngredients">The animal proteins the words point at.</param>
/// <param name="Diet">Whether the words suggest a confirmed meat-free dish.</param>
/// <param name="Effort">How much work the words suggest, where they suggest anything.</param>
/// <param name="Attention">Whether the words suggest something that makes itself.</param>
/// <param name="Occasions">The occasions the words point at.</param>
public record TagSuggestion(
    MainIngredient MainIngredients,
    DietStyle Diet,
    Effort Effort,
    Attention Attention,
    Occasion Occasions)
{
    /// <summary>Nothing recognised — the honest answer for an unfamiliar dish.</summary>
    public static readonly TagSuggestion Nothing = new(
        MainIngredient.None,
        DietStyle.NotStated,
        Effort.Unspecified,
        Attention.Unspecified,
        Occasion.None);
}

/// <summary>
/// Reads a dish's name and ingredient note and proposes tags for it.
/// </summary>
/// <remarks>
/// The owner asked to "label or automatically label". This is the automatic half, and it stops
/// deliberately short of applying anything: <b>a suggestion is proposed, never silently applied.</b>
/// The boundary is structural rather than a rule someone has to remember — there is no command here
/// and no event, nothing to replay and nothing that can write a tag. The only ways a tag reaches a
/// dish are <c>Register</c> and <c>Tag</c>, and both carry tags a parent submitted.
/// <para>
/// That matters more than it looks. A mis-tagged dish is not a cosmetic problem: tags are what
/// <see cref="Balance"/> reads, so a guess applied silently becomes a household being told something
/// about its diet on the strength of a keyword table.
/// </para>
/// <para>
/// The matching rule is one line and is the whole reason it works on Norwegian: <b>a keyword matches
/// a token exactly, or — when the keyword is at least four letters long — at either end of it.</b>
/// Norwegian compounds join at the edges, so <c>torsk</c> has to find <i>torskefilet</i> and
/// <c>suppe</c> has to find <i>fiskesuppe</i>, while the length floor keeps <c>sei</c> out of
/// <i>seig</i>. Matching anywhere inside a token instead would put <c>oste</c> inside
/// <i>leverpostei</i>.
/// </para>
/// <para>
/// Full recipe parsing is out of scope and stays out. The tables below are the entire intelligence
/// of the feature, they are readable end to end, and every entry in them is specified.
/// </para>
/// </remarks>
public static class TagSuggester
{
    /// <summary>
    /// The shortest a keyword may be before it is allowed to match the edge of a compound.
    /// </summary>
    /// <remarks>
    /// Three-letter keywords — <c>sei</c>, <c>lam</c>, <c>elg</c>, <c>ost</c> — match whole tokens
    /// only. Their compounds are spelled out separately where they matter, which is why
    /// <c>lamme</c> sits beside <c>lam</c>.
    /// </remarks>
    public const int MinimumLengthForEdgeMatch = 4;

    /// <summary>
    /// Every word that says what a dish is built on. White fish is the list worth being generous
    /// with, since it is the subject of the only weekly-target rule the balance engine has — kveite
    /// and steinbit are lean enough to count.
    /// </summary>
    static readonly (string Keyword, MainIngredient Ingredient)[] _proteins =
    [
        ("torsk", MainIngredient.WhiteFish),
        ("skrei", MainIngredient.WhiteFish),
        ("sei", MainIngredient.WhiteFish),
        ("hyse", MainIngredient.WhiteFish),
        ("lyr", MainIngredient.WhiteFish),
        ("brosme", MainIngredient.WhiteFish),
        ("kveite", MainIngredient.WhiteFish),
        ("steinbit", MainIngredient.WhiteFish),
        ("flyndre", MainIngredient.WhiteFish),
        ("rødspette", MainIngredient.WhiteFish),
        ("klippfisk", MainIngredient.WhiteFish),
        ("bacalao", MainIngredient.WhiteFish),
        ("fiskekake", MainIngredient.WhiteFish),
        ("fiskeboll", MainIngredient.WhiteFish),
        ("fiskepudding", MainIngredient.WhiteFish),
        ("fiskegrateng", MainIngredient.WhiteFish),
        ("fiskepinne", MainIngredient.WhiteFish),
        ("cod", MainIngredient.WhiteFish),
        ("haddock", MainIngredient.WhiteFish),
        ("pollock", MainIngredient.WhiteFish),
        ("saithe", MainIngredient.WhiteFish),
        ("whiting", MainIngredient.WhiteFish),
        ("plaice", MainIngredient.WhiteFish),
        ("halibut", MainIngredient.WhiteFish),

        ("laks", MainIngredient.OilyFish),
        ("ørret", MainIngredient.OilyFish),
        ("makrell", MainIngredient.OilyFish),
        ("sild", MainIngredient.OilyFish),
        ("ansjos", MainIngredient.OilyFish),
        ("sardin", MainIngredient.OilyFish),
        ("salmon", MainIngredient.OilyFish),
        ("trout", MainIngredient.OilyFish),
        ("mackerel", MainIngredient.OilyFish),
        ("herring", MainIngredient.OilyFish),
        ("sardine", MainIngredient.OilyFish),
        ("anchovy", MainIngredient.OilyFish),

        ("reke", MainIngredient.Shellfish),
        ("skalldyr", MainIngredient.Shellfish),
        ("krabbe", MainIngredient.Shellfish),
        ("blåskjell", MainIngredient.Shellfish),
        ("kamskjell", MainIngredient.Shellfish),
        ("scampi", MainIngredient.Shellfish),
        ("hummer", MainIngredient.Shellfish),
        ("shrimp", MainIngredient.Shellfish),
        ("prawn", MainIngredient.Shellfish),
        ("crab", MainIngredient.Shellfish),
        ("mussel", MainIngredient.Shellfish),
        ("scallop", MainIngredient.Shellfish),
        ("lobster", MainIngredient.Shellfish),

        ("kylling", MainIngredient.Chicken),
        ("kalkun", MainIngredient.Chicken),
        ("chicken", MainIngredient.Chicken),
        ("turkey", MainIngredient.Chicken),
        ("poultry", MainIngredient.Chicken),

        // Kjøttdeig is beef in a Norwegian kitchen far more often than not, and a parent who bought
        // the mixed kind corrects one checkbox.
        ("storfe", MainIngredient.Beef),
        ("okse", MainIngredient.Beef),
        ("biff", MainIngredient.Beef),
        ("kjøttdeig", MainIngredient.Beef),
        ("karbonade", MainIngredient.Beef),
        ("entrecôte", MainIngredient.Beef),
        ("entrecote", MainIngredient.Beef),
        ("beef", MainIngredient.Beef),
        ("steak", MainIngredient.Beef),
        ("mince", MainIngredient.Beef),
        ("burger", MainIngredient.Beef),

        // Leverpostei earns its own entry: without it, nothing in the tables matches, "oste" would
        // be the nearest thing to a hit, and a liver paste would be proposed as vegetarian.
        ("svin", MainIngredient.Pork),
        ("ribbe", MainIngredient.Pork),
        ("medister", MainIngredient.Pork),
        ("bacon", MainIngredient.Pork),
        ("skinke", MainIngredient.Pork),
        ("pølse", MainIngredient.Pork),
        ("kotelett", MainIngredient.Pork),
        ("leverpostei", MainIngredient.Pork),
        ("pork", MainIngredient.Pork),
        ("ham", MainIngredient.Pork),
        ("sausage", MainIngredient.Pork),

        ("lam", MainIngredient.Lamb),
        ("lamme", MainIngredient.Lamb),
        ("får", MainIngredient.Lamb),
        ("sau", MainIngredient.Lamb),
        ("fårikål", MainIngredient.Lamb),
        ("pinnekjøtt", MainIngredient.Lamb),
        ("lamb", MainIngredient.Lamb),
        ("mutton", MainIngredient.Lamb),

        ("elg", MainIngredient.Game),
        ("hjort", MainIngredient.Game),
        ("rein", MainIngredient.Game),
        ("rådyr", MainIngredient.Game),
        ("vilt", MainIngredient.Game),
        ("venison", MainIngredient.Game),
        ("moose", MainIngredient.Game),
        ("reindeer", MainIngredient.Game),
    ];

    /// <summary>
    /// Plant proteins, treated as evidence that somebody thought about what is in the dish — which
    /// is what separates "we know this is meat-free" from "nobody has said".
    /// </summary>
    static readonly string[] _meatFreeProteins =
    [
        "linse", "kikert", "tofu", "tempeh", "seitan", "bønne", "soya", "quorn", "falafel",
        "lentil", "chickpea", "bean",
    ];

    static readonly string[] _dairyAndEgg =
    [
        "ost", "oste", "egg", "egge", "fløte", "melk", "smør", "rømme", "yoghurt",
        "cheese", "cream", "butter", "milk",
    ];

    static readonly string[] _veganWords = ["vegan"];

    static readonly string[] _vegetarianWords = ["vegetar", "vegetarian"];

    static readonly (string Keyword, Attention Attention)[] _attentions =
    [
        ("suppe", Attention.MakesItself),
        ("soup", Attention.MakesItself),
        ("gryte", Attention.MakesItself),
        ("stew", Attention.MakesItself),
        ("casserole", Attention.MakesItself),
        ("lapskaus", Attention.MakesItself),
        ("fårikål", Attention.MakesItself),
        ("buljong", Attention.MakesItself),
        ("langtids", Attention.MakesItself),
        ("slow", Attention.MakesItself),
    ];

    /// <summary>
    /// Only the two ends of the effort scale are guessed. Ordinary and Project are judgement calls
    /// about a household's own evening, and a table that guessed them would be wrong quietly and
    /// often.
    /// </summary>
    static readonly (string Keyword, Effort Effort)[] _efforts =
    [
        ("hurtig", Effort.QuickFix),
        ("kjapp", Effort.QuickFix),
        ("rask", Effort.QuickFix),
        ("quick", Effort.QuickFix),
        ("surdeig", Effort.AheadOfTime),
        ("sourdough", Effort.AheadOfTime),
        ("marinert", Effort.AheadOfTime),
        ("marinade", Effort.AheadOfTime),
        ("heving", Effort.AheadOfTime),
        ("overnight", Effort.AheadOfTime),
    ];

    static readonly (string Keyword, Occasion Occasion)[] _occasions =
    [
        ("jul", Occasion.Christmas),
        ("jule", Occasion.Christmas),
        ("julaften", Occasion.Christmas),
        ("christmas", Occasion.Christmas),
        ("ribbe", Occasion.Christmas),
        ("pinnekjøtt", Occasion.Christmas),
        ("lutefisk", Occasion.Christmas),
        ("riskrem", Occasion.Christmas),
        ("medister", Occasion.Christmas),
        ("surkål", Occasion.Christmas),
        ("gløgg", Occasion.Christmas),
        ("pepperkake", Occasion.Christmas),
        ("multekrem", Occasion.Christmas),

        ("påske", Occasion.Easter),
        ("easter", Occasion.Easter),
        ("lammestek", Occasion.Easter),

        ("syttende", Occasion.SeventeenthOfMay),
        ("nasjonaldag", Occasion.SeventeenthOfMay),

        ("bursdag", Occasion.Birthday),
        ("birthday", Occasion.Birthday),
        ("bløtkake", Occasion.Birthday),

        ("gjester", Occasion.Guests),
        ("selskap", Occasion.Guests),
        ("guests", Occasion.Guests),

        ("hverdag", Occasion.Everyday),
        ("everyday", Occasion.Everyday),

        ("helg", Occasion.Weekend),
        ("weekend", Occasion.Weekend),
        ("lørdag", Occasion.Weekend),
        ("søndag", Occasion.Weekend),
    ];

    /// <summary>
    /// Proposes tags for a dish from its name and what goes in it.
    /// </summary>
    /// <param name="name">What the household calls it.</param>
    /// <param name="ingredients">What goes in it, as the household wrote it down.</param>
    /// <returns>The tags the words point at, and <see cref="TagSuggestion.Nothing"/> when they point nowhere.</returns>
    /// <remarks>
    /// The name and the ingredient note are read as one bag of words. Which of the two a keyword came
    /// from carries no information — "Fårikål" says lamb from the title and "1 kg fårikålkjøtt" says
    /// it from the list, and treating them differently would only make the table harder to reason
    /// about.
    /// </remarks>
    public static TagSuggestion Suggest(DishName name, Ingredients ingredients)
    {
        var tokens = Tokenize($"{name?.Value} {ingredients?.Value}");
        if (tokens.Count == 0)
        {
            return TagSuggestion.Nothing;
        }

        var proteins = MainIngredient.None;
        foreach (var (keyword, ingredient) in _proteins)
        {
            if (Matches(tokens, keyword))
            {
                proteins |= ingredient;
            }
        }

        var attention = Attention.Unspecified;
        foreach (var (keyword, suggested) in _attentions)
        {
            if (Matches(tokens, keyword))
            {
                attention = suggested;
            }
        }

        // Effort is ordered, so several hits resolve to the most work rather than to whichever
        // keyword happened to be last in the table. A dish that is both quick and needs an overnight
        // marinade is not a quick dish.
        var effort = Effort.Unspecified;
        foreach (var (keyword, suggested) in _efforts)
        {
            if (Matches(tokens, keyword) && suggested > effort)
            {
                effort = suggested;
            }
        }

        var occasions = Occasion.None;
        foreach (var (keyword, occasion) in _occasions)
        {
            if (Matches(tokens, keyword))
            {
                occasions |= occasion;
            }
        }

        return new TagSuggestion(proteins, DietFor(tokens, proteins), effort, attention, occasions);
    }

    /// <summary>
    /// What the words say about a dish being meat-free.
    /// </summary>
    /// <param name="tokens">The words of the name and the ingredient note.</param>
    /// <param name="proteins">The animal proteins already found.</param>
    /// <returns>The diet to propose.</returns>
    /// <remarks>
    /// Any animal protein at all forces <see cref="DietStyle.NotStated"/>, whatever the words claim.
    /// That is not caution about mislabelled recipes — it is the module's invariant, that a dish
    /// carrying a <see cref="MainIngredient"/> cannot carry a <see cref="DietStyle"/>. A suggester
    /// that could propose a state the validator rejects would present a parent with a form that
    /// refuses its own defaults.
    /// <para>
    /// Vegan is proposed only when the word is written down. Everything else that reads as
    /// plant-based is proposed as <see cref="DietStyle.Vegetarian"/>, because dairy is the ingredient
    /// people forget they have used and over-claiming here is the one error with a consequence
    /// outside the app.
    /// </para>
    /// </remarks>
    static DietStyle DietFor(IReadOnlyCollection<string> tokens, MainIngredient proteins)
    {
        if (proteins != MainIngredient.None)
        {
            return DietStyle.NotStated;
        }

        if (_veganWords.Any(keyword => Matches(tokens, keyword)))
        {
            return DietStyle.Vegan;
        }

        var saidSo = _vegetarianWords.Any(keyword => Matches(tokens, keyword));
        var looksLikeIt =
            _meatFreeProteins.Any(keyword => Matches(tokens, keyword)) ||
            _dairyAndEgg.Any(keyword => Matches(tokens, keyword));

        return saidSo || looksLikeIt ? DietStyle.Vegetarian : DietStyle.NotStated;
    }

    static bool Matches(IReadOnlyCollection<string> tokens, string keyword) =>
        tokens.Any(token =>
            string.Equals(token, keyword, StringComparison.Ordinal) ||
            (keyword.Length >= MinimumLengthForEdgeMatch &&
             (token.StartsWith(keyword, StringComparison.Ordinal) ||
              token.EndsWith(keyword, StringComparison.Ordinal))));

    static List<string> Tokenize(string text)
    {
        // Everything that is not a letter is a separator, so quantities and units fall out on their
        // own: "2 dl fløte" and "fløte" reach the table as the same thing, and no unit parser is
        // needed to make that true.
        var tokens = new List<string>();
        var current = new StringBuilder();

        foreach (var character in text)
        {
            if (char.IsLetter(character))
            {
                current.Append(char.ToLowerInvariant(character));
            }
            else if (current.Length > 0)
            {
                tokens.Add(current.ToString());
                current.Clear();
            }
        }

        if (current.Length > 0)
        {
            tokens.Add(current.ToString());
        }

        return tokens;
    }
}

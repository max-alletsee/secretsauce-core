# SecretSauce

A household meal planning, cooking, and recipe management system.

## Language

**Timeline**:
The continuous chronological feed of past, present, and future days where a household plans upcoming meals and reviews past meals.
_Avoid_: Schedule, Calendar, Journal

**Timeline Window**:
The default span of past days and planning days (Today and upcoming days) initially displayed around Today on the Timeline.
_Avoid_: Date Range, Visible Horizon, Planning Horizon

**Timeline Entry**:
A single meal record placed in a Meal Slot on a given date, representing both the plan for that meal and what actually happened when it was prepared.
_Avoid_: Schedule Entry, Journal Entry, Cook Log, Planned Meal, Meal Item

**Meal Note**:
A free-text Timeline Entry—such as "Leftovers", "Dining out", or a meal whose Recipe was later removed—that is not linked to a Recipe.
_Avoid_: Free-Text Entry, Ad-Hoc Meal, Quick Meal

**Meal Slot**:
A named meal occasion on a specific calendar date (such as Breakfast, Lunch, Dinner, or a one-off occasion like Sunday Brunch) that holds Timeline Entries.
_Avoid_: Meal Type, Time Slot

**Rating**:
A household member's positive or negative vote on a completed Timeline Entry, reflecting how that meal turned out.
_Avoid_: Review, Star Rating, Recipe Vote

**Recipe Score**:
A Recipe's net household Rating: thumbs up minus thumbs down across all its cooked Timeline Entries.
_Avoid_: Popularity, Stars, Recipe Rating

**Times Cooked**:
How many of a Recipe's Timeline Entries, across all its Recipe Translations, are marked cooked; planned meals never count, even once their date has passed.
_Avoid_: Popularity, Cook Count, Times Made

**Last Cooked**:
The date of a Recipe's most recent Timeline Entry marked cooked; a Recipe with none has never been cooked.
_Avoid_: Last Made, Last Eaten

**Date Added**:
When a Recipe first entered the household's collection: the creation of its earliest Recipe Translation, unaffected by translations added later.
_Avoid_: Created Date, Import Date

**Recipe**:
A dish's structured ingredients, steps, metadata, and media managed by the household as a single logical item across one or more language versions.
_Avoid_: Dish, Recipe Group

**Recipe Translation**:
A single language-specific version of a Recipe, holding its localized title, description, ingredients, and steps.
_Avoid_: Recipe Row, Language Variant, Language Copy

**Recipe Customization**:
A user-requested transformation of a recipe—such as dietary swaps, ingredient substitutions, unit conversions, or technique adjustments—that produces a modified version of the recipe highlighting the changes against the original.
_Avoid_: Recipe Magic, Make it Magic, Recipe Adaptation

**Recipe Source**:
The publication, website, or person from which a recipe originated, along with optional locator information such as a page number or web address.
_Avoid_: Attribution, Origin, Recipe Origin, Provider

**Source Locator**:
The specific reference indicating where inside a Recipe Source the recipe is found, such as a page number or web address (URL).
_Avoid_: Page Reference, Anchor, Bookmark

**Tag**:
A lightweight, user-defined label attached to a Recipe for categorizing and filtering.
_Avoid_: Category, Label, Keyword

**AI Call**:
A single request the household's AI provider answers, whether a free-form LLM request or a Decision Model request.
_Avoid_: LLM Call, AI Request, Prompt

**Model Key**:
The task-facing name under which a Model is registered in the household's AI settings (such as `default`, `decision`, or `fast`), which features refer to instead of naming a Model directly.
A Model Key that isn't configured, or names a Decision Model where an LLM is needed, is served by the Model under `default`. The meal planner also falls back to `default` when the call to its chosen Model Key (Decision Model or LLM) fails.
_Avoid_: Model ID, Model Alias, Model Slot

**Model**:
The provider's own name for the AI engine that a Model Key maps to (such as `gemini-3.8-flash`).
_Avoid_: Model Name, Engine, Model Value

**Model Class**:
Whether a Model Key is answered as a free-form LLM or as a Decision Model, which determines the kind of AI Call it can serve.
_Avoid_: Model Type, Model Kind

**AI Call Log**:
The household-visible record of recent AI Calls, showing which Model answered each, whether it was the requested Model Key, and which calls never went out.
_Avoid_: Usage Log, Audit Trail

**Decision Model**:
A Model that answers structured choice, score, or yes/no questions with probabilities instead of producing free-form text.
_Avoid_: Classifier, Ranker



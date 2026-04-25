# content/

Drop your seed content here before running `npm run db:seed`.

## Option A — `seed.json` (preferred)

```jsonc
{
  "modules": [
    {
      "number": 1,
      "description_en": "Module concept text in English…",
      "description_hi": "वैकल्पिक हिंदी अनुवाद…",
      "terms": [
        { "term": "Trespass", "definition_en": "Entering property without permission.", "definition_hi": "अनधिकार प्रवेश।" }
      ]
    }
  ],
  "questions": [
    {
      "module": 1,
      "type": "mcq",
      "body": "What is the time limit to file a public complaint?",
      "options": ["30 days", "60 days", "90 days", "120 days"],
      "correct_answer": "90 days",
      "explanation_en": "Public complaints must be filed within 90 days of the incident.",
      "language_note": "Optional plain-English coaching note."
    }
  ],
  "scenarios": [
    /* radio + visual scenario records — see scripts/seed.ts for the full shape */
  ]
}
```

## Option B — `questions.txt` (pipe-delimited)

One question per line:

```
question | opt1~opt2~opt3~opt4 | correct_answer | explanation | Module N: Title | optional language note
```

For True/False questions, use `True~False` as the options.

## Hindi translations

`description_hi` is optional — leave it blank and run `scripts/translate-hindi.js` later to auto-populate it via Amazon Translate.

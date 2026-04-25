# content/

Drop your seed content here before running `npm run db:seed`.

## Option A — `seed.json` (preferred)

```jsonc
{
  "modules": [
    {
      "number": 1,
      "description_en": "Module concept text in English…",
      "terms": [
        { "term": "Trespass", "definition_en": "Entering property without permission." }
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
      "explanation_en": "Public complaints must be filed within 90 days of the incident."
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
question | opt1~opt2~opt3~opt4 | correct_answer | explanation | Module N: Title
```

For True/False questions, use `True~False` as the options.

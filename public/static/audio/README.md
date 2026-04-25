# public/static/audio/

Drop scenario audio clips here as MP3 (15–30 seconds each).

The app references each clip by filename via the `scenarios.audio_file` column.

## Naming convention

`<scenario-slug>.mp3` — e.g. `radio-trespass-call.mp3`.

## Generating clips

Run `npm run audio:generate` to print the exact AWS Polly CLI commands, then execute them locally
(or in any environment with AWS credentials configured). The script prints commands rather than
calling Polly directly so the team can review every voice/rate/engine choice before spending credit.

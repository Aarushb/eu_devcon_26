// Prints the AWS CLI / Polly commands needed to generate scenario audio.
// This script does NOT call Polly directly — copy the printed commands and run them.
//
// Run:  npm run audio:generate

const CLIPS = [
  {
    file: "radio-trespass-call.mp3",
    voice: "Matthew",
    engine: "neural",
    rate: "medium",
    text:
      "Control to Patrol Two — we're getting a call from the back of the building, possible person at the loading dock after hours. Can you check it out?",
  },
];

console.log("# GuardReady — Polly audio generation commands\n");
console.log("# Prerequisites:");
console.log("#   - AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY exported in your shell");
console.log("#   - aws CLI installed");
console.log("#   - cd into the project root before running\n");

for (const clip of CLIPS) {
  const out = `public/static/audio/${clip.file}`;
  console.log(`# Clip: ${clip.file}`);
  console.log(
    [
      "aws polly synthesize-speech",
      `  --engine ${clip.engine}`,
      `  --voice-id ${clip.voice}`,
      "  --output-format mp3",
      `  --text "${clip.text.replace(/"/g, '\\"')}"`,
      `  ${out}`,
    ].join(" \\\n"),
  );
  console.log("");
}

console.log("# After generating clips, update the corresponding scenario rows:");
console.log("#   UPDATE scenarios SET audio_file = 'radio-trespass-call.mp3' WHERE slug = 'radio-trespass-call';");

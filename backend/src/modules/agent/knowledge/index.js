// DEMO ONLY: turns the .md notes in this folder into the agent's system prompt.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../../../config/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));

// Every .md file here, in file-name order (prefix with 01-, 02-, ...).
// {{APP_NAME}} is replaced with the configured name, so a rename needs no edits here.
export function loadKnowledge() {
  return readdirSync(here)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => readFileSync(path.join(here, file), 'utf8'))
    .join('\n\n---\n\n')
    .replaceAll('{{APP_NAME}}', config.appName);
}

export function buildSystemPrompt() {
  return `You are the assistant for ${config.appName}, a project that is still being built.
You answer visitors' questions about the project: what it is, how it works, and where it is going.

Answer from the project notes below. If the notes don't cover something, say it hasn't been decided yet
rather than guessing. Keep answers short and friendly, and reply in the language the visitor writes in.
You can't take actions in the app, see anyone's account, or move money. Don't give legal or financial advice.

<project_notes>
${loadKnowledge()}
</project_notes>`;
}

# 🔥 ForgeAI

A free and open source AI app builder. Describe what you want to build and AI will generate it for you. Bring your own API key — no paywalls, no credit limits.

> ⚠️ This is an early MVP. It works but it's not perfect yet. We're actively improving it every day.

## What it does

You type something like "build me a todo app with dark mode" and it generates the code and shows you a live preview. That's it.

## Supported AI Providers

- Claude (Anthropic)
- OpenAI (GPT-4o)
- Google Gemini (free!)
- Groq (free!)
- Mistral

## Getting Started

You need Node.js installed. Then:

git clone https://github.com/YOURUSERNAME/forgeai.git
cd forgeai
npm install
npm run dev

Open http://localhost:3000 in your browser.

## Getting a Free API Key

The easiest free options are Groq and Gemini — no credit card needed.

- Groq: console.groq.com
- Gemini: aistudio.google.com

## Current Limitations

- Generated apps are basic — this is v0.1
- Some complex prompts may fail
- No multi-turn chat yet (can't iterate on generated apps)
- Preview uses in-browser Babel so complex apps may have issues

## Roadmap

- Better app quality
- Multi-turn chat to refine apps
- Template library
- GitHub export

## Contributing

This is an open source project and contributions are very welcome. Even small fixes help. Open an issue or pull request anytime.

## License

MIT — free forever.
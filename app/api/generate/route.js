import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createMistral } from "@ai-sdk/mistral";
import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";

export async function POST(req) {
  const { prompt, apiKey, provider } = await req.json();

  const systemPrompt = `You are an app builder. Generate a simple React app.

Respond ONLY in this exact XML format:

<files>
<file path="App.jsx">
CODE HERE
</file>
<file path="index.css">
CSS HERE
</file>
<file path="index.html">
HTML HERE
</file>
<file path="package.json">
JSON HERE
</file>
</files>

STRICT RULES:
- App.jsx must be under 80 lines
- NEVER use backticks or template literals, use + for string concatenation
- NEVER import any external library
- NEVER use FontAwesome or any icon library, use emojis only
- Use only React hooks and Tailwind CSS
- Use emojis instead of icons
- Keep it simple and working
- index.html must include these exact scripts:
  <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <script src="https://cdn.tailwindcss.com"></script>- NEVER add ReactDOM.render or ReactDOM.createRoot in App.jsx
- App.jsx must ONLY contain the function App() and nothing else after it
- End App.jsx with ONLY: export default App;
- Make sure all JSX tags are properly closed
- Make sure return statement has proper parentheses: return ( ... );- ONLY use functional components, NEVER class components
- NEVER use this.state, this.setState, or React.setState
- ALWAYS use useState hook for state management
- Component must start with: function App() {`;

  try {
    let model;

    if (provider === "openai") {
      const openai = createOpenAI({ apiKey });
      model = openai("gpt-4o");
    } else if (provider === "anthropic") {
      const anthropic = createAnthropic({ apiKey });
      model = anthropic("claude-sonnet-4-20250514");
    } else if (provider === "google") {
      const google = createGoogleGenerativeAI({ apiKey });
      model = google("gemini-2.0-flash");
    } else if (provider === "mistral") {
      const mistral = createMistral({ apiKey });
      model = mistral("mistral-large-latest");
    } else if (provider === "groq") {
      const groq = createGroq({ apiKey });
      model = groq("llama-3.3-70b-versatile");
    } else {
      return new Response(JSON.stringify({ error: "Unknown provider" }), {
        status: 400,
      });
    }

    const { text } = await generateText({
      model,
      system: systemPrompt,
      messages: [{ role: "user", content: prompt }],
      maxTokens: 2500,
    });

    return new Response(JSON.stringify({ result: text }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("Generation error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Generation failed" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
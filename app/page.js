"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import JSZip from "jszip";
import { saveAs } from "file-saver";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
});

const PROVIDERS = [
  { id: "anthropic", label: "Claude", color: "bg-violet-600", hint: "sk-ant-..." },
  { id: "openai", label: "OpenAI", color: "bg-green-600", hint: "sk-..." },
  { id: "google", label: "Gemini", color: "bg-blue-600", hint: "AIza..." },
  { id: "groq", label: "Groq", color: "bg-orange-500", hint: "gsk_..." },
  { id: "mistral", label: "Mistral", color: "bg-pink-600", hint: "..." },
];

const STARTER_FILES = [
  { path: "App.jsx", content: "// Your generated app will appear here" },
  { path: "index.css", content: "/* Styles will appear here */" },
  { path: "index.html", content: "<!-- HTML will appear here -->" },
  { path: "package.json", content: "{}" },
];

export default function Home() {
  const [apiKey, setApiKey] = useState("");
  const [provider, setProvider] = useState("anthropic");
  const [prompt, setPrompt] = useState("");
  const [files, setFiles] = useState(STARTER_FILES);
  const [activeFile, setActiveFile] = useState("App.jsx");
  const [isBuilding, setIsBuilding] = useState(false);
  const [previewHtml, setPreviewHtml] = useState("");
  const [error, setError] = useState("");
  const iframeRef = useRef(null);

  const activeContent = files.find((f) => f.path === activeFile)?.content || "";
  const activeProvider = PROVIDERS.find((p) => p.id === provider);

  function parseAndSetFiles(text) {
    const fileMatches = [...text.matchAll(/<file path="([^"]+)">([\s\S]*?)<\/file>/g)];
    if (!fileMatches.length) return;

    const parsedFiles = fileMatches.map((m) => ({
      path: m[1].trim(),
      content: m[2].trim(),
    }));

    setFiles(parsedFiles);

    const jsxFile = parsedFiles.find((f) => f.path === "App.jsx");
    const cssFile = parsedFiles.find((f) => f.path === "index.css");

    if (!jsxFile) return;

    const cssContent = cssFile
      ? cssFile.content.replace(/@tailwind[^;]+;/g, "")
      : "";

    let jsxContent = jsxFile.content;
    jsxContent = jsxContent.replace(/^import\s+.*?;?\s*$/gm, "");
    jsxContent = jsxContent.replace(/^export\s+default\s+App;?\s*$/gm, "");
    jsxContent = jsxContent.replace(/export\s+default\s+function\s+App/g, "function App");
    jsxContent = jsxContent.replace(/ReactDOM\s*\.\s*render\s*\([\s\S]*?\)\s*;?/g, "");
    jsxContent = jsxContent.replace(/React\s*\.\s*render\s*\([\s\S]*?\)\s*;?/g, "");

    const previewDoc = [
      "<!DOCTYPE html>",
      "<html lang='en'>",
      "<head>",
      "<meta charset='UTF-8' />",
      "<meta name='viewport' content='width=device-width, initial-scale=1.0' />",
      "<title>Preview</title>",
      "<script src='https://unpkg.com/react@18/umd/react.development.js'></script>",
      "<script src='https://unpkg.com/react-dom@18/umd/react-dom.development.js'></script>",
      "<script src='https://unpkg.com/@babel/standalone/babel.min.js'></script>",
      "<script src='https://cdn.tailwindcss.com'></script>",
      "<style>" + cssContent + "</style>",
      "</head>",
      "<body>",
      "<div id='root'></div>",
      "<script type='text/babel'>",
      "const { useState, useEffect, useRef, useCallback, useMemo } = React;",
      jsxContent,
      "const rootEl = document.getElementById('root');",
      "const root = ReactDOM.createRoot(rootEl);",
      "root.render(React.createElement(App));",
      "</script>",
      "</body>",
      "</html>",
    ].join("\n");

    setPreviewHtml(previewDoc);
    setActiveFile(parsedFiles[0]?.path || "App.jsx");
  }

  async function handleBuild() {
    if (!apiKey.trim()) {
      setError("Please enter your API key first.");
      return;
    }
    if (!prompt.trim()) {
      setError("Please describe the app you want to build.");
      return;
    }

    setError("");
    setIsBuilding(true);
    setFiles(STARTER_FILES);
    setPreviewHtml("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, apiKey, provider }),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Something went wrong.");
        setIsBuilding(false);
        return;
      }

      let data;
      try {
        data = await res.json();
      } catch (e) {
        setError("Response was too long and got cut off. Try a simpler prompt!");
        setIsBuilding(false);
        return;
      }

      if (data.error) {
        setError(data.error);
        setIsBuilding(false);
        return;
      }

      parseAndSetFiles(data.result);
    } catch (e) {
      setError("Network error: " + e.message);
    }

    setIsBuilding(false);
  }

  async function handleDownload() {
    const zip = new JSZip();
    files.forEach((f) => zip.file(f.path, f.content));
    const blob = await zip.generateAsync({ type: "blob" });
    saveAs(blob, "my-app.zip");
  }

  function updateFileContent(newContent) {
    setFiles((prev) =>
      prev.map((f) =>
        f.path === activeFile ? { ...f, content: newContent } : f
      )
    );
    if (activeFile === "index.html") {
      setPreviewHtml(newContent);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center text-sm font-bold">
            F
          </div>
          <span className="font-semibold text-lg">ForgeAI</span>
          <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-white/50">
            open source
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <div className="flex bg-white/5 rounded-lg p-1 gap-1">
            {PROVIDERS.map((p) => (
              <button
                key={p.id}
                onClick={() => setProvider(p.id)}
                className={`px-3 py-1 rounded text-sm transition-all ${
                  provider === p.id
                    ? p.color + " text-white"
                    : "text-white/40 hover:text-white/70"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <input
            type="password"
            placeholder={"API Key (" + activeProvider?.hint + ")"}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm w-56 focus:outline-none focus:border-violet-500 placeholder:text-white/20"
          />
        </div>
      </header>

      <div className="border-b border-white/10 px-6 py-4 flex gap-3">
        <input
          type="text"
          placeholder="Describe your app... e.g. 'Build me a todo app with dark mode and local storage'"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleBuild()}
          className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500 placeholder:text-white/20"
        />
        <button
          onClick={handleBuild}
          disabled={isBuilding}
          className="px-6 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-medium transition-all flex items-center gap-2"
        >
          {isBuilding ? (
            <>
              <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Building...
            </>
          ) : (
            "Build →"
          )}
        </button>
      </div>

      {error && (
        <div className="mx-6 mt-4 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
          {error}
        </div>
      )}

      <div
        className="flex flex-1 overflow-hidden"
        style={{ height: "calc(100vh - 140px)" }}
      >
        <div className="w-48 border-r border-white/10 flex flex-col shrink-0">
          <div className="px-4 py-3 text-xs text-white/30 uppercase tracking-wider font-medium">
            Files
          </div>
          {files.map((f) => (
            <button
              key={f.path}
              onClick={() => setActiveFile(f.path)}
              className={
                "w-full text-left px-4 py-2 text-sm transition-all hover:bg-white/5 " +
                (activeFile === f.path
                  ? "bg-white/10 text-violet-300"
                  : "text-white/50")
              }
            >
              {f.path}
            </button>
          ))}
          <div className="mt-auto p-4">
            <button
              onClick={handleDownload}
              className="w-full px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white/60 hover:text-white transition-all"
            >
              📥 Download ZIP
            </button>
          </div>
        </div>

        <div className="flex-1 border-r border-white/10 flex flex-col min-w-0">
          <div className="px-4 py-2 border-b border-white/10 text-xs text-white/30">
            {activeFile}
          </div>
          <div className="flex-1">
            <MonacoEditor
              height="100%"
              language={
                activeFile.endsWith(".jsx")
                  ? "javascript"
                  : activeFile.endsWith(".css")
                  ? "css"
                  : activeFile.endsWith(".html")
                  ? "html"
                  : "json"
              }
              theme="vs-dark"
              value={activeContent}
              onChange={updateFileContent}
              options={{
                fontSize: 13,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 16 },
                fontFamily: "monospace",
              }}
            />
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          <div className="px-4 py-2 border-b border-white/10 text-xs text-white/30 flex items-center justify-between">
            <span>Preview</span>
            {previewHtml && (
              <button
                onClick={() => {
                  const blob = new Blob([previewHtml], { type: "text/html" });
                  const url = URL.createObjectURL(blob);
                  window.open(url, "_blank");
                }}
                className="text-violet-400 hover:text-violet-300 transition-all"
              >
                Open in tab ↗
              </button>
            )}
          </div>
          <div className="flex-1 bg-white">
            {previewHtml ? (
              <iframe
                ref={iframeRef}
                srcDoc={previewHtml}
                className="w-full h-full border-0"
                sandbox="allow-scripts allow-same-origin"
                title="App Preview"
              />
            ) : (
              <div className="w-full h-full bg-[#111] flex flex-col items-center justify-center text-white/20 gap-3">
                <div className="text-5xl">✦</div>
                <p className="text-sm">Your app preview will appear here</p>
                <p className="text-xs">Enter a prompt and click Build</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
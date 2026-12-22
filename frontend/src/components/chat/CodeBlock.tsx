import React, { useState, useEffect } from "react";
import { Copy, Check } from "lucide-react";
import toast from "react-hot-toast";
import { createHighlighterCore, type HighlighterCore, type LanguageRegistration } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import oneDarkPro from "shiki/themes/one-dark-pro.mjs";
import { getLanguageConfig } from "./languageBadge.config";

const languageLoaders: Record<string, () => Promise<LanguageRegistration[]>> = {
  c: () => import("shiki/langs/c.mjs").then((module) => module.default),
  csharp: () => import("shiki/langs/csharp.mjs").then((module) => module.default),
  java: () => import("shiki/langs/java.mjs").then((module) => module.default),
  javascript: () => import("shiki/langs/javascript.mjs").then((module) => module.default),
  typescript: () => import("shiki/langs/typescript.mjs").then((module) => module.default),
  python: () => import("shiki/langs/python.mjs").then((module) => module.default),
  php: () => import("shiki/langs/php.mjs").then((module) => module.default),
  swift: () => import("shiki/langs/swift.mjs").then((module) => module.default),
  kotlin: () => import("shiki/langs/kotlin.mjs").then((module) => module.default),
  go: () => import("shiki/langs/go.mjs").then((module) => module.default),
  rust: () => import("shiki/langs/rust.mjs").then((module) => module.default),
  sql: () => import("shiki/langs/sql.mjs").then((module) => module.default),
  bash: () => import("shiki/langs/bash.mjs").then((module) => module.default),
  json: () => import("shiki/langs/json.mjs").then((module) => module.default),
  yaml: () => import("shiki/langs/yaml.mjs").then((module) => module.default),
  dockerfile: () => import("shiki/langs/dockerfile.mjs").then((module) => module.default),
  markdown: () => import("shiki/langs/markdown.mjs").then((module) => module.default),
  html: () => import("shiki/langs/html.mjs").then((module) => module.default),
  css: () => import("shiki/langs/css.mjs").then((module) => module.default),
  scss: () => import("shiki/langs/scss.mjs").then((module) => module.default),
};

const languageAliases: Record<string, string> = {
  cpp: "c",
  "c++": "c",
  "c#": "csharp",
  golang: "go",
  py: "python",
  js: "javascript",
  jsx: "javascript",
  javascriptreact: "javascript",
  react: "javascript",
  ts: "typescript",
  tsx: "typescript",
  typescriptreact: "typescript",
  node: "javascript",
  nodejs: "javascript",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  yml: "yaml",
  md: "markdown",
  docker: "dockerfile",
  sass: "scss",
  kubernetes: "yaml",
  k8s: "yaml",
  mongodb: "json",
  mongo: "json",
};

let highlighterPromise: Promise<HighlighterCore> | null = null;

function getHighlighterInstance(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      engine: createJavaScriptRegexEngine(),
      themes: [oneDarkPro],
      langs: [],
    });
  }
  return highlighterPromise;
}

interface LanguageBadgeProps {
  language: string;
}

function LanguageBadge({ language }: LanguageBadgeProps) {
  const config = getLanguageConfig(language);

  return (
    <div
      className="flex items-center gap-2 h-7 px-2.5 rounded-md border border(--border-soft) bg-[#111622]/65 hover:bg-[#111622]/85 hover:border(--border-medium) transition-all text(--text-secondary) select-none"
      aria-label={`${config.displayName} code block`}
    >
      {config.iconType === "svg-raw" ? (
        <div
          className="w-3.5 h-3.5 shrink-0 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
          dangerouslySetInnerHTML={{ __html: config.icon as string }}
          aria-hidden="true"
        />
      ) : (
        React.createElement(config.icon as React.ComponentType<React.SVGProps<SVGSVGElement>>, {
          width: 14,
          height: 14,
          style: { color: config.color },
          className: "shrink-0",
          "aria-hidden": "true",
        })
      )}
      <span className="font-sans text-[11px] font-medium tracking-wide">{config.displayName}</span>
    </div>
  );
}

const htmlCache = new Map<string, string>();

interface CodeBlockProps {
  code: string;
  language?: string;
}

export function CodeBlock({ code, language = "" }: CodeBlockProps) {
  const [highlightedHtml, setHighlightedHtml] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;

    const highlightCode = async () => {
      const cacheKey = `${language}:${code}`;
      if (htmlCache.has(cacheKey)) {
        setHighlightedHtml(htmlCache.get(cacheKey)!);
        setLoading(false);
        return;
      }

      try {
        const highlighter = await getHighlighterInstance();
        if (!active) return;

        const requestedLang = language ? language.toLowerCase() : "text";
        const lang = languageAliases[requestedLang] || requestedLang;
        const loadedLangs = highlighter.getLoadedLanguages();

        let targetLang = "text";
        if (lang !== "text") {
          if (loadedLangs.includes(lang)) {
            targetLang = lang;
          } else {
            const loadLanguage = languageLoaders[lang];
            if (loadLanguage) {
              try {
                await highlighter.loadLanguage(loadLanguage);
                targetLang = lang;
              } catch {
                targetLang = "text";
              }
            } else {
              targetLang = "text";
            }
          }
        }

        const html = highlighter.codeToHtml(code, {
          lang: targetLang,
          theme: "one-dark-pro",
        });

        htmlCache.set(cacheKey, html);

        if (active) {
          setHighlightedHtml(html);
          setLoading(false);
        }
      } catch (err) {
        console.error("Shiki highlighting failed:", err);
        if (active) {
          setLoading(false);
        }
      }
    };

    void highlightCode();

    return () => {
      active = false;
    };
  }, [code, language]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Code copied to clipboard", { duration: 2000 });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy code");
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border(--border-soft) bg-[#0b0e14] shadow-lg">
      {/* CodeBlock Header */}
      <div className="flex h-11 items-center justify-between border-b border(--border-soft) bg-[#0e121a] px-4 text-xs font-medium text(--text-secondary) select-none">
        <LanguageBadge language={language} />
        <button
          onClick={handleCopy}
          className="flex h-7 items-center gap-1.5 rounded-md px-2.5 transition-all hover:bg(--surface-hover) hover:text(--text-primary) focus-visible:ring-2 focus-visible:ring(--accent) focus-visible:outline-none text-[11px]"
          aria-label="Copy code to clipboard"
        >
          {copied ? <Check size={13} className="text-(--success)" /> : <Copy size={13} />}
          <span>{copied ? "Copied" : "Copy code"}</span>
        </button>
      </div>

      {/* CodeBlock Content */}
      <div className="relative overflow-x-auto pl-6 pr-4 py-4 font-mono text-[13px] leading-relaxed no-scrollbar max-w-full">
        {loading ? (
          <pre className="whitespace-pre text-gray-100">{code}</pre>
        ) : highlightedHtml ? (
          <div dangerouslySetInnerHTML={{ __html: highlightedHtml }} className="shiki-container" />
        ) : (
          <pre className="whitespace-pre text-gray-100">{code}</pre>
        )}
      </div>
    </div>
  );
}

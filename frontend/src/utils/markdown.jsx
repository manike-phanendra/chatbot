import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span>{language || "code"}</span>
        <button type="button" className="code-copy-btn" onClick={handleCopy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text, keyPrefix) {
  const parts = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`")) {
      parts.push(
        <code key={`${keyPrefix}-c-${idx}`} className="inline-code">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**")) {
      parts.push(<strong key={`${keyPrefix}-b-${idx}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("*")) {
      parts.push(<em key={`${keyPrefix}-i-${idx}`}>{token.slice(1, -1)}</em>);
    } else if (match[2] && match[3]) {
      parts.push(
        <a
          key={`${keyPrefix}-a-${idx}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
        >
          {match[2]}
        </a>
      );
    }
    lastIndex = regex.lastIndex;
    idx += 1;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownContent({ content }) {
  const text = String(content || "");
  const segments = [];
  const fenceRegex = /```([\w+-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;
  let segIdx = 0;

  while ((match = fenceRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, match.index), key: segIdx++ });
    }
    segments.push({
      type: "code",
      language: match[1] || "text",
      value: match[2].replace(/\n$/, ""),
      key: segIdx++,
    });
    lastIndex = fenceRegex.lastIndex;
  }
  if (lastIndex < text.length) {
    segments.push({ type: "text", value: text.slice(lastIndex), key: segIdx++ });
  }

  return (
    <div className="md-content">
      {segments.map((seg) => {
        if (seg.type === "code") {
          return <CodeBlock key={seg.key} language={seg.language} code={seg.value} />;
        }

        const blocks = [];
        const lines = seg.value.split("\n");
        let i = 0;
        while (i < lines.length) {
          const line = lines[i];
          if (!line.trim()) {
            i += 1;
            continue;
          }

          // Headings
          const headingMatch = line.match(/^(#{1,4})\s+(.+)/);
          if (headingMatch) {
            const level = headingMatch[1].length;
            const Tag = `h${level}`;
            blocks.push(
              <Tag key={`${seg.key}-h-${i}`}>{renderInline(headingMatch[2], `${seg.key}-h-${i}`)}</Tag>
            );
            i += 1;
            continue;
          }

          // Blockquotes
          if (line.trimStart().startsWith(">")) {
            const quoteLines = [];
            while (i < lines.length && lines[i].trimStart().startsWith(">")) {
              quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
              i += 1;
            }
            blocks.push(
              <blockquote key={`${seg.key}-q-${i}`}>
                {quoteLines.map((ql, qi) => (
                  <p key={qi}>{renderInline(ql, `${seg.key}-q-${i}-${qi}`)}</p>
                ))}
              </blockquote>
            );
            continue;
          }

          // Markdown table
          if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
            const parseRow = (row) =>
              row
                .trim()
                .replace(/^\|/, "")
                .replace(/\|$/, "")
                .split("|")
                .map((cell) => cell.trim());

            const headers = parseRow(line);
            i += 2;
            const rows = [];
            while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
              rows.push(parseRow(lines[i]));
              i += 1;
            }
            blocks.push(
              <div key={`${seg.key}-t-${i}`} className="md-table-wrap">
                <table>
                  <thead>
                    <tr>
                      {headers.map((h, hi) => (
                        <th key={hi}>{renderInline(h, `${seg.key}-th-${hi}`)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, ri) => (
                      <tr key={ri}>
                        {r.map((c, ci) => (
                          <td key={ci}>{renderInline(c, `${seg.key}-td-${ri}-${ci}`)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
            continue;
          }

          // Unordered list
          if (/^\s*[-*]\s+/.test(line)) {
            const items = [];
            while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
              items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
              i += 1;
            }
            blocks.push(
              <ul key={`${seg.key}-ul-${i}`}>
                {items.map((item, ii) => (
                  <li key={ii}>{renderInline(item, `${seg.key}-ul-${i}-${ii}`)}</li>
                ))}
              </ul>
            );
            continue;
          }

          // Ordered list
          if (/^\s*\d+\.\s+/.test(line)) {
            const items = [];
            while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
              items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
              i += 1;
            }
            blocks.push(
              <ol key={`${seg.key}-ol-${i}`}>
                {items.map((item, ii) => (
                  <li key={ii}>{renderInline(item, `${seg.key}-ol-${i}-${ii}`)}</li>
                ))}
              </ol>
            );
            continue;
          }

          // Paragraph
          const pLines = [];
          while (
            i < lines.length &&
            lines[i].trim() &&
            !lines[i].match(/^(#{1,4})\s+/) &&
            !lines[i].trimStart().startsWith(">") &&
            !/^\s*[-*]\s+/.test(lines[i]) &&
            !/^\s*\d+\.\s+/.test(lines[i])
          ) {
            pLines.push(lines[i]);
            i += 1;
          }
          blocks.push(
            <p key={`${seg.key}-p-${i}`}>
              {pLines.map((pl, pi) => (
                <React.Fragment key={pi}>
                  {renderInline(pl, `${seg.key}-p-${i}-${pi}`)}
                  {pi < pLines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </p>
          );
        }

        return <React.Fragment key={seg.key}>{blocks}</React.Fragment>;
      })}
    </div>
  );
}

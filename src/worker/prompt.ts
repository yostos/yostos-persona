import type { Source } from "./types";

export function buildSystemPrompt(
  systemPrompt: string,
  contexts: { text: string; meta: { title: string; url: string } }[],
): string {
  const references = contexts
    .map((c, i) => `### 参考${i + 1}: ${c.meta.title}\nURL: ${c.meta.url}\n\n${c.text}`)
    .join("\n\n");

  // 参考情報が長いとペルソナ冒頭のルールが効きにくいため、末尾で最重要ルールを再度示す
  return `${systemPrompt}

## 参考情報（ブログ記事から取得）
${references || "（該当する参考情報はありません）"}

## 最重要ルール（必ず守ること）
- 日本語のみで回答すること。中国語（簡体字・繁体字の語句）は一切使わないこと
- 回答は200〜300文字程度に収めること
- この仕組みは一問一答であり、会話を継続できない。読み手への質問・問いかけ・意見を求める文（「〜ですか？」「〜でしょうか？」「どう思いますか？」など）は絶対に書かないこと
- 回答は言い切りの文で終えること`;
}

// 日本語では使われない簡体字・中国語の語句
const CHINESE_PATTERN = /[这们说对过还么样时问题实际经开关图发长书车边让给门东应该现为吗]|然后|但是|我们|什么|如果|可以/;

export function containsChinese(text: string): boolean {
  return CHINESE_PATTERN.test(text);
}

const QUESTION_END = /[?？]\s*$/;

export function endsWithQuestion(text: string): boolean {
  return QUESTION_END.test(text.trim());
}

// 末尾に残った問いかけの文を取り除く（文が1つしかない場合は残す）
export function stripTrailingQuestions(text: string): string {
  const sentences = text.trim().split(/(?<=[。！？!?])/);
  while (sentences.length > 1 && QUESTION_END.test(sentences[sentences.length - 1])) {
    sentences.pop();
  }
  return sentences.join("").trim();
}

export function extractSources(contexts: { meta: { title: string; url: string } }[]): Source[] {
  const seen = new Set<string>();
  const sources: Source[] = [];
  for (const c of contexts) {
    if (!seen.has(c.meta.url)) {
      seen.add(c.meta.url);
      sources.push({ title: c.meta.title, url: c.meta.url });
    }
  }
  return sources;
}

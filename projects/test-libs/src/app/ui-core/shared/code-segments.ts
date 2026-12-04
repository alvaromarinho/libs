export interface Segment {
    language: 'html' | 'js';
    text: string;
}

const HTML_START = /^\s*(<[a-z!/]|\{\{|@(if|for|switch|defer|let)\b)/i;
const TAG = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)(?:[^<>"']|"[^"]*"|'[^']*')*?(\/?)>/gi;
const VOID_TAGS = ['area', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'];
const TRAILING_COMMENT = /^(.*[>}])(\s+\/\/\s.*)$/;

export function codeSegments(code: string): Segment[] {
    const segments: Segment[] = [];
    let block = '';
    const push = (language: Segment['language'], text: string): void => {
        const last = segments.at(-1);
        if (last?.language === language) {
            last.text += text;
        } else {
            segments.push({ language, text });
        }
    };
    code.split(/(?<=\n)/).forEach(line => {
        if (block === '' && !HTML_START.test(line)) {
            push('js', line);
            return;
        }
        const [, markup, comment] = TRAILING_COMMENT.exec(line.replace(/\n$/, '')) ?? [];
        const html = comment ? markup : line;
        block += html;
        push('html', html);
        if (comment) {
            push('js', line.slice(markup.length));
        }
        if (isClosed(block)) {
            block = '';
        }
    });
    return segments;
}

function isClosed(block: string): boolean {
    let depth = 0;
    const rest = block.replace(TAG, (_, closing: string, name: string | undefined, selfClosing: string) => {
        if (name && !selfClosing && !VOID_TAGS.includes(name.toLowerCase())) {
            depth += closing ? -1 : 1;
        }
        return '';
    });
    const opened = rest.match(/(@\w+[^\n]*|\}\s*@else[^\n]*)\{[ \t]*$/gm)?.length ?? 0;
    const closed = rest.match(/^[ \t]*\}/gm)?.length ?? 0;
    return depth <= 0 && opened <= closed && !/<[a-z]/i.test(rest);
}

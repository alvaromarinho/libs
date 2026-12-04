import { codeSegments } from './code-segments';

declare const Prism: { highlightElement(element: Element): void };

export function highlightSnippet(element: Element, code: string) {
    const parts = codeSegments(code).map(({ language, text }) => {
        const part = document.createElement('span');
        part.className = `language-${language}`;
        part.textContent = text;
        return part;
    });
    element.replaceChildren(...parts);
    parts.forEach(part => Prism.highlightElement(part));
}

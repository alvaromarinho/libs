declare const Prism: { highlightAll(): void; highlightElement(element: Element): void };

export function highlightCode() {
    Prism.highlightAll();
}

export function highlightElement(element: Element) {
    Prism.highlightElement(element);
}

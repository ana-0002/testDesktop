import type { CatalogEntry } from '../../shared/catalog.types';

export const CodeCompare = ({ entry }: { entry: CatalogEntry }) => (
  <section className="dynamic-code-compare" aria-labelledby="code-compare-title">
    <h2 id="code-compare-title">مقارنة الشيفرة</h2>
    <div className="code-compare">
      <section>
        <h3>C# WinForms — {entry.codeComparison.csharp.layer}</h3>
        <pre><code className="ltr-isolate">{entry.codeComparison.csharp.code}</code></pre>
      </section>
      <section>
        <h3>Electron وTypeScript — {entry.codeComparison.typescript.layer}</h3>
        <pre><code className="ltr-isolate">{entry.codeComparison.typescript.code}</code></pre>
      </section>
    </div>
  </section>
);

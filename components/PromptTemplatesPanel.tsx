import type { PromptTemplate } from "@/lib/presets";

interface PromptTemplatesPanelProps {
  disabled: boolean;
  templates: PromptTemplate[];
  onUseTemplate: (template: PromptTemplate) => void;
}

export function PromptTemplatesPanel({
  disabled,
  templates,
  onUseTemplate,
}: PromptTemplatesPanelProps) {
  return (
    <section className="panel-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Templates</p>
          <h2>Prompt templates</h2>
        </div>
        <p className="section-copy">
          Seed the form with production-minded examples and adjust from there.
        </p>
      </div>

      <div className="template-list">
        {templates.map((template) => (
          <article className="template-card" key={template.id}>
            <div>
              <h3>{template.title}</h3>
              <p>{template.prompt}</p>
            </div>
            <button
              className="secondary-button"
              disabled={disabled}
              onClick={() => onUseTemplate(template)}
              type="button"
            >
              Use Template
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

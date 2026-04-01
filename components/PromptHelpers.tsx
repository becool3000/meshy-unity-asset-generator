interface PromptHelpersProps {
  disabled: boolean;
  modifiers: readonly string[];
  onAppend: (modifier: string) => void;
}

export function PromptHelpers({
  disabled,
  modifiers,
  onAppend,
}: PromptHelpersProps) {
  return (
    <section className="panel-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Helpers</p>
          <h2>Unity prompt modifiers</h2>
        </div>
        <p className="section-copy">
          Use quick appenders to steer Meshy toward production-friendly Unity
          prototype assets.
        </p>
      </div>

      <div className="chip-row">
        {modifiers.map((modifier) => (
          <button
            key={modifier}
            className="chip-button"
            disabled={disabled}
            onClick={() => onAppend(modifier)}
            type="button"
          >
            {modifier}
          </button>
        ))}
      </div>

      <div className="inline-note">
        <strong>Mixamo helper note</strong>
        <p>
          Characters intended for Mixamo should be humanoid, front-facing, with
          separate legs and separate arms, and preferably in a T-pose or A-pose.
        </p>
      </div>
    </section>
  );
}

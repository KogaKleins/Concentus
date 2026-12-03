import type { DemoWork } from './fixtures';

const notes = [0, 1, 3, 2, 0, -1, 1, 3, 4, 2, 0, -1, -2, 0, 2, 0];
const lines = [-2, -1, 0, 1, 2];

export function Score({ work }: { work: DemoWork }) {
  return (
    <figure className="score">
      <div className="score-heading">
        <span>{work.instrument}</span>
        <h2>{work.title}</h2>
        <p>{work.author}</p>
      </div>
      <svg
        viewBox="0 0 600 335"
        role="img"
        aria-label="Exemplo de notação musical com quatro pautas de quatro compassos"
      >
        {[48, 126, 204, 282].map((staff, row) => (
          <g key={staff} fill="currentColor">
            {lines.map((line) => (
              <path key={line} d={`M18 ${staff + line * 7}H582`} stroke="currentColor" />
            ))}
            {[180, 310, 440, 582].map((bar) => (
              <path key={bar} d={`M${bar} ${staff - 14}v28`} stroke="currentColor" />
            ))}
            <text x="28" y={staff - 22} className="score-bar">
              {row * 4 + 1}
            </text>
            {notes.map((note, index) => {
              const x = 61 + index * 33;
              const y = staff - (note - row) * 3.5;
              return (
                <g key={index} transform={`translate(${x} ${y})`}>
                  <ellipse rx="5.5" ry="3.3" transform="rotate(-18)" />
                  <path d="M5 0v-24" stroke="currentColor" strokeWidth="1.4" />
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <figcaption>Notação sintética para avaliação da interface.</figcaption>
    </figure>
  );
}

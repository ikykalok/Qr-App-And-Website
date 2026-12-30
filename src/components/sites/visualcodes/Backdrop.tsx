"use client";

export function Backdrop() {
  const cols = 18;
  const rows = 12;

  return (
    <div className="backdrop" aria-hidden="true">
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: [
            "radial-gradient(54% 48% at 14% 20%, rgba(236, 234, 247, 0.72) 0%, rgba(236, 234, 247, 0) 72%)",
            "radial-gradient(48% 46% at 86% 22%, rgba(232, 238, 250, 0.62) 0%, rgba(232, 238, 250, 0) 72%)",
            "radial-gradient(52% 46% at 22% 86%, rgba(244, 240, 234, 0.56) 0%, rgba(244, 240, 234, 0) 74%)",
            "radial-gradient(46% 44% at 82% 84%, rgba(236, 234, 247, 0.48) 0%, rgba(236, 234, 247, 0) 72%)",
            "var(--canvas)",
          ].join(", "),
        }}
      />
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          display: "block",
        }}
      >
        <g fill="none" stroke="rgba(17, 18, 22, 0.036)" strokeWidth="1">
          {Array.from({ length: cols + 1 }, (_, i) => {
            const t = i / cols;
            const xEdge = t * 1440;
            const curve = (0.5 - t) * 180;
            const cx = xEdge + curve;
            return (
              <path
                key={`v-${i}`}
                d={`M ${xEdge.toFixed(1)} 0 Q ${cx.toFixed(1)} 450 ${xEdge.toFixed(1)} 900`}
              />
            );
          })}
          {Array.from({ length: rows + 1 }, (_, i) => {
            const t = i / rows;
            const yEdge = t * 900;
            const curve = (0.5 - t) * 120;
            const cy = yEdge + curve;
            return (
              <path
                key={`h-${i}`}
                d={`M 0 ${yEdge.toFixed(1)} Q 720 ${cy.toFixed(1)} 1440 ${yEdge.toFixed(1)}`}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
}

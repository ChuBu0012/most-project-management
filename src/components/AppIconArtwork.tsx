export function AppIconArtwork({ size }: { size: number }) {
  const tile = Math.round(size * 0.289);
  const gap = Math.round(size * 0.067);
  const tileRadius = Math.round(size * 0.078);
  const containerRadius = Math.round(size * 0.222);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        gap,
        borderRadius: containerRadius,
        background: "linear-gradient(135deg, #221922 0%, #130e13 100%)",
      }}
    >
      <div style={{ display: "flex", gap }}>
        <div
          style={{
            width: tile,
            height: tile,
            borderRadius: tileRadius,
            background: "linear-gradient(135deg, #fb7185 0%, #f472b6 100%)",
          }}
        />
        <div
          style={{
            width: tile,
            height: tile,
            borderRadius: tileRadius,
            background: "#3a2d3b",
            border: "2px solid #614d62",
          }}
        />
      </div>
      <div style={{ display: "flex", gap }}>
        <div
          style={{
            width: tile,
            height: tile,
            borderRadius: tileRadius,
            background: "#3a2d3b",
            border: "2px solid #614d62",
          }}
        />
        <div
          style={{
            width: tile,
            height: tile,
            borderRadius: tileRadius,
            background: "linear-gradient(135deg, #a78bfa 0%, #22d3ee 100%)",
          }}
        />
      </div>
    </div>
  );
}

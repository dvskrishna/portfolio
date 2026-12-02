export function PageHead({ eyebrow, heading }: { eyebrow: string; heading: string }) {
  return (
    <div className="page-head">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="page-title">{heading}</h1>
    </div>
  );
}

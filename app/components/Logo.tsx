// The ">#" mark, traced from public/icon-*.png. Colors adapt to the background:
//   onDark  (ink bg):   coral ">"  + cream "#"
//   onCoral (coral bg): ink ">"    + cream "#"
//   onLight (cream/white bg): coral ">" + ink "#"
const PAPER = "#FBF6EE";
const INK = "#1E1A16";
const CORAL = "#FF6B57";

const VARIANTS = {
  onDark: { chevron: CORAL, hash: PAPER },
  onCoral: { chevron: INK, hash: PAPER },
  onLight: { chevron: CORAL, hash: INK },
} as const;

export function LogoMark({
  variant = "onLight",
  className,
  title = "More Than a Number",
}: {
  variant?: keyof typeof VARIANTS;
  className?: string;
  title?: string | null;
}) {
  const c = VARIANTS[variant];
  return (
    <svg
      viewBox="114 173 300 166"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title ?? undefined}
    >
      <polygon fill={c.chevron} points="114,188 234,238 234,274 114,324 114,284 190,256 114,228" />
      <g fill={c.hash}>
        <polygon points="308,173 340,173 313,339 281,339" />
        <polygon points="367,173 399,173 372,339 340,339" />
        <polygon points="281,213 414,213 408,244 275,244" />
        <polygon points="271,269 404,269 399,300 266,300" />
      </g>
    </svg>
  );
}

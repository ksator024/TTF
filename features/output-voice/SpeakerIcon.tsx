export function SpeakerIcon({ active = true, className }: { active?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      width="1.2em"
      height="1.2em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M11 4.5 5.5 9H3v6h2.5l5.5 4.5Z" />
      {active ? <path d="M15 9a4.25 4.25 0 0 1 0 6M18 6a8.5 8.5 0 0 1 0 12" /> : <path d="m16 10 4 4m0-4-4 4" />}
    </svg>
  );
}

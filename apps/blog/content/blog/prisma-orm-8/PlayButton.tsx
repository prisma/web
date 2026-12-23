export function PlayButton({ playing, onClick }: { playing: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="o8-play"
      aria-label={playing ? "Pause" : "Play"}
      onClick={onClick}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M5 3l8 5-8 5z" />}
      </svg>
    </button>
  );
}

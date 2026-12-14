/** Poste de barbeiro desenhado em CSS: listras giram em loop (param com reduced-motion). */
export function BarberPole({ className = '' }: { className?: string }) {
  return (
    <div className={`pole ${className}`} aria-hidden="true">
      <span className="pole-cap pole-cap-top" />
      <span className="pole-glass">
        <span className="pole-stripes" />
        <span className="pole-shine" />
      </span>
      <span className="pole-cap pole-cap-bottom" />
    </div>
  )
}

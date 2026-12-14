import { Scissors } from 'lucide-react'

/**
 * Foto em duotom azul/vermelho. Sem src, mostra um placeholder no mesmo tratamento,
 * pronto para receber a foto real depois.
 */
export function Photo({ src, alt, label, className = '' }: { src?: string; alt: string; label?: string; className?: string }) {
  return (
    <span className={`photo ${src ? '' : 'photo-empty'} ${className}`}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" />
      ) : (
        <span className="photo-ph" role="img" aria-label={`${alt} (foto em breve)`}>
          {label ? <span className="photo-mono">{label}</span> : <Scissors size={36} strokeWidth={1.5} aria-hidden="true" />}
        </span>
      )}
    </span>
  )
}

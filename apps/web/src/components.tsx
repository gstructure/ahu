import type { HelpResource } from "./api";

/**
 * Recursos de ayuda en Ecuador. Cada número es un enlace tel: (en el móvil abre el marcador).
 * Los datos salen de @ahu/content (proporcionados y verificados por el responsable del piloto).
 */
export function HelpResources({ resources, disclaimer, title = "Si necesitas ayuda ahora" }: { resources: HelpResource[]; disclaimer?: string | null; title?: string }) {
  if (!resources.length && !disclaimer) return null;
  return (
    <section className="card clay" aria-label="Ayuda disponible">
      {resources.length > 0 && <h3>{title}</h3>}
      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {resources.map((r) => (
          <li key={r.id} className="resource">
            <p><strong>{r.label}</strong></p>
            <p>{r.description}</p>
            {r.instruction && <p className="hint">{r.instruction}</p>}
            {r.hours && <p className="hint">{r.hours}</p>}
            <a className="btn select" href={r.tel} aria-label={`Llamar al ${r.phone}`}>Llamar al <span className="num">{r.phone}</span></a>
            {r.whatsappUrl && <a className="btn ghost" href={r.whatsappUrl} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>}
          </li>
        ))}
      </ul>
      {disclaimer && <p className="hint" style={{ marginTop: 12 }}>{disclaimer}</p>}
    </section>
  );
}

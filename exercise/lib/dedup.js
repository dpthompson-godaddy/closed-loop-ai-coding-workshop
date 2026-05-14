export function deduplicateIncidents(incidents) {
  const seen = new Map();

  for (const incident of incidents) {
    const key = `${incident.title}|${incident.description}|${incident.created}`;

    if (seen.has(key)) {
      const existing = seen.get(key);
      if (incident.id < existing.id) {
        seen.set(key, incident);
      }
    } else {
      seen.set(key, incident);
    }
  }

  return Array.from(seen.values());
}

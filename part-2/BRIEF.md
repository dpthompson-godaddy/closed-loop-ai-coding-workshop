# Incident Sync

Our team uses two incident tracking systems. The legacy system has years of data but is being retired. The new system is where everything is moving, but the data models don't match — different field names, different formats, inconsistent data quality.

We need an API that pulls incidents from the legacy system, transforms them into a clean and consistent format, and exposes them through well-designed endpoints. Some incidents were partially migrated months ago, so duplicates exist. We need to be able to trust the data.

Start by exploring what the legacy system actually returns: `GET /api/legacy/incidents`. Look at the data. Then decide what "clean" means.

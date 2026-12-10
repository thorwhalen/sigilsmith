/**
 * `displaySrc(record)`: the one place a stored record becomes a display `src`.
 *
 * `deliver`, the React adapter (`useSigil`, `<Sigil>`'s fallback) and the targets
 * (`mediaArtwork`, `setMediaSessionArtwork`) read a record's image through this function,
 * never through `record.url`, and apps that put a record in their own `<img>` should too.
 * Today it returns `record.url` for every record. It is the seam where the custom mark
 * for user uploads (issue #27, `docs/design/illustrated-identity.md`) goes, so that
 * landing the mark changes this one function and not every display path.
 *
 * Kept tiny and dependency-free: the React adapter and the targets import it.
 */

/** The record fields the display path reads (a `SigilRecord` fits). */
export interface DisplayRecord {
  source: 'generated' | 'custom';
  url?: string;
  origin?: 'upload' | 'adopted';
}

/** The `src` to show for a record, or undefined when it has none. */
export function displaySrc(record: DisplayRecord | null | undefined): string | undefined {
  return record?.url;
}

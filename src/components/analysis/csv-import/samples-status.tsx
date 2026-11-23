/** Always mounted (empty without a sampling) so the current sample and the pending count are announced. */
export function SamplesStatus({ announcement }: { announcement: string }) {
  return (
    <p role="status" className="sr-only">
      {announcement}
    </p>
  );
}

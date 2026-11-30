import { ScanBeam } from '@/animations/scan-beam';
import { CodeView } from '@/components/code-view';
import type { LineMarker } from '@/lib/stages/line-markers';
import { countSourceLines, type ScannerView } from '@/lib/stages/scanner-view';

/**
 * The legacy source of a corpse with its Curse_Markers, under the heading "Legacy source". Moved out of the corpse page
 * unchanged (13-stage-tabs): it is the first part of the Hex Scanner panel, and the only stage content shown when the
 * stage data cannot be loaded. The ids `source-heading` and `source-line-N` stay as they were.
 */
export function LegacySource({
  code,
  scannerView,
  markers,
}: {
  code: string;
  scannerView: ScannerView;
  markers: ReadonlyMap<number, LineMarker>;
}) {
  return (
    <section className="space-y-3" aria-labelledby="source-heading">
      <h2 id="source-heading" className="font-serif text-2xl font-semibold tracking-wider">
        Legacy source
      </h2>
      <ScanBeam markedLines={[...scannerView.markedLines]} lineCount={countSourceLines(code)}>
        <CodeView code={code} markedLines={scannerView.markedLines} markers={markers} />
      </ScanBeam>
    </section>
  );
}

import { deflateRawSync } from "node:zlib";

/**
 * A minimal ZIP writer, so the reader is tested against real archive bytes
 * rather than against a mock that agrees with whatever the reader already does.
 */
export function buildZip(
  entries: Array<{
    name: string;
    content: string;
    deflate?: boolean;
    /** Claim a different uncompressed size than the real one, as a hostile archive would. */
    declaredSize?: number;
  }>,
): ArrayBuffer {
  const encoder = new TextEncoder();
  const local: number[] = [];
  const central: number[] = [];

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const raw = encoder.encode(entry.content);
    const stored = entry.deflate ? new Uint8Array(deflateRawSync(raw)) : raw;
    const method = entry.deflate ? 8 : 0;
    const offset = local.length;

    const header = new Uint8Array(30);
    const headerView = new DataView(header.buffer);
    headerView.setUint32(0, 0x04034b50, true);
    headerView.setUint16(4, 20, true);
    headerView.setUint16(6, method, true);
    headerView.setUint32(18, entry.declaredSize ?? raw.length, true);
    headerView.setUint32(22, stored.length, true);
    headerView.setUint16(26, nameBytes.length, true);
    local.push(...header, ...nameBytes, ...stored);

    const directory = new Uint8Array(46);
    const directoryView = new DataView(directory.buffer);
    directoryView.setUint32(0, 0x02014b50, true);
    directoryView.setUint16(10, method, true);
    directoryView.setUint32(20, stored.length, true);
    directoryView.setUint32(24, entry.declaredSize ?? raw.length, true);
    directoryView.setUint16(28, nameBytes.length, true);
    directoryView.setUint32(42, offset, true);
    central.push(...directory, ...nameBytes);
  }

  const directoryOffset = local.length;
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, entries.length, true);
  endView.setUint16(10, entries.length, true);
  endView.setUint32(12, central.length, true);
  endView.setUint32(16, directoryOffset, true);

  return new Uint8Array([...local, ...central, ...end]).buffer;
}

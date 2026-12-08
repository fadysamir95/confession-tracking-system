// @vitest-environment jsdom
import { Blob as NodeBlob } from "node:buffer";
import { beforeAll, describe, expect, it } from "vitest";
import { readXlsx, SpreadsheetReadError } from "@/lib/xlsx-reader";
import { buildZip } from "./zip";

/**
 * The spreadsheet reader against whole workbooks, assembled the way Excel
 * assembles them. The existing archive tests cover the zip layer; these cover
 * the layer above it, which is where a real file's oddities live.
 */

// Kept apart from the XML so no string literal mixes Arabic with markup.
const ARABIC_HEADING = "الاسم";

const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';

const sheet = (rows: string) => `<worksheet ${NS}><sheetData>${rows}</sheetData></worksheet>`;
const workbook = (sheetNames: string[]) =>
  buildZip([
    {
      name: "xl/workbook.xml",
      content: `<workbook ${NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheetNames
        .map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
        .join("")}</sheets></workbook>`,
    },
  ]);

function xlsx(options: {
  sheets: string[];
  shared?: string;
  /** Which worksheet file each sheet points at, in workbook order. */
  targets?: string[];
}): Promise<string[][]> {
  const targets = options.targets ?? options.sheets.map((_, i) => `worksheets/sheet${i + 1}.xml`);
  const entries = [
    {
      name: "xl/workbook.xml",
      content: `<workbook ${NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="First" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: `<Relationships>${targets
        .map((t, i) => `<Relationship Id="rId${i + 1}" Target="${t}"/>`)
        .join("")}</Relationships>`,
    },
    ...options.sheets.map((content, i) => ({
      name: `xl/worksheets/sheet${i + 1}.xml`,
      content,
      deflate: true,
    })),
    ...(options.shared ? [{ name: "xl/sharedStrings.xml", content: options.shared }] : []),
  ];
  return buf(buildZip(entries));
}

const buf = (b: ArrayBuffer) => readXlsx(b);

// jsdom supplies the DOMParser the reader needs, but its Blob has no `stream()`,
// which the reader uses to inflate entries. Node's own Blob does.
beforeAll(() => {
  globalThis.Blob = NodeBlob as unknown as typeof Blob;
});

describe("readXlsx", () => {
  it("reads shared strings, including a name Excel split into several runs", async () => {
    const shared = `<sst ${NS}><si><t>${ARABIC_HEADING}</t></si><si><r><t>Mena </t></r><r><t>Samir</t></r></si></sst>`;
    const grid = await xlsx({
      shared,
      sheets: [
        sheet(
          `<row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c></row>`,
        ),
      ],
    });
    expect(grid).toEqual([[ARABIC_HEADING], ["Mena Samir"]]);
  });

  it("keeps a cell in its own column when the cells before it are empty", async () => {
    const grid = await xlsx({
      sheets: [
        sheet(
          `<row r="1"><c r="A1" t="inlineStr"><is><t>name</t></is></c><c r="C1" t="inlineStr"><is><t>phone</t></is></c></row>`,
        ),
      ],
    });
    expect(grid).toEqual([["name", "", "phone"]]);
  });

  it("writes numbers without a trailing decimal, so a phone stored as a number stays usable", async () => {
    const grid = await xlsx({
      sheets: [
        sheet(
          `<row r="1"><c r="A1"><v>1001234567</v></c><c r="B1"><v>3.50</v></c><c r="C1"><v>12025550100.0</v></c></row>`,
        ),
      ],
    });
    expect(grid).toEqual([["1001234567", "3.5", "12025550100"]]);
  });

  it("turns a formula error into an empty cell instead of importing '#N/A' as a name", async () => {
    const grid = await xlsx({
      sheets: [sheet(`<row r="1"><c r="A1" t="e"><v>#N/A</v></c><c r="B1" t="b"><v>1</v></c></row>`)],
    });
    expect(grid).toEqual([["", "TRUE"]]);
  });

  it("reads the sheet the workbook lists first, not whichever file is called sheet1", async () => {
    const grid = await xlsx({
      sheets: [
        sheet(`<row r="1"><c r="A1" t="inlineStr"><is><t>wrong</t></is></c></row>`),
        sheet(`<row r="1"><c r="A1" t="inlineStr"><is><t>right</t></is></c></row>`),
      ],
      targets: ["worksheets/sheet2.xml", "worksheets/sheet1.xml"],
    });
    expect(grid).toEqual([["right"]]);
  });

  it("refuses an XML document that declares a DOCTYPE (entity-expansion attacks)", async () => {
    const hostile = `<!DOCTYPE lolz [<!ENTITY a "aaaaaaaaaa">]><worksheet ${NS}><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>&a;</t></is></c></row></sheetData></worksheet>`;
    await expect(xlsx({ sheets: [hostile] })).rejects.toMatchObject({ reason: "malformedSheet" });
  });

  it("refuses malformed sheet XML rather than returning a half-read grid", async () => {
    await expect(xlsx({ sheets: [`<worksheet ${NS}><sheetData><row>`] })).rejects.toBeInstanceOf(
      SpreadsheetReadError,
    );
  });

  it("names a workbook with no worksheet at all", async () => {
    await expect(buf(workbook(["Only"]))).rejects.toMatchObject({ reason: "noWorksheet" });
  });

  it("refuses an archive entry that is too large to be a roster", async () => {
    const big = "0".repeat(20 * 1024 * 1024);
    await expect(
      buf(buildZip([{ name: "xl/worksheets/sheet1.xml", content: big, deflate: true }])),
    ).rejects.toMatchObject({ reason: "tooLarge" });
  });

  it("refuses an archive that claims to be small and inflates to something huge", async () => {
    const big = "0".repeat(20 * 1024 * 1024);
    await expect(
      buf(
        buildZip([
          { name: "xl/worksheets/sheet1.xml", content: big, deflate: true, declaredSize: 100 },
        ]),
      ),
    ).rejects.toMatchObject({ reason: "tooLarge" });
  });
});

// Small RFC4180-style parser: comma, semicolon or tab delimited text into raw
// records plus header + row objects. Runs in the browser, so nothing is
// uploaded to read it.
function detectDelimiter(text) {
  const firstLine = String(text).split(/\r?\n/)[0] || "";
  const options = [
    { delimiter: "\t", count: (firstLine.match(/\t/g) || []).length },
    { delimiter: ";", count: (firstLine.match(/;/g) || []).length },
    { delimiter: ",", count: (firstLine.match(/,/g) || []).length },
  ].sort((a, b) => b.count - a.count);
  return options[0].count ? options[0].delimiter : ",";
}

// Raw rows, kept so section-aware readers (GameChanger exports repeat header
// rows per stat group) can see the file exactly as it was written.
export function parseRecords(text) {
  const source = String(text || "").replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(source);
  const records = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') quoted = true;
    else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      records.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    records.push(row);
  }

  return { records, delimiter };
}

export function parseDelimited(text) {
  const { records, delimiter } = parseRecords(text);
  const filled = records.filter((cells) => cells.some((cell) => String(cell).trim() !== ""));
  if (!filled.length) return { headers: [], rows: [], delimiter };

  const headers = filled[0].map((header) => String(header).trim());
  const rows = filled.slice(1).map((cells) => {
    const record = {};
    headers.forEach((header, index) => {
      record[header] = String(cells[index] ?? "").trim();
    });
    return record;
  });

  return { headers, rows, delimiter };
}
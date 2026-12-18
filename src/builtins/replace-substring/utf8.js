// UTF-8 byte-level replacement and loss-tolerant decoding (Go encoding/json behavior).
// This is required for Go strings.Replacer: an empty source matches between bytes.
export function encode(text) {
  const bytes = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp < 0x80) bytes.push(cp);
    else if (cp < 0x800) bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) {
      bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    } else {
      bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    }
  }
  return bytes;
}

function continuation(b) {
  return b >= 0x80 && b <= 0xbf;
}

function validThree(a, b, c) {
  return a >= 0xe0 && a <= 0xef && continuation(b) && continuation(c) &&
    !(a === 0xe0 && b < 0xa0) && !(a === 0xed && b >= 0xa0);
}

function validFour(a, b, c, d) {
  return a >= 0xf0 && a <= 0xf4 && continuation(b) && continuation(c) && continuation(d) &&
    !(a === 0xf0 && b < 0x90) && !(a === 0xf4 && b >= 0x90);
}

function lengthOf(bytes, i) {
  const a = bytes[i];
  const b = bytes[i + 1];
  if (a >= 0xc2 && a <= 0xdf && continuation(b)) return 2;
  if (validThree(a, b, bytes[i + 2])) return 3;
  if (validFour(a, b, bytes[i + 2], bytes[i + 3])) return 4;
  return 1;
}

export function decode(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length;) {
    const n = lengthOf(bytes, i);
    const a = bytes[i];
    if (n === 1) out += a < 128 ? String.fromCharCode(a) : '\ufffd';
    else if (n === 2) {
      out += String.fromCharCode(((a & 31) << 6) | (bytes[i + 1] & 63));
    } else if (n === 3) {
      out += String.fromCharCode(((a & 15) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63));
    } else {
      out += String.fromCodePoint(((a & 7) << 18) | ((bytes[i + 1] & 63) << 12) |
        ((bytes[i + 2] & 63) << 6) | (bytes[i + 3] & 63));
    }
    i += n;
  }
  return out;
}

function matches(source, start, pattern) {
  if (pattern.length > source.length - start) return false;
  for (let j = 0; j < pattern.length; j += 1) {
    if (source[start + j] !== pattern[j]) return false;
  }
  return true;
}

// Simultaneous replacement, first matching pattern wins. Empty patterns match at byte boundaries.
export function replaceBytes(text, pairs) {
  const input = encode(text);
  const rules = pairs.map(([old, next]) => [encode(old), encode(next)]);
  const empty = rules.find(([needle]) => needle.length === 0)?.[1] ?? null;
  const nonempty = rules.filter(([needle]) => needle.length > 0);
  const out = [];
  let i = 0;
  while (i < input.length) {
    if (empty !== null) out.push(...empty);
    const matched = nonempty.find(([needle]) => matches(input, i, needle));
    if (matched !== undefined) {
      out.push(...matched[1]);
      i += matched[0].length;
    } else {
      out.push(input[i]);
      i += 1;
    }
  }
  if (empty !== null) out.push(...empty);
  return decode(out);
}

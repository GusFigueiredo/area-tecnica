/* Compressão LZ para os saves no localStorage (algoritmo do lz-string de Pieroxy, licença MIT,
   reescrito só com o que o jogo usa: compressToUTF16 / decompressFromUTF16). Sem DOM. */
(function (AT) {
  'use strict';
  const f = String.fromCharCode;

  function compress(uncompressed, bitsPerChar, getCharFromInt) {
    if (uncompressed == null) return '';
    const dict = {}, toCreate = {};
    let c, wc, w = '', enlargeIn = 2, dictSize = 3, numBits = 2, value, i;
    const data = [];
    let dataVal = 0, dataPos = 0;
    function writeBit(bit) {
      dataVal = (dataVal << 1) | bit;
      if (dataPos === bitsPerChar - 1) { dataPos = 0; data.push(getCharFromInt(dataVal)); dataVal = 0; } else dataPos++;
    }
    function writeBits(n, v) { for (let k = 0; k < n; k++) { writeBit(v & 1); v >>= 1; } }
    function emitW() {
      if (Object.prototype.hasOwnProperty.call(toCreate, w)) {
        const code = w.charCodeAt(0);
        if (code < 256) { writeBits(numBits, 0); writeBits(8, code); } else { writeBits(numBits, 1); writeBits(16, code); }
        enlargeIn--;
        if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
        delete toCreate[w];
      } else {
        writeBits(numBits, dict[w]);
      }
      enlargeIn--;
      if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
    }
    for (i = 0; i < uncompressed.length; i++) {
      c = uncompressed.charAt(i);
      if (!Object.prototype.hasOwnProperty.call(dict, c)) { dict[c] = dictSize++; toCreate[c] = true; }
      wc = w + c;
      if (Object.prototype.hasOwnProperty.call(dict, wc)) { w = wc; continue; }
      emitW();
      dict[wc] = dictSize++;
      w = String(c);
    }
    if (w !== '') emitW();
    writeBits(numBits, 2); // fim do fluxo
    while (true) {
      dataVal = dataVal << 1;
      if (dataPos === bitsPerChar - 1) { data.push(getCharFromInt(dataVal)); break; } else dataPos++;
    }
    void value;
    return data.join('');
  }

  function decompress(length, resetValue, getNextValue) {
    const dictionary = [0, 1, 2];
    let enlargeIn = 4, dictSize = 4, numBits = 3, entry = '', w, c, bits, resb, maxpower, power;
    const result = [];
    const data = { val: getNextValue(0), position: resetValue, index: 1 };
    function readBits(n) {
      bits = 0; maxpower = Math.pow(2, n); power = 1;
      while (power !== maxpower) {
        resb = data.val & data.position;
        data.position >>= 1;
        if (data.position === 0) { data.position = resetValue; data.val = getNextValue(data.index++); }
        bits |= (resb > 0 ? 1 : 0) * power;
        power <<= 1;
      }
      return bits;
    }
    switch (readBits(2)) {
      case 0: c = f(readBits(8)); break;
      case 1: c = f(readBits(16)); break;
      case 2: return '';
    }
    dictionary[3] = c; w = c; result.push(c);
    while (true) {
      if (data.index > length) return '';
      let cc = readBits(numBits);
      switch (cc) {
        case 0: dictionary[dictSize++] = f(readBits(8)); cc = dictSize - 1; enlargeIn--; break;
        case 1: dictionary[dictSize++] = f(readBits(16)); cc = dictSize - 1; enlargeIn--; break;
        case 2: return result.join('');
      }
      if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
      if (dictionary[cc]) entry = dictionary[cc];
      else if (cc === dictSize) entry = w + w.charAt(0);
      else return null;
      result.push(entry);
      dictionary[dictSize++] = w + entry.charAt(0);
      enlargeIn--;
      w = entry;
      if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
    }
  }

  function compressToUTF16(input) {
    if (input == null) return '';
    return compress(input, 15, function (a) { return f(a + 32); }) + ' ';
  }
  function decompressFromUTF16(compressed) {
    if (compressed == null) return '';
    if (compressed === '') return null;
    return decompress(compressed.length, 16384, function (index) { return compressed.charCodeAt(index) - 32; });
  }

  AT.lz = { compressToUTF16, decompressFromUTF16 };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));

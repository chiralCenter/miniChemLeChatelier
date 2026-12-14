(function (root) {
  const K = temperature => 0.006 * Math.exp(-57000 / 8.314 * (1 / temperature - 1 / 298));
  // S = 2 n(N2O4) + n(NO2); solve c(NO2)^2 / c(N2O4) = K.
  function target(s, volume, temperature) {
    const k = K(temperature), total = s / volume;
    const c2 = 2 * k * total / (Math.sqrt(k * k + 8 * k * total) + k);
    return { n2: c2 * volume, n4: (s - c2 * volume) / 2 };
  }
  root.ChemModel = { K, target, q: (n2, n4, v) => n2 * n2 / (v * n4) };
})(globalThis);

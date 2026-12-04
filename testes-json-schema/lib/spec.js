// Leitura do Swagger (OpenAPI 3): resolução de $ref, schemas de resposta e observações sobre a especificação
const fs = require('fs');

function loadSpec(specPath) {
  return JSON.parse(fs.readFileSync(specPath, 'utf8'));
}

function createSpecTools(spec) {
  const getRef = (ref) => ref.replace(/^#\//, '').split('/').reduce((o, k) => o[k], spec);
  const deref = (node) => {
    while (node && node.$ref) node = getRef(node.$ref);
    return node;
  };
  // Expande completamente o schema (para exibir no relatório)
  const expand = (node, seen = []) => {
    if (Array.isArray(node)) return node.map((n) => expand(n, seen));
    if (!node || typeof node !== 'object') return node;
    if (node.$ref) {
      if (seen.includes(node.$ref)) return { $ref: node.$ref };
      return expand(getRef(node.$ref), [...seen, node.$ref]);
    }
    const out = {};
    for (const [k, v] of Object.entries(node)) out[k] = expand(v, seen);
    return out;
  };
  const responseSchema = (pathKey, method, status) => {
    const resp = deref(spec.paths[pathKey][method.toLowerCase()].responses[String(status)]);
    return resp.content['application/json'].schema;
  };

  // Operações documentadas (verbo + endpoint) e seus status codes
  const operations = () => Object.entries(spec.paths).flatMap(([p, methods]) =>
    Object.entries(methods).map(([m, op]) => ({
      method: m.toUpperCase(), path: p, statuses: Object.keys(op.responses || {}).map(Number).sort((a, b) => a - b),
    })));

  // Observações sobre a especificação que enfraquecem a validação de schema
  const notes = () => {
    const out = [];
    const used = new Set();
    const collect = (node) => {
      if (Array.isArray(node)) return node.forEach(collect);
      if (!node || typeof node !== 'object') return;
      if (node.$ref && node.$ref.startsWith('#/components/schemas/')) {
        const name = node.$ref.split('/').pop();
        if (used.has(name)) return;
        used.add(name);
        collect(getRef(node.$ref));
        return;
      }
      if (node.$ref) return collect(getRef(node.$ref));
      Object.values(node).forEach(collect);
    };
    Object.values(spec.paths).forEach((methods) => Object.values(methods).forEach((op) => collect(op.responses)));

    const noRequired = [...used].filter((n) => {
      const s = spec.components.schemas[n];
      return s.type === 'object' && s.properties && !(s.required && s.required.length);
    });
    if (noRequired.length) {
      out.push({
        title: 'Schemas de resposta sem propriedades obrigatórias (required)',
        text: `${noRequired.join(', ')} não declaram "required". Um corpo {} seria considerado válido, então a validação não detecta a ausência de campos essenciais.`,
      });
    }

    for (const n of used) {
      const props = spec.components.schemas[n].properties || {};
      for (const [prop, ps] of Object.entries(props)) {
        if (!ps.oneOf) continue;
        const types = ps.oneOf.map((o) => deref(o).type);
        if (new Set(types).size < types.length) {
          out.push({
            title: `oneOf ambíguo em ${n}.${prop}`,
            text: `As alternativas do oneOf compartilham o tipo "${types[0]}". Um valor que satisfaça mais de uma alternativa (por exemplo, um array vazio) torna o oneOf inválido.`,
          });
        }
      }
    }
    return out;
  };

  return { deref, expand, responseSchema, operations, notes };
}

module.exports = { loadSpec, createSpecTools };

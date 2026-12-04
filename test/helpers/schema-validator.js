// Validador de JSON Schema (subconjunto OpenAPI 3) sem dependências — Node 18+.
// Uso:
//   const { loadSpec, createSpecTools, validate } = require('./schema-validator');
//   const tools = createSpecTools(loadSpec('src/docs/swagger.json'));
//   tools.operations()                       -> [{ method, path, statuses: [200, 400, ...] }]
//   const schema = tools.schemaFor('/products', 'GET', 200)  // expandido, sem $ref
//   const { errors, warnings } = validate(schema, body)
//   tools.specNotes()                        -> problemas do Swagger que enfraquecem a validação
const fs = require('fs');

function loadSpec(specPath) {
  const text = fs.readFileSync(specPath, 'utf8');
  if (/\.ya?ml$/i.test(specPath)) {
    try { return require('yaml').parse(text); } catch { /* fallback */ }
    try { return require('js-yaml').load(text); } catch { /* fallback */ }
    throw new Error('Swagger em YAML: instale "yaml" ou "js-yaml", ou converta para JSON.');
  }
  return JSON.parse(text);
}

function createSpecTools(spec) {
  const getRef = (ref) => ref.replace(/^#\//, '').split('/')
    .map((k) => k.replace(/~1/g, '/').replace(/~0/g, '~'))
    .reduce((o, k) => o[k], spec);
  const deref = (n) => { while (n && n.$ref) n = getRef(n.$ref); return n; };
  const expand = (n, seen = []) => {
    if (Array.isArray(n)) return n.map((x) => expand(x, seen));
    if (!n || typeof n !== 'object') return n;
    if (n.$ref) return seen.includes(n.$ref) ? { $ref: n.$ref } : expand(getRef(n.$ref), [...seen, n.$ref]);
    return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, expand(v, seen)]));
  };
  const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];

  const operations = () => Object.entries(spec.paths || {}).flatMap(([p, item]) =>
    Object.entries(item).filter(([m]) => METHODS.includes(m)).map(([m, op]) => ({
      method: m.toUpperCase(), path: p, operation: op,
      statuses: Object.keys(op.responses || {}).filter((s) => /^\d+$/.test(s)).map(Number).sort((a, b) => a - b),
    })));

  const schemaFor = (p, method, status) => {
    const op = spec.paths[p] && spec.paths[p][method.toLowerCase()];
    const resp = op && deref((op.responses || {})[String(status)] || op.responses.default);
    if (!resp) return null;
    if (resp.schema) return expand(resp.schema); // Swagger 2.0
    const content = resp.content || {};
    const key = Object.keys(content).find((k) => /json/.test(k));
    return key && content[key].schema ? expand(content[key].schema) : null;
  };

  const specNotes = () => {
    const notes = [];
    const all = (spec.components && spec.components.schemas) || spec.definitions || {};
    // Considera apenas schemas alcançáveis a partir das respostas (ignora os de requisição)
    const used = new Set();
    const walk = (n) => {
      if (Array.isArray(n)) return n.forEach(walk);
      if (!n || typeof n !== 'object') return;
      if (n.$ref) {
        const name = n.$ref.split('/').pop();
        if (/\/(schemas|definitions)\//.test(n.$ref)) { if (used.has(name)) return; used.add(name); }
        return walk(getRef(n.$ref));
      }
      Object.values(n).forEach(walk);
    };
    operations().forEach((op) => walk(op.operation.responses));
    const schemas = Object.fromEntries(Object.entries(all).filter(([n]) => used.has(n)));
    const noReq = Object.entries(schemas).filter(([, s]) => s.properties && !(s.required || []).length).map(([n]) => n);
    if (noReq.length) notes.push(`Schemas sem "required": ${noReq.join(', ')} — um corpo {} seria aceito como válido.`);
    const open = Object.entries(schemas).filter(([, s]) => s.properties && s.additionalProperties === undefined).map(([n]) => n);
    if (open.length) notes.push(`Schemas sem "additionalProperties: false": ${open.join(', ')} — campos extras indevidos não seriam detectados.`);
    for (const [n, s] of Object.entries(schemas)) {
      for (const [prop, ps] of Object.entries(s.properties || {})) {
        if (!ps.oneOf) continue;
        const types = ps.oneOf.map((o) => deref(o).type);
        if (new Set(types).size < types.length) notes.push(`oneOf ambíguo em ${n}.${prop}: alternativas compartilham o tipo "${types[0]}" (ex.: [] satisfaz mais de uma e viola o oneOf).`);
      }
    }
    for (const op of operations()) {
      for (const st of op.statuses) if (!schemaFor(op.path, op.method, st)) notes.push(`${op.method} ${op.path} → ${st} não documenta schema de resposta JSON.`);
    }
    return notes;
  };

  return { getRef, deref, expand, operations, schemaFor, specNotes };
}

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
const FORMATS = {
  'date-time': /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/i,
  date: /^\d{4}-\d{2}-\d{2}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  uri: /^[a-z][a-z0-9+.-]*:\S+$/i,
};

function validate(schema, value, at = '$', errors = [], warnings = []) {
  if (!schema || typeof schema !== 'object') return { errors, warnings };
  if (value === null && (schema.nullable || (Array.isArray(schema.type) && schema.type.includes('null')))) return { errors, warnings };
  const ok = (s) => validate(s, value).errors.length === 0;
  if (schema.oneOf) { const n = schema.oneOf.filter(ok).length; if (n !== 1) errors.push(`${at}: deve corresponder a exatamente 1 alternativa de oneOf, corresponde a ${n}`); }
  if (schema.anyOf && !schema.anyOf.some(ok)) errors.push(`${at}: não corresponde a nenhuma alternativa de anyOf`);
  if (schema.allOf) schema.allOf.forEach((s) => validate(s, value, at, errors, warnings));
  if (schema.type) {
    const t = typeOf(value);
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((x) => x === t || (x === 'number' && t === 'integer'))) {
      errors.push(`${at}: tipo esperado "${types.join('|')}", recebido "${t}" (${JSON.stringify(value)})`);
      return { errors, warnings };
    }
  }
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${at}: valor ${JSON.stringify(value)} fora do enum [${schema.enum.join(', ')}]`);
  if (typeof value === 'string') {
    if (FORMATS[schema.format] && !FORMATS[schema.format].test(value)) errors.push(`${at}: "${value}" não está no formato ${schema.format}`);
    if (schema.minLength != null && value.length < schema.minLength) errors.push(`${at}: tamanho mínimo ${schema.minLength}`);
    if (schema.maxLength != null && value.length > schema.maxLength) errors.push(`${at}: tamanho máximo ${schema.maxLength}`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${at}: não casa com o pattern ${schema.pattern}`);
  }
  if (typeof value === 'number') {
    if (schema.minimum != null && value < schema.minimum) errors.push(`${at}: ${value} menor que o mínimo ${schema.minimum}`);
    if (schema.maximum != null && value > schema.maximum) errors.push(`${at}: ${value} maior que o máximo ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems != null && value.length < schema.minItems) errors.push(`${at}: mínimo de ${schema.minItems} itens`);
    if (schema.maxItems != null && value.length > schema.maxItems) errors.push(`${at}: máximo de ${schema.maxItems} itens`);
    if (schema.items) value.forEach((v, i) => validate(schema.items, v, `${at}[${i}]`, errors, warnings));
  }
  if (typeOf(value) === 'object') {
    for (const r of schema.required || []) if (!(r in value)) errors.push(`${at}: propriedade obrigatória "${r}" ausente`);
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(value)) {
      if (props[k]) validate(props[k], v, `${at}.${k}`, errors, warnings);
      else if (schema.additionalProperties === false) errors.push(`${at}.${k}: propriedade adicional não permitida`);
      else if (typeof schema.additionalProperties === 'object') validate(schema.additionalProperties, v, `${at}.${k}`, errors, warnings);
      else if (schema.properties) warnings.push(`${at}.${k}: propriedade não documentada no schema`);
    }
    const missing = Object.keys(props).filter((k) => !(k in value) && !(schema.required || []).includes(k));
    if (missing.length) warnings.push(`${at}: propriedades do schema ausentes na resposta (não obrigatórias): ${missing.join(', ')}`);
  }
  return { errors, warnings };
}

module.exports = { loadSpec, createSpecTools, validate };

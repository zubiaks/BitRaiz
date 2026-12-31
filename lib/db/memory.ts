/**
 * BitRaiz
 *
 * Responsabilidade:
 * Um `Dialect` em memória, para os testes correrem o SQL a sério sem servidor
 * nenhum. Não é um Postgres de brinquedo: entende o subconjunto que o projeto
 * usa — `create table`, `create index`, `insert`, `select` com `where`,
 * `order by`, `limit` e `count(*)`, e `update`.
 *
 * O que isto compra: as migrações e os adaptadores são testados na CI como
 * tudo o resto. Sem isto, a primeira vez que o SQL corria seria em produção.
 *
 * O que isto não faz: `join` em que não haja igualdade simples, subconsultas
 * em `where`/`select` (só as escalares de `update ... set col = (select ...)`,
 * correlacionadas ao alias da tabela), funções e agregados além de `count(*)`,
 * `max`/`min`. Se um adaptador precisar de algo fora da lista, o teste falha
 * com «SQL não suportado em memória» em vez de passar por engano — que é o
 * comportamento que queremos.
 *
 * Dependências:
 * - lib/db/dialect (contrato)
 *
 * Utilizado por:
 * - lib/db/migrations.test.ts
 * - lib/community/stores/postgres-store.test.ts
 */

import type { Dialect, QueryResult, SqlValue } from "@/lib/db/dialect";

type Row = Record<string, unknown>;

type Table = {
  columns: string[];
  /** Defaults declarados na criação: `null` ou uma função do momento. */
  defaults: Record<string, () => unknown>;
  /** Colunas `not null` — o motor de teste recusa um insert sem elas. */
  required: Record<string, true>;
  rows: Row[];
  primaryKey: string[];
};

/** Erro para o que o motor de teste não entende. Falhar é o objetivo. */
export class UnsupportedSqlError extends Error {
  constructor(sql: string) {
    super(`SQL não suportado em memória: ${sql.replace(/\s+/g, " ").trim()}`);
    this.name = "UnsupportedSqlError";
  }
}

const now = () => new Date();

/** Converte um valor de comparação para algo comparável de forma fiável:
 *  Datas viram epoch (number); strings ISO viram epoch (number); o resto fica como está.
 *  Assim Date >= '2026-01-02...' compara numericamente em vez de string-vs-string.
 */
function toComparable(value: unknown): unknown {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}[T ]/.test(value)) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.getTime();
  }
  return value;
}

function splitTopLevel(source: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];

    if (inQuotes) {
      current += char;
      // '' escapa uma aspiga dentro de um literal.
      if (char === "'" && source[index + 1] === "'") {
        current += source[index + 1];
        index += 1;
      } else if (char === "'") {
        inQuotes = false;
      }
      continue;
    }

    if (char === "'") {
      inQuotes = true;
      current += char;
      continue;
    }
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (char === "," && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  if (current.trim()) parts.push(current);
  return parts.map((part) => part.trim()).filter(Boolean);
}

function parseCreateTable(sql: string): {
  name: string;
  columns: string[];
  defaults: Record<string, () => unknown>;
  required: Record<string, true>;
  primaryKey: string[];
} | null {
  const match = sql.match(
    /create table (?:if not exists )?(\w+) \(([\s\S]*)\)/i,
  );
  if (!match) return null;

  const [, name, body] = match;
  const columns: string[] = [];
  const defaults: Record<string, () => unknown> = {};
  const required: Record<string, true> = {};
  const primaryKey: string[] = [];

  for (const definition of splitTopLevel(body)) {
    const pk = definition.match(/^primary key \(([^)]+)\)$/i);
    if (pk) {
      primaryKey.push(...pk[1].split(",").map((part) => part.trim()));
      continue;
    }

    const column = definition.match(/^(\w+)\s+([\s\S]+)$/);
    if (!column) continue;

    const [, columnName, rest] = column;
    columns.push(columnName);

    if (/\bdefault\s+(now\(\)|current_date)/i.test(rest)) {
      defaults[columnName] = /\bdefault\s+current_date/i.test(rest)
        ? () => new Date().toISOString().slice(0, 10)
        : now;
    }
    if (/\bdefault\s+'([^']*)'/i.test(rest)) {
      const literal = rest.match(/\bdefault\s+'([^']*)'/i)?.[1] ?? "";
      defaults[columnName] = () => literal;
    }
    if (/\bdefault\s+'\{\}'/i.test(rest)) {
      defaults[columnName] = () => [];
    }
    if (/\bdefault\s+(true|false)\b/i.test(rest)) {
      const boolValue =
        rest.match(/\bdefault\s+(true|false)\b/i)?.[1]?.toLowerCase() ===
        "true";
      defaults[columnName] = () => boolValue;
    }
    if (/\bdefault\s+null\b/i.test(rest)) {
      defaults[columnName] = () => null;
    }
    // `default 0`, `default 1` — números simples. Sem isto, uma coluna
    // `uses integer not null default 0` ficava sem default e um insert que
    // não a nomeasse era recusado, ao contrário do que o Postgres faria.
    if (/\bdefault\s+-?\d+(\.\d+)?\b/i.test(rest)) {
      const literal = Number(
        rest.match(/\bdefault\s+(-?\d+(?:\.\d+)?)/i)?.[1] ?? "0",
      );
      defaults[columnName] = () => literal;
    }
    if (/\bnot null\b/i.test(rest) && !(columnName in defaults)) {
      required[columnName] = true;
    }
  }

  return { name, columns, defaults, required, primaryKey };
}

type Condition = (row: Row) => boolean;

function columnValue(row: Row, column: string): unknown {
  if (column in row) return row[column];
  const dot = column.indexOf(".");
  if (dot !== -1) {
    const name = column.slice(dot + 1);
    if (name in row) return row[name];
  }
  return undefined;
}

/**
 * `where` simples: `col = $1`, `col = 'x'`, `lower(col) = $1`, `col is null`,
 * e combinações com `and`. Colunas qualificadas por alias (`t.id`) são
 * aceites para as consultas com `join`; caso contrário recusa-se.
 */
function parseWhere(where: string, params: SqlValue[]): Condition {
  const clauses = where.split(/\s+and\s+/i);

  const tests = clauses.map((clause): Condition => {
    const text = clause.trim();

    const isNull = text.match(/^(\w+(?:\.\w+)?)\s+is\s+(not\s+)?null$/i);
    if (isNull) {
      const [, column, negated] = isNull;
      return (row) =>
        negated ? columnValue(row, column) != null : columnValue(row, column) == null;
    }

    const loweredParameter = text.match(
      /^lower\((\w+(?:\.\w+)?)\)\s*=\s*lower\((\$\d+)\)$/i,
    );
    if (loweredParameter) {
      const [, column, placeholder] = loweredParameter;
      const value = params[Number(placeholder.slice(1)) - 1];
      return (row) =>
        String(columnValue(row, column) ?? "").toLowerCase() ===
        String(value ?? "").toLowerCase();
    }

    const lowered = text.match(/^lower\((\w+(?:\.\w+)?)\)\s*=\s*(\$\d+)$/i);
    if (lowered) {
      const [, column, placeholder] = lowered;
      const value = params[Number(placeholder.slice(1)) - 1];
      return (row) =>
        String(columnValue(row, column) ?? "").toLowerCase() ===
        String(value ?? "").toLowerCase();
    }

    const jsonExtract = text.match(
      /^(\w+(?:\.\w+)?)->>'(\w+)'\s*=\s*(?:\$(\d+)|'([^']*)')$/i,
    );
    if (jsonExtract) {
      const [, column, key, placeholder, literal] = jsonExtract;
      const value =
        placeholder !== undefined ? params[Number(placeholder) - 1] : literal;
      return (row) => {
        const raw = columnValue(row, column);
        let extracted: unknown = null;
        if (raw !== null && raw !== undefined) {
          try {
            const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
            extracted = parsed?.[key] ?? null;
          } catch {
            extracted = null;
          }
        }
        return String(extracted ?? "") === String(value ?? "");
      };
    }

    const comparison = text.match(
      /^(\w+(?:\.\w+)?)\s*(>=|<=|>|<|=)\s*(?:\$(\d+)|'([^']*)')$/i,
    );
    if (comparison) {
      const [, column, operator, placeholder, literal] = comparison;
      const value =
        placeholder !== undefined ? params[Number(placeholder) - 1] : literal;

      return (row) => {
        const left = toComparable(columnValue(row, column));
        const right = toComparable(value);

        if (typeof left === "number" && typeof right === "number") {
          switch (operator) {
            case ">":
              return left > right;
            case ">=":
              return left >= right;
            case "<":
              return left < right;
            case "<=":
              return left <= right;
            default:
              return left === right;
          }
        }

        const a = String(left ?? "");
        const b = String(right ?? "");
        switch (operator) {
          case ">":
            return a > b;
          case ">=":
            return a >= b;
          case "<":
            return a < b;
          case "<=":
            return a <= b;
          default:
            return a === b;
        }
      };
    }

    const equals = text.match(/^(\w+(?:\.\w+)?)\s*=\s*(?:\$(\d+)|'([^']*)')$/i);
    if (equals) {
      const [, column, placeholder, literal] = equals;
      const value =
        placeholder !== undefined ? params[Number(placeholder) - 1] : literal;
      return (row) =>
        String(columnValue(row, column) ?? "") === String(value ?? "");
    }

    throw new UnsupportedSqlError(`where: ${text}`);
  });

  return (row) => tests.every((test) => test(row));
}

function parseOrderBy(
  orderBy: string,
): Array<{ column: string; desc: boolean }> {
  return splitTopLevel(orderBy).map((part) => {
    const match = part.match(/^(\w+(?:\.\w+)?)(?:\s+(asc|desc))?$/i);
    if (!match) throw new UnsupportedSqlError(`order by: ${part}`);
    return {
      column: match[1],
      desc: (match[2] ?? "asc").toLowerCase() === "desc",
    };
  });
}

function joinValue(row: Row, column: string, alias: string): unknown {
  const dot = column.indexOf(".");
  if (dot === -1) return columnValue(row, column) ?? row[`${alias}.${column}`];
  const name = column.slice(dot + 1);
  return row[`${alias}.${name}`] ?? row[name];
}

function sameValue(left: unknown, right: unknown): boolean {
  if (left instanceof Date && right instanceof Date)
    return left.getTime() === right.getTime();
  if (typeof left === "number" && typeof right === "number") return left === right;
  return String(left ?? "") === String(right ?? "");
}

export class MemoryDialect implements Dialect {
  readonly kind = "memory";

  private tables = new Map<string, Table>();
  private closed = false;

  /** Só para testes: o estado atual de uma tabela. */
  rows(table: string): Row[] {
    return [...(this.tables.get(table)?.rows ?? [])];
  }

  async query(sql: string, params: SqlValue[] = []): Promise<QueryResult> {
    return this.runQuery(sql, params);
  }

  private runQuery(sql: string, params: SqlValue[]): QueryResult {
    if (this.closed) throw new Error("Ligação fechada.");
    const text = sql.replace(/\s+/g, " ").trim();

    const created = parseCreateTable(text);
    if (created) {
      if (!this.tables.has(created.name)) {
        this.tables.set(created.name, { ...created, rows: [] });
      }
      return { rows: [], rowCount: 0 };
    }

    if (/^create (unique )?index/i.test(text)) return { rows: [], rowCount: 0 };
    // Comandos que só têm efeito no Postgres real (chaves estrangeiras,
    // funções e triggers PL/pgSQL). O motor de memória aceita-os como no-op
    // para que as migrações possam correr nos testes sem servidor.
    if (/^create or replace function/i.test(text))
      return { rows: [], rowCount: 0 };
    if (/^create function/i.test(text)) return { rows: [], rowCount: 0 };
    if (/^drop trigger if exists/i.test(text)) return { rows: [], rowCount: 0 };
    if (/^create trigger/i.test(text)) return { rows: [], rowCount: 0 };
    if (/alter table.*add constraint/i.test(text))
      return { rows: [], rowCount: 0 };
    if (/^alter table /i.test(text)) return this.alter(text);

    if (/^insert into /i.test(text)) return this.insert(text, params);
    if (/^select /i.test(text)) return this.select(text, params);
    if (/^update /i.test(text)) return this.update(text, params);
    if (/^delete from /i.test(text)) return this.delete(text, params);

    throw new UnsupportedSqlError(text);
  }

  /**
   * O subconjunto de `alter table` que as migrações usam: acrescentar coluna e
   * largar o `not null`. O resto é recusado — é uma migração a fazer algo que
   * o motor de teste não sabe verificar.
   */
  private alter(sql: string): QueryResult {
    const dropNotNull = sql.match(
      /^alter table (\w+) alter column (\w+) drop not null$/i,
    );
    if (dropNotNull) {
      const [, name, column] = dropNotNull;
      const table = this.requireTable(name);
      delete table.required[column];
      return { rows: [], rowCount: 0 };
    }

    const addColumn = sql.match(
      /^alter table (\w+) add column if not exists (\w+) (\w+)/i,
    );
    if (addColumn) {
      const [, name, column] = addColumn;
      const table = this.requireTable(name);
      if (!table.columns.includes(column)) table.columns.push(column);
      return { rows: [], rowCount: 0 };
    }

    throw new UnsupportedSqlError(sql);
  }

  private insert(sql: string, params: SqlValue[]): QueryResult {
    // `on conflict do nothing` é a forma de dizer «guardar é idempotente» sem
    // uma leitura antes. Vale a pena suportá-la: é o que faz uma importação
    // poder ser repetida sem duplicar.
    //
    // O motor de teste não conhece casts de tipo (`$7::jsonb`): remove-os
    // antes de interpretar os valores. O Postgres resolve esses casts nativo.
    const castFreeSql = sql.replace(/::[a-z_]+/gi, "");
    const match = castFreeSql.match(
      /^insert into (\w+) \(([^)]+)\) values \(([^)]+)\)(?: on conflict(?: \(([^)]+)\))? do nothing)?(?: returning (\*|\w+))?$/i,
    );
    if (!match) throw new UnsupportedSqlError(sql);

    const [, name, columnList, valueList, conflictTarget, returning] = match;
    const ignoreConflict =
      conflictTarget !== undefined || /on conflict/i.test(sql);
    const table = this.requireTable(name);
    const columns = columnList.split(",").map((column) => column.trim());

    const values = splitTopLevel(valueList).map((token) => {
      const placeholder = token.match(/^\$(\d+)$/);
      if (placeholder) return params[Number(placeholder[1]) - 1] ?? null;
      const literal = token.match(/^'([^']*)'$/);
      if (literal) return literal[1];
      if (/^null$/i.test(token)) return null;
      if (/^true$/i.test(token)) return true;
      if (/^false$/i.test(token)) return false;
      if (/^-?\d+(\.\d+)?$/.test(token)) return Number(token);
      throw new UnsupportedSqlError(`valor: ${token}`);
    });

    const row: Row = {};
    for (const [index, column] of columns.entries()) {
      row[column] = values[index];
    }
    for (const [column, make] of Object.entries(table.defaults)) {
      if (row[column] === undefined) row[column] = make();
    }

    const conflict = table.rows.some((existing) =>
      table.primaryKey.every(
        (key) => existing[key] !== undefined && existing[key] === row[key],
      ),
    );
    if (conflict && table.primaryKey.length > 0) {
      if (ignoreConflict) return { rows: [], rowCount: 0 };

      const error = new Error(
        `duplicate key value violates unique constraint "${name}_pkey"`,
      );
      throw error;
    }

    for (const column of Object.keys(table.required)) {
      if (row[column] === undefined || row[column] === null) {
        throw new Error(
          `null value in column "${column}" of relation "${name}" violates not-null constraint`,
        );
      }
    }

    table.rows.push(row);
    const returnedRows =
      returning === "*"
        ? [{ ...row }]
        : returning
          ? [{ [returning]: row[returning] }]
          : [];
    return {
      rows: returnedRows,
      rowCount: 1,
    };
  }

  private select(sql: string, params: SqlValue[]): QueryResult {
    const joinMatch = sql.match(
      /^select (.+?) from (\w+)(?:\s+(\w+))?\s+join (\w+)\s+(\w+)\s+on\s+([\s\S]+?)(?=\bwhere\b|\border by\b|\blimit\b|$)([\s\S]*)$/i,
    );

    let rows: Row[];
    let projection: string;
    let tail: string;

    if (joinMatch) {
      const [
        ,
        joinProjection,
        leftName,
        leftAlias,
        rightName,
        rightAlias,
        condition,
        joinTail,
      ] = joinMatch;
      projection = joinProjection;
      tail = joinTail;
      rows = this.joinRows(
        leftName,
        leftAlias ?? leftName,
        rightName,
        rightAlias,
        condition,
      );
    } else {
      const match = sql.match(/^select (.+?) from (\w+)(.*)$/i);
      if (!match) throw new UnsupportedSqlError(sql);

      const [, proj, name, rest] = match;
      if (/\b(join|union|group by|having)\b/i.test(rest)) {
        throw new UnsupportedSqlError(sql);
      }
      projection = proj;
      rows = [...this.requireTable(name).rows];
      tail = rest;
    }

    const where = tail.match(/\bwhere ([\s\S]+?)(?:\border by |\blimit |$)/i);
    if (where) rows = rows.filter(parseWhere(where[1], params));

    const orderBy = tail.match(/\border by ([\s\S]+?)(?:\blimit |$)/i);
    if (orderBy) {
      const keys = parseOrderBy(orderBy[1]);
      rows.sort((a, b) => {
        for (const { column, desc } of keys) {
          const left = toComparable(columnValue(a, column));
          const right = toComparable(columnValue(b, column));
          if (left === right) continue;
          let comparison: number;
          if (typeof left === "number" && typeof right === "number") {
            comparison = left < right ? -1 : 1;
          } else {
            comparison =
              String(left ?? "") < String(right ?? "") ? -1 : 1;
          }
          return desc ? -comparison : comparison;
        }
        return 0;
      });
    }

    const limitMatch = tail.match(/\blimit (?:\$(\d+)|(\d+))/i);
    const limit = limitMatch
      ? Number(
          limitMatch[1] !== undefined
            ? params[Number(limitMatch[1]) - 1]
            : limitMatch[2],
        )
      : null;
    const offsetMatch = tail.match(/\boffset (?:\$(\d+)|(\d+))/i);
    const offset = offsetMatch
      ? Number(
          offsetMatch[1] !== undefined
            ? params[Number(offsetMatch[1]) - 1]
            : offsetMatch[2],
        )
      : 0;

    const selected = rows.slice(offset, limit ? offset + limit : undefined);

    const aggregate = projection.match(
      /^(max|min)\((\w+(?:\.\w+)?)\)(?: as (\w+))?$/i,
    );
    if (aggregate) {
      const [, fn, column, alias] = aggregate;
      const values = selected
        .map((row) => columnValue(row, column))
        .filter((value) => value !== null && value !== undefined);
      const numeric = values.map((value) => Number(value));
      const result =
        numeric.length === 0
          ? null
          : fn.toLowerCase() === "max"
            ? Math.max(...numeric)
            : Math.min(...numeric);
      return { rows: [{ [alias ?? fn.toLowerCase()]: result }], rowCount: 1 };
    }

    const counted = projection.match(/^count\(\*\)(?: as (\w+))?$/i);
    if (counted) {
      const alias = counted[1] ?? "count";
      return { rows: [{ [alias]: selected.length }], rowCount: 1 };
    }

    if (projection.trim() === "*") {
      const copied = selected.map((row) => ({ ...row }));
      return { rows: copied, rowCount: copied.length };
    }

    const fields = projection.split(",").map((field) => field.trim());
    for (const field of fields) {
      if (field !== "*" && !/^\w+(?:\.\w+)?$/.test(field)) {
        throw new UnsupportedSqlError(`select ${field}`);
      }
    }

    return {
      rows: selected.map((row) => {
        const out: Row = {};
        for (const field of fields) out[field] = columnValue(row, field);
        return out;
      }),
      rowCount: selected.length,
    };
  }

  private joinRows(
    leftName: string,
    leftAlias: string,
    rightName: string,
    rightAlias: string,
    condition: string,
  ): Row[] {
    const [leftColumn, rightColumn] = condition
      .split(/\s*=\s*/)
      .map((part) => part.trim());
    const leftRows = this.requireTable(leftName).rows;
    const rightRows = this.requireTable(rightName).rows;
    const rows: Row[] = [];

    for (const left of leftRows) {
      for (const right of rightRows) {
        if (
          !sameValue(
            joinValue(left, leftColumn, leftAlias),
            joinValue(right, rightColumn, rightAlias),
          )
        )
          continue;
        const merged: Row = { ...left };
        for (const [key, value] of Object.entries(right))
          merged[`${rightAlias}.${key}`] = value;
        for (const [key, value] of Object.entries(left))
          merged[`${leftAlias}.${key}`] = value;
        rows.push(merged);
      }
    }

    return rows;
  }

  private update(sql: string, params: SqlValue[]): QueryResult {
    const match = sql.match(/^update\s+(\w+)(?:\s+(\w+))?\s+set\s+([\s\S]+)$/i);
    if (!match) throw new UnsupportedSqlError(sql);

    const [, name, alias, tail] = match;
    const table = this.requireTable(name);

    // O `where` de fora tem de estar no topo: os `where` das subconsultas
    // ficam dentro de parênteses e não podem ser confundidos com ele.
    let depth = 0;
    let quote = false;
    let whereIndex = -1;
    for (let index = 0; index < tail.length; index += 1) {
      const character = tail[index];
      if (character === "'") {
        quote = !quote;
        continue;
      }
      if (quote) continue;
      if (character === "(") depth += 1;
      else if (character === ")") depth -= 1;
      else if (depth === 0 && tail.startsWith(" where ", index)) {
        whereIndex = index;
        break;
      }
    }

    const assignments = whereIndex === -1 ? tail : tail.slice(0, whereIndex);
    const where = whereIndex === -1 ? undefined : tail.slice(whereIndex + 7);
    const condition = where ? parseWhere(where, params) : () => true;

    const changes = splitTopLevel(assignments).map((assignment) => {
      // `set uses = uses + 1` — incrementar sem ler primeiro. É o que faz um
      // contador de convites ser atómico, e por isso tem de estar no motor.
      const increment = assignment.match(/^(\w+)\s*=\s*(\w+)\s*\+\s*(\d+)$/i);
      if (increment && increment[1] === increment[2]) {
        return { column: increment[1], increment: Number(increment[3]) };
      }

      // `set x = (select ...)`: subconsulta escalar, correlacionada à linha
      // que está a ser atualizada (o alias externo é substituído por parâmetro).
      const subquery = assignment.match(
        /^(\w+)\s*=\s*\(\s*(select\s[\s\S]*?)\s*\)$/i,
      );
      if (subquery) {
        return { column: subquery[1], subquery: subquery[2] };
      }

      const parsed = assignment.match(
        /^(\w+)\s*=\s*(?:\$(\d+)|'([^']*)'|null|now\(\)|current_date)$/i,
      );
      if (!parsed) throw new UnsupportedSqlError(`set: ${assignment}`);

      const [, column, placeholder, literal] = parsed;
      let value: unknown;

      if (placeholder !== undefined)
        value = params[Number(placeholder) - 1] ?? null;
      else if (literal !== undefined) value = literal;
      else if (/current_date/i.test(assignment)) {
        value = new Date().toISOString().slice(0, 10);
      } else if (/now\(\)/i.test(assignment)) value = new Date();
      else value = null;

      return { column, value };
    });

    let rowCount = 0;

    for (const row of table.rows) {
      if (!condition(row)) continue;
      for (const change of changes) {
        if (change.increment !== undefined) {
          row[change.column] =
            Number(row[change.column] ?? 0) + change.increment;
        } else if (change.subquery !== undefined) {
          row[change.column] = this.evaluateSubquery(
            change.subquery,
            row,
            alias ?? name,
          );
        } else {
          row[change.column] = change.value;
        }
      }
      rowCount += 1;
    }

    return { rows: [], rowCount };
  }

  private evaluateSubquery(
    inner: string,
    row: Row,
    outerAlias: string,
  ): unknown {
    const params: SqlValue[] = [];
    const sql = inner.replace(
      /\b(\w+)\.(\w+)\b/g,
      (match, alias: string, column: string) => {
        if (alias !== outerAlias) return match;
        params.push((columnValue(row, column) ?? null) as SqlValue);
        return `$${params.length}`;
      },
    );
    const result = this.runQuery(sql, params);
    const first = result.rows[0];
    if (!first) return null;
    return first[Object.keys(first)[0]];
  }

  private delete(sql: string, params: SqlValue[]): QueryResult {
    const match = sql.match(/^delete from (\w+)(?: where ([\s\S]+))?$/i);
    if (!match) throw new UnsupportedSqlError(sql);

    const [, name, where] = match;
    const table = this.requireTable(name);
    const condition = where ? parseWhere(where, params) : () => true;
    const before = table.rows.length;
    table.rows = table.rows.filter((row) => !condition(row));
    return { rows: [], rowCount: before - table.rows.length };
  }

  private requireTable(name: string): Table {
    const table = this.tables.get(name);
    if (!table) throw new Error(`relation "${name}" does not exist`);
    return table;
  }

  /**
   * Transação de teste: guarda um retrato do estado e repõe-no se `fn` falhar.
   * Não há concorrência a simular — e é por isso que o teste do `rollback`
   * continua a valer a pena.
   */
  async transaction<T>(fn: (tx: Dialect) => Promise<T>): Promise<T> {
    const snapshot = new Map<string, Row[]>();
    for (const [name, table] of this.tables) {
      snapshot.set(
        name,
        table.rows.map((row) => ({ ...row })),
      );
    }

    try {
      return await fn(this);
    } catch (error) {
      for (const [name, rows] of snapshot) {
        const table = this.tables.get(name);
        if (table) table.rows = rows;
      }
      throw error;
    }
  }

  async close(): Promise<void> {
    this.closed = true;
  }
}

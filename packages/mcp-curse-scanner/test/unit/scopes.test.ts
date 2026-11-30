import { describe, expect, it } from 'vitest';
import { scanCurses } from '../../src/lib.ts';

/** The lines of the GLOBAL_POLLUTION findings: a write to a name that no enclosing scope declares. */
function pollutedLines(source: string): number[] {
  const result = scanCurses(source, 'legacy-node');
  if (!result.ok) throw new Error(`scan failed: ${result.code}`);
  return result.curses.filter((curse) => curse.curseType === 'GLOBAL_POLLUTION').map((curse) => curse.lineNumber);
}

describe('scope resolution', () => {
  it('R4.2 a var declared after its use is hoisted, so the earlier write is local', () => {
    expect(pollutedLines('function f() {\n  total = 1;\n  var total;\n  return total;\n}\n')).toEqual([]);
    expect(pollutedLines('count = 1;\nvar count;\n')).toEqual([]);
  });

  it('R4.2 a nested function resolves a name in an enclosing function, and an undeclared name is global', () => {
    const source = 'function outer() {\n  var shared = 0;\n  function inner() {\n    shared = 1;\n    leaked = 2;\n  }\n  return inner;\n}\n';
    expect(pollutedLines(source)).toEqual([5]);
  });

  it('R4.5 a catch parameter is visible only inside its catch block', () => {
    const source = 'function f() {\n  try {\n    g();\n  } catch (err) {\n    err = null;\n  }\n  err = 1;\n}\n';
    expect(pollutedLines(source)).toEqual([7]);
  });

  it('R4.5 the name of a named function expression is visible inside it only', () => {
    const source = 'var run = function loop(n) {\n  loop = null;\n  return n;\n};\nloop = 1;\n';
    expect(pollutedLines(source)).toEqual([5]);
  });

  it('R4.5 arguments is local to every function', () => {
    expect(pollutedLines('function f() {\n  arguments = [];\n  return arguments;\n}\n')).toEqual([]);
  });
});

(() => {
'use strict';

// A linear expression is (coefficient × x + constant) / denominator.
// Parse arithmetic only. Learner text is never executed.
function linear(text) {
  if (!/^[\dx+*/()\s-]+$/.test(text) || text.length > 120 || /\/\s*\d+\s*[x(]/.test(text)) return;
  const tokens = text.match(/\d+|[^\s]/g) || [];
  let index = 0;
  function take(token) {
    if (tokens[index] !== token) return false;
    index++;
    return true;
  }
  function primary() {
    if (take('+')) return primary();
    if (take('-')) {
      const [a,b,d] = primary();
      return [-a,-b,d];
    }
    if (take('(')) {
      const value = sum();
      if (!take(')')) throw Error('Unclosed bracket');
      return value;
    }
    if (take('x')) return [1n,0n,1n];
    const token = tokens[index++];
    if (!/^\d{1,6}$/.test(token || '')) throw Error('Expected a number or x');
    return [0n,BigInt(token),1n];
  }
  function product() {
    let [a,b,d] = primary();
    while (index < tokens.length) {
      const divide = take('/');
      if (!divide && !take('*') && !['x','('].includes(tokens[index])) break;
      const [c,e,f] = primary();
      if (divide) {
        if (c !== 0n || e === 0n) throw Error('Expected a nonzero constant divisor');
        [a,b,d] = [a*f,b*f,d*e];
      } else {
        if (a !== 0n && c !== 0n) throw Error('Expected a linear expression');
        [a,b,d] = [a*e+b*c,b*e,d*f];
      }
    }
    return [a,b,d];
  }
  function sum() {
    let [a,b,d] = product();
    while (tokens[index] === '+' || tokens[index] === '-') {
      const sign = tokens[index++] === '+' ? 1n : -1n;
      const [c,e,f] = product();
      [a,b,d] = [a*f+sign*c*d,b*f+sign*e*d,d*f];
    }
    return [a,b,d];
  }
  try {
    const value = sum();
    if (index === tokens.length) return value;
  } catch {
    // Inputs outside the supported algebra stay ungraded.
  }
}

function equation(text) {
  const sides = text.split('=');
  if (sides.length !== 2) return;
  const left = linear(sides[0]), right = linear(sides[1]);
  if (!left || !right) return;
  const [a,b,d] = left, [c,e,f] = right;
  return {left,right,difference:[a*f-c*d,b*f-e*d]};
}

function same([a,b,d],[c,e,f]) {
  return a*f === c*d && b*f === e*d;
}

function validTask(text, isEquation) {
  if (typeof text !== 'string') return false;
  return isEquation ? Boolean(equation(text)?.difference[0]) : Boolean(linear(text)?.[0]);
}

function feedback(task, attempt) {
  const original = equation(task);
  if (!original) {
    if (attempt.includes('=') && equation(attempt)) return 'This task asks for an expression. Write one expression, using x for the unknown.';
    const expression = linear(attempt);
    if (!expression) return;
    if (!same(linear(task),expression)) {
      return 'These expressions can give different totals. Pick a value for x and count what every group contributes.';
    }
    return attempt.includes('(') ?
      'This expression has the same value. Now write it without brackets and account for each term.' :
      'This expression has the same value. What does each term count in the original grouping?';
  }

  const next = equation(attempt);
  if (!next) return;
  if (task.replace(/\s/g,'') === attempt.replace(/\s/g,'')) {
    return 'That is the starting equation. What could you do to both sides?';
  }
  const [a,b] = original.difference, [c,d] = next.difference;
  if (c === 0n) return d === 0n ?
    'That equality holds for every x. The starting equation limits which value works. Check the step where x disappeared.' :
    'That equality cannot hold for any x. Compare the last step with the starting equation.';
  if (a*d !== b*c) {
    if (same(original.left,next.left) || same(original.right,next.right)) {
      return 'That step changes which value solves the equation. One side stayed the same. What would keep both sides in balance?';
    }
    return 'That step changes which value solves the equation. Check what each side became before trying the next step.';
  }
  return 'This equation keeps the same solution. Explain what you did to both sides, or check your value in the starting equation.';
}

const algebra = {validTask,feedback};
if (typeof module !== 'undefined') module.exports = algebra;
else window.studioAlgebra = algebra;
})();

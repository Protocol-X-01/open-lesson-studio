(() => {
'use strict';

// A linear expression is (coefficient × x + constant) / denominator.
// Parse arithmetic only. Learner text is never executed.
function linear(text) {
  if (!/^[\dx.+*/()\s-]+$/.test(text) || text.length > 120 ||
      /\/\s*(?:\d+(?:\.\d+)?|\.\d+)\s*[x(]/.test(text)) return;
  const tokens = text.match(/\d*\.\d+|\d+|[^\s]/g) || [];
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
    if (!/^(?:\d{1,6}|\d{0,6}\.\d{1,6})$/.test(token || '')) throw Error('Expected a number or x');
    const [whole, fractional = ''] = token.split('.');
    return [0n,BigInt(whole + fractional),10n ** BigInt(fractional.length)];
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

const differentTotals = 'These expressions can give different totals. Pick a value for x and count what every group contributes.';
const oneSideChanged = 'That step changes which value solves the equation. One side stayed the same. What would keep both sides in balance?';
const bothSidesChanged = 'That step changes which value solves the equation. Check what each side became before trying the next step.';

function smallerExample(task, feedback) {
  if (feedback === differentTotals && !task.includes('=')) {
    return 'Try a smaller example. In 2(n + 4), each of two bags contains n counters and 4 loose counters. Compare 2(n + 4) with 2n + 4 when n is 3. Which expression counts the loose counters in both bags?';
  }
  if (feedback !== oneSideChanged && feedback !== bothSidesChanged) return;
  const original = equation(task);
  if (!original) return;
  const {left, right} = original;
  if (left[0] && right[0]) {
    return 'Try a smaller example. Start with 5n + 1 = 2n + 22. Imagine taking away 2n from each side. How many groups of n are left on each side?';
  }
  return 'Try a smaller example. Compare 3n + 4 = 25 with 3n = 25. Try n = 7 in both lines. If you remove 4 from the left, what would keep the right side in balance?';
}

function feedback(task, attempt) {
  const original = equation(task);
  if (!original) {
    if (attempt.includes('=') && equation(attempt)) return 'This task asks for an expression. Write one expression, using x for the unknown.';
    const expression = linear(attempt);
    if (!expression) return;
    if (!same(linear(task),expression)) {
      return differentTotals;
    }
    return attempt.includes('(') ?
      'This expression has the same value. Now write it without brackets and account for each term.' :
      'This expression has the same value. What does each term count in the original grouping?';
  }

  const next = equation(attempt);
  if (!next) return;
  // Formatting changes alone leave the starting line in place. Comparing
  // simplified expressions here would also hide a genuine expansion step.
  const sides = text => text.replace(/\s/g,'').split('=').map(side =>
    side.replace(/\d*\.\d+/g, value => value.replace(/0+$/,'').replace(/\.$/,'')));
  const [left,right] = sides(task), [nextLeft,nextRight] = sides(attempt);
  if (left === nextLeft && right === nextRight) {
    return 'That is the starting equation. What could you do to both sides?';
  }
  if (left === nextRight && right === nextLeft) {
    return 'Swapping the sides keeps the same solution. What could you do to both sides to get closer to x on its own?';
  }
  const [a,b] = original.difference, [c,d] = next.difference;
  if (c === 0n) return d === 0n ?
    'That equality holds for every x. The starting equation limits which value works. Check the step where x disappeared.' :
    'That equality cannot hold for any x. Compare the last step with the starting equation.';
  if (a*d !== b*c) {
    if (same(original.left,next.left) || same(original.right,next.right)) {
      return oneSideChanged;
    }
    return bothSidesChanged;
  }
  return 'This equation keeps the same solution. Explain what you did to both sides, or check your value in the starting equation.';
}

const algebra = {validTask,feedback,smallerExample};
if (typeof module !== 'undefined') module.exports = algebra;
else window.studioAlgebra = algebra;
})();

// Fails when text a reader sees is written straight into the markup instead of coming from
// `messages` in every language. The type check cannot see it: JSX text and attributes take any string.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.join(import.meta.dirname, '../src');

const englishOnly = new Set(['pages/PrivacyPolicy.tsx', 'pages/TermsAndConditions.tsx']);

const textAttributes = new Set(['alt', 'title', 'label', 'placeholder', 'aria-label', 'aria-description']);
const hasLetter = (s) => /\p{L}/u.test(s);
const literalTexts = (node) =>
  ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)
    ? [node.text]
    : ts.isTemplateExpression(node)
      ? [node.head.text, ...node.templateSpans.map((span) => span.literal.text)]
      : [];

const files = fs
  .readdirSync(root, { recursive: true })
  .filter((f) => f.endsWith('.tsx') && !englishOnly.has(f.split(path.sep).join('/')));

const problems = [];
for (const file of files) {
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(path.join(root, file), 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const report = (node, text) => {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart());
    problems.push(`src/${file}:${line + 1}: ${JSON.stringify(text.trim())}`);
  };
  // A literal that ends up as the text itself, also through `?:`, `&&`, `||` or `??`.
  const reportLiterals = (node) => {
    for (const text of literalTexts(node)) if (hasLetter(text)) report(node, text);
    if (ts.isParenthesizedExpression(node) || ts.isJsxExpression(node)) {
      if (node.expression) reportLiterals(node.expression);
    }
    if (ts.isConditionalExpression(node)) {
      reportLiterals(node.whenTrue);
      reportLiterals(node.whenFalse);
    }
    const logical = [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken];
    if (ts.isBinaryExpression(node) && logical.includes(node.operatorToken.kind)) {
      reportLiterals(node.left);
      reportLiterals(node.right);
    }
  };
  const visit = (node) => {
    if (ts.isJsxText(node) && hasLetter(node.text)) report(node, node.text);
    const isChild = node.parent && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent));
    if (ts.isJsxExpression(node) && isChild && node.expression) reportLiterals(node.expression);
    if (ts.isJsxAttribute(node) && textAttributes.has(node.name.getText(source)) && node.initializer) {
      reportLiterals(node.initializer);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

if (problems.length) {
  console.error(
    'Text written into the markup; put it in the file\'s `messages`, in every language:\n' +
      problems.join('\n'),
  );
  process.exit(1);
}
console.log(`checkText: ${files.length} files, no text outside messages`);

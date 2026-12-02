// Usage: npm run resume -- /path/to/resume.pdf [--allow-phone]
// --allow-phone is for a resume Krish has chosen to publish with his phone number in the PDF.
// Puts the file at public/resume.pdf, which the About page links to. Keeps the same name every time.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

// The same patterns as the content rules in src/content/rules.ts.
const PHONES = [
  /(?<![\w.])(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}(?!\w)/,
  /\+\d(?:[\s().-]?\d){7,}/,
  /(?<![\w-])\d{3}-\d{4}(?![\w-])/,
];
const args = process.argv.slice(2);
const allowPhone = args.includes('--allow-phone');
const source = args.find((arg) => !arg.startsWith('--'));

if (!source || !existsSync(source)) {
  console.error('Give the path to the PDF: npm run resume -- ~/Downloads/resume.pdf');
  process.exit(1);
}
if (!readFileSync(source).subarray(0, 5).toString().startsWith('%PDF')) {
  console.error('That file is not a PDF.');
  process.exit(1);
}
const mb = statSync(source).size / 1024 / 1024;
if (mb > 5) {
  console.error(`The file is ${mb.toFixed(1)} MB. Keep it under 5 MB so it downloads quickly.`);
  process.exit(1);
}

try {
  const text = execFileSync('pdftotext', [source, '-'], { encoding: 'utf8' });
  const hit = text.split('\n').find((line) => PHONES.some((pattern) => pattern.test(line)));
  if (hit && allowPhone) {
    console.warn('The PDF contains a phone number. Publishing it anyway, as asked (--allow-phone).');
  } else if (hit) {
    console.error('The PDF seems to contain a phone number, and none may be published. Use a phone-free export, or --allow-phone to publish it on purpose.');
    process.exit(1);
  } else {
    console.log('Checked the PDF text: no phone number found.');
  }
} catch {
  console.warn('Could not read the PDF text with pdftotext (not installed, or the file is unreadable). Check by eye that it has no phone number.');
}

mkdirSync('public', { recursive: true });
copyFileSync(source, 'public/resume.pdf');
console.log('Saved as public/resume.pdf. Commit and push to publish it.');

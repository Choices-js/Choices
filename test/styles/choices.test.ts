import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { compileString } from 'sass';
import { expect } from 'vitest';

const source = readFileSync(resolve(process.cwd(), 'src/styles/choices.scss'), 'utf8');

const compile = (prelude = ''): string => compileString(`${prelude}\n${source}`).css;

describe('choices.scss border width', () => {
  it('uses a 1px border width by default', () => {
    const css = compile();

    expect(css).to.include('border: 1px solid');
    expect(css).to.include('border-left: 1px solid');
    expect(css).to.include('border-bottom: 1px solid');
  });

  it('uses $choices-border-width for every border width', () => {
    const css = compile('$choices-border-width: 3px;');

    expect(css).not.to.include('1px solid');
    expect(css).to.include('border: 3px solid');
    expect(css).to.include('border-left: 3px solid');
    expect(css).to.include('border-bottom: 3px solid');
  });
});

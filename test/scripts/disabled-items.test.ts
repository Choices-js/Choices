import { afterEach, describe, expect, it } from 'vitest';
import Choices from '../../src';

describe('aria-disabled of items', () => {
  let instance: Choices;

  const disabledItems = (): (string | null)[] =>
    Array.from(instance.itemList.element.querySelectorAll('[aria-disabled="true"]')).map((el) => el.textContent);

  const create = (html: string): void => {
    document.body.innerHTML = html;
    instance = new Choices(document.body.firstElementChild!);
  };

  afterEach(() => {
    instance.destroy();
    document.body.innerHTML = '';
  });

  it('follows enable() and disable()', () => {
    create(`
      <select multiple disabled>
        <option value="1" selected>One</option>
        <option value="2" selected disabled>Two</option>
      </select>`);
    expect(disabledItems()).to.deep.equal(['One', 'Two']);

    instance.enable();
    expect(disabledItems()).to.deep.equal(['Two']);

    instance.disable();
    expect(disabledItems()).to.deep.equal(['One', 'Two']);
  });

  it('is removed from the placeholder of a single select', () => {
    create('<select disabled data-placeholder="Pick one"><option value="1">One</option></select>');
    expect(disabledItems()).to.deep.equal(['Pick one']);

    instance.enable();
    expect(disabledItems()).to.deep.equal([]);
  });

  it.each(['', 'multiple'])('is not left after loading choices (%s)', async (multiple) => {
    create(`<select ${multiple}><option value="1">One</option></select>`);
    await instance.setChoices(async () => [{ value: '2', label: 'Two', selected: true }]);

    expect(instance.itemList.element.textContent).to.equal('Two');
    expect(disabledItems()).to.deep.equal([]);
  });
});

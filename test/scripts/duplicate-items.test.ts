import { afterEach, describe, expect, it } from 'vitest';
import Choices from '../../src';

describe('duplicateItemsAllowed: false', () => {
  let instance: Choices;

  const create = (html: string): void => {
    document.body.innerHTML = html;
    instance = new Choices(document.body.firstElementChild!, { duplicateItemsAllowed: false });
  };
  const shownChoices = (): (string | undefined)[] =>
    Array.from(instance.choiceList.element.querySelectorAll<HTMLElement>('[data-choice]')).map(
      (el) => el.dataset.value,
    );

  afterEach(() => {
    instance.destroy();
    document.body.innerHTML = '';
  });

  it('does not show a duplicate in an optgroup', () => {
    create(`
      <select multiple>
        <option value="a">A</option>
        <optgroup label="Group"><option value="a">A</option><option value="b">B</option></optgroup>
      </select>`);

    expect(shownChoices()).to.deep.equal(['a', 'b']);
  });

  it('does not show a duplicate in a group from setChoices()', async () => {
    create('<select multiple><option value="a">A</option></select>');
    await instance.setChoices([
      { label: 'First', choices: [{ value: 'a', label: 'A' }] },
      { label: 'Second', choices: [{ value: 'b', label: 'B' }] },
    ]);

    expect(shownChoices()).to.deep.equal(['a', 'b']);
    expect(instance.choiceList.element.textContent).not.to.contain('First');
  });

  it('allows an item which was removed from a text input', () => {
    create('<input type="text" value="a,b">');
    instance.setValue(['a']);
    expect(instance.getValue(true)).to.deep.equal(['a', 'b']);

    instance.removeActiveItemsByValue('a');
    instance.input.element.focus();
    instance.input.value = 'a';
    instance.input.element.dispatchEvent(new Event('input', { bubbles: true }));
    expect(instance.dropdown.element.textContent).to.equal('Press Enter to add "a"');

    instance.setValue([{ value: 'a', label: 'New label' }]);
    instance.setValue(['a']);
    expect(instance.getValue(true)).to.deep.equal(['b', 'a']);
    expect(instance.itemList.element.textContent).to.equal('bNew label');
  });
});

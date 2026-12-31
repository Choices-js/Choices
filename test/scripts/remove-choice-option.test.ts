import { afterEach, describe, expect, it } from 'vitest';
import Choices from '../../src';

describe('removeChoice native options', () => {
  let instance: Choices;

  afterEach(() => {
    instance.destroy();
    document.body.innerHTML = '';
  });

  it.each([false, true])('removes a selected option from the form (grouped=%s)', (grouped) => {
    const optionHtml = '<option value="red" selected>Red</option>';
    document.body.innerHTML = `<form><select name="color" multiple>
      ${grouped ? `<optgroup label="Colors">${optionHtml}</optgroup>` : optionHtml}
      <option value="blue">Blue</option>
    </select></form>`;
    const select = document.querySelector('select')!;
    instance = new Choices(select);
    instance.removeChoice('red');

    expect(instance.getValue(true)).to.deep.equal([]);
    expect(new FormData(select.form!).getAll('color')).to.deep.equal([]);
    expect(Array.from(select.options, (option) => option.value)).to.deep.equal(['blue']);
    instance.refresh();
    expect(instance.getValue(true)).to.deep.equal([]);
  });

  it('leaves a single select empty after removing its selected option', () => {
    document.body.innerHTML =
      '<form><select name="color"><option value="red">Red</option><option value="blue" selected>Blue</option></select></form>';
    const select = document.querySelector('select')!;
    instance = new Choices(select);
    instance.removeChoice('blue');

    expect(instance.getValue(true)).to.equal(undefined);
    expect(new FormData(select.form!).getAll('color')).to.deep.equal([]);
    expect(select.selectedIndex).to.equal(-1);
  });

  it('does not restore a removed unselected option on refresh', () => {
    document.body.innerHTML = '<select><option value="red">Red</option><option value="blue">Blue</option></select>';
    const select = document.querySelector('select')!;
    instance = new Choices(select);
    instance.removeChoice('blue');
    instance.refresh();

    expect(Array.from(select.options, (option) => option.value)).to.deep.equal(['red']);
    expect(instance.choiceList.element.textContent).not.to.contain('Blue');
  });
});

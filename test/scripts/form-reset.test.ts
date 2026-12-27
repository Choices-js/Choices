import { afterEach, describe, expect, it } from 'vitest';
import Choices from '../../src';

describe('form reset', () => {
  let instance: Choices;

  afterEach(() => {
    instance.destroy();
    document.body.innerHTML = '';
  });

  it.each([false, true])('restores the selection without a search input (multiple=%s)', (multiple) => {
    document.body.innerHTML = `
      <form>
        <select name="color" ${multiple ? 'multiple' : ''}>
          <option value="red">Red</option>
          <option value="blue" selected>Blue</option>
        </select>
      </form>`;
    const form = document.querySelector('form')!;
    instance = new Choices(form.querySelector('select')!, { searchEnabled: false });
    instance.setChoiceByValue('red');
    expect(new FormData(form).getAll('color')).to.deep.equal(multiple ? ['red', 'blue'] : ['red']);

    form.reset();

    expect(instance.getValue(true)).to.deep.equal(multiple ? ['blue'] : 'blue');
    expect(new FormData(form).getAll('color')).to.deep.equal(['blue']);
  });

  it('listens to the form specified by the select instead of the surrounding form', () => {
    document.body.innerHTML = `
      <form id="owner"></form>
      <form id="other">
        <select name="color" form="owner">
          <option value="red">Red</option>
          <option value="blue" selected>Blue</option>
        </select>
      </form>`;
    const select = document.querySelector('select')!;
    instance = new Choices(select);
    instance.setChoiceByValue('red');

    document.querySelector<HTMLFormElement>('#other')!.reset();
    expect(instance.getValue(true)).to.equal('red');

    select.form!.reset();
    expect(instance.getValue(true)).to.equal('blue');
  });
});

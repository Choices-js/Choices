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

  it('restores the items of a text input', () => {
    document.body.innerHTML = '<form><input type="text" name="tags" value="a,b"></form>';
    const form = document.querySelector('form')!;
    instance = new Choices(form.querySelector('input')!, {
      items: [{ value: '1', label: 'One' }],
      prependValue: 'x-',
      silent: true,
    });
    instance.removeActiveItemsByValue('x-a');
    instance.setValue(['c']);
    instance.highlightAll();
    expect(new FormData(form).get('tags')).to.equal('x-1,x-b,x-c');

    form.reset();

    expect(instance.getValue(true)).to.deep.equal(['x-1', 'x-a', 'x-b']);
    expect(new FormData(form).get('tags')).to.equal('x-1,x-a,x-b');
    const items = Array.from(instance.itemList.element.children);
    expect(items.map((item) => item.textContent)).to.deep.equal(['One', 'a', 'b']);
    expect(items.some((item) => item.classList.contains('is-highlighted'))).to.equal(false);

    instance.setValue(['d']);
    instance.removeActiveItemsByValue('x-a');
    expect(instance.getValue(true)).to.deep.equal(['x-1', 'x-b', 'x-d']);
    form.reset();
    expect(instance.getValue(true)).to.deep.equal(['x-1', 'x-a', 'x-b']);
  });

  it('empties a text input which started without items', () => {
    document.body.innerHTML = '<form><input type="text" name="tags"></form>';
    const form = document.querySelector('form')!;
    instance = new Choices(form.querySelector('input')!);
    instance.setValue(['a', 'b']);

    form.reset();

    expect(instance.getValue(true)).to.deep.equal([]);
    expect(new FormData(form).get('tags')).to.equal('');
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
